import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import nodemailer from 'nodemailer';

export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}

const REQUIRED_ENV = ['EMAIL_HOST', 'EMAIL_USER', 'EMAIL_PASS'] as const;

export function isEmailConfigured() {
  return REQUIRED_ENV.every((key) => Boolean(process.env[key]));
}

/**
 * Resolves the SMTP host to an IPv4 address.
 *
 * Nodemailer connects with `autoSelectFamily` when a host has both IPv6 and
 * IPv4 addresses. Under the Bun runtime (`bun --bun next ...`) a failed IPv6
 * attempt throws an uncaught "Failed to connect" instead of falling back to
 * IPv4, so the send never completes. Connecting to an IPv4 address directly
 * avoids that; the hostname is still used as the TLS servername, so the
 * certificate is verified against it.
 */
async function resolveSmtpAddress(host: string) {
  if (isIP(host)) return host;

  try {
    const { address } = await lookup(host, { family: 4 });
    return address;
  } catch {
    return host;
  }
}

async function createTransporter() {
  const host = process.env.EMAIL_HOST as string;
  const address = await resolveSmtpAddress(host);

  return nodemailer.createTransport({
    host: address,
    servername: host,
    port: Number(process.env.EMAIL_PORT || 587),
    secure: process.env.EMAIL_SECURE === 'true',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
    tls: {
      servername: host,
      minVersion: 'TLSv1.2',
      rejectUnauthorized: true,
    },
  });
}

export async function sendEmail(payload: EmailPayload) {
  if (!isEmailConfigured()) {
    console.error('Email is not configured: set EMAIL_HOST, EMAIL_USER and EMAIL_PASS');
    return { success: false as const, error: new Error('Email not configured') };
  }

  try {
    const transporter = await createTransporter();
    const info = await transporter.sendMail({
      from: process.env.DEFAULT_FROM || process.env.EMAIL_USER,
      ...payload,
    });
    return { success: true as const, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending email:', error);
    return { success: false as const, error };
  }
}
