import { NextResponse } from 'next/server';
import { clearSessionCookie } from '@/lib/bff/session';

export async function POST() {
  const response = new NextResponse(null, { status: 204 });
  return clearSessionCookie(response);
}
