import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Simple in-memory store for rate limiting: client IP -> request timestamps
const rateLimit = new Map<string, number[]>()

// Rate limit configuration
const RATE_LIMIT_WINDOW = 60 * 1000 // 1 minute
const MAX_REQUESTS = 5 // Maximum requests per window

function getClientIp(request: NextRequest) {
  // request.ip was removed in Next.js 15; read the proxy headers instead
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) return forwardedFor.split(',')[0].trim()
  return request.headers.get('x-real-ip') ?? 'anonymous'
}

export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname !== '/api/contact' || request.method !== 'POST') {
    return NextResponse.next()
  }

  const ip = getClientIp(request)
  const now = Date.now()
  const windowStart = now - RATE_LIMIT_WINDOW

  // Drop expired timestamps
  for (const [key, timestamps] of rateLimit) {
    const recent = timestamps.filter((t) => t > windowStart)
    if (recent.length) rateLimit.set(key, recent)
    else rateLimit.delete(key)
  }

  const timestamps = rateLimit.get(ip) ?? []
  if (timestamps.length >= MAX_REQUESTS) {
    return NextResponse.json(
      { error: 'Too many requests, please try again in a minute.' },
      { status: 429, headers: { 'Retry-After': '60' } }
    )
  }

  rateLimit.set(ip, [...timestamps, now])
  return NextResponse.next()
}

export const config = {
  matcher: '/api/contact',
}
