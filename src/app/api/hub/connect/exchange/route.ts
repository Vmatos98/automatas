import { NextRequest, NextResponse } from 'next/server';
import { getBackendUrl, getClientIp } from '@/lib/internalAuth';

export const CONNECT_ACCESS_COOKIE = 'automatas_connect_access';
export const CONNECT_REFRESH_COOKIE = 'automatas_connect_refresh';
export const CONNECT_SID_COOKIE = 'automatas_connect_sid';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const dpop = request.headers.get('x-dpop') || '';
    const ua = request.headers.get('user-agent') || '';
    const clientIp = getClientIp(request);

    const resp = await fetch(`${getBackendUrl()}/api/hub/connect/exchange`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(dpop ? { 'x-dpop': dpop } : {}),
        ...(ua ? { 'x-forwarded-user-agent': ua } : {}),
        ...(clientIp ? { 'x-forwarded-for': clientIp } : {}),
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data?.success) {
      return NextResponse.json(data, { status: resp.status });
    }

    const res = NextResponse.json({
      success: true,
      sessionId: data.sessionId,
      expiresAt: data.expiresAt,
      accessExpiresInSeconds: data.accessExpiresInSeconds,
      projectId: data.projectId,
      tenantId: data.tenantId,
      scopes: data.scopes,
      expectedCnpj: data.expectedCnpj,
    });

    const isProd = process.env.NODE_ENV === 'production';
    res.cookies.set(CONNECT_ACCESS_COOKIE, String(data.accessToken), {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      path: '/',
      maxAge: Number(data.accessExpiresInSeconds || 600),
    });
    res.cookies.set(CONNECT_REFRESH_COOKIE, String(data.refreshToken), {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      path: '/',
      maxAge: 30 * 60,
    });
    res.cookies.set(CONNECT_SID_COOKIE, String(data.sessionId), {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      path: '/',
      maxAge: 30 * 60,
    });

    return res;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao trocar ticket de conexão.';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}
