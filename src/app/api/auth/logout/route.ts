import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { clearSessionCookie } from '@/lib/bff/session';

export async function POST() {
  const response = new NextResponse(null, { status: 204 });
  return clearSessionCookie(response);
}

export async function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL('/login', request.url));
  return clearSessionCookie(response);
}
