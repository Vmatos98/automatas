import { NextRequest, NextResponse } from 'next/server';
import { clearAdminSessionCookie, getAdminSession } from '@/lib/internalAuth';

export async function GET(request: NextRequest) {
  const session = getAdminSession(request);
  if (!session) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
  }
  return NextResponse.json({
    authenticated: true,
    user: {
      email: session.email,
      name: session.name,
      role: session.role,
      isAuditorMode: session.isAuditorMode,
      isExempt: session.isExempt,
    },
  });
}

export async function DELETE() {
  const res = NextResponse.json({ success: true });
  clearAdminSessionCookie(res);
  return res;
}

export async function POST() {
  const res = NextResponse.json({ success: true });
  clearAdminSessionCookie(res);
  return res;
}
