import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isEmailConfigured, sendEmail } from '@/lib/email';

const contactSchema = z.object({
  name: z.string().trim().min(1, 'Please enter your name.').max(100, 'Name must be 100 characters or fewer.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(100, 'Email must be 100 characters or fewer.')
    .pipe(z.email('Please enter a valid email address.')),
  message: z
    .string()
    .trim()
    .min(10, 'Message must be at least 10 characters.')
    .max(1000, 'Message must be 1000 characters or fewer.'),
  // Honeypot: hidden from people, often filled in by bots
  website: z.string().optional(),
});

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const result = contactSchema.safeParse(body);
  if (!result.success) {
    const { fieldErrors } = z.flattenError(result.error);
    return NextResponse.json(
      { error: 'Please fix the highlighted fields.', fieldErrors },
      { status: 400 }
    );
  }

  const { name, email, message, website } = result.data;

  // Pretend success for bots so they don't retry
  if (website) {
    return NextResponse.json({ success: true });
  }

  if (!isEmailConfigured()) {
    console.error('Contact form submitted but email is not configured');
    return NextResponse.json(
      { error: 'The contact form is temporarily unavailable.' },
      { status: 503 }
    );
  }

  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeMessage = escapeHtml(message).replace(/\r?\n/g, '<br>');
  const subjectName = name.replace(/[\r\n]+/g, ' ');

  const sendResult = await sendEmail({
    to: process.env.CONTACT_TO || (process.env.EMAIL_USER as string),
    replyTo: `"${subjectName.replace(/"/g, "'")}" <${email}>`,
    subject: `New Contact Form Submission from ${subjectName}`,
    text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}\n`,
    html: `
      <h3>New Contact Form Submission</h3>
      <p><strong>Name:</strong> ${safeName}</p>
      <p><strong>Email:</strong> <a href="mailto:${safeEmail}">${safeEmail}</a></p>
      <p><strong>Message:</strong></p>
      <p>${safeMessage}</p>
    `,
  });

  if (!sendResult.success) {
    return NextResponse.json(
      { error: 'Failed to send your message. Please try again later.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
