import { NextRequest, NextResponse } from 'next/server';
import { fetchBackendInternal, getBackendUrl, getClientIp } from '@/lib/internalAuth';
import {
  CONNECT_ACCESS_COOKIE,
  CONNECT_REFRESH_COOKIE,
  CONNECT_SID_COOKIE,
} from '@/app/api/hub/connect/exchange/route';

function clearConnectCookies(res: NextResponse): void {
  const isProd = process.env.NODE_ENV === 'production';
  for (const name of [CONNECT_ACCESS_COOKIE, CONNECT_REFRESH_COOKIE, CONNECT_SID_COOKIE]) {
    res.cookies.set(name, '', {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      path: '/',
      maxAge: 0,
    });
  }
}

export async function POST(request: NextRequest) {
  try {
    const refreshToken = request.cookies.get(CONNECT_REFRESH_COOKIE)?.value || '';
    if (!refreshToken) {
      return NextResponse.json(
        { success: false, code: 'NO_REFRESH_COOKIE', error: 'Sessão de conexão ausente.' },
        { status: 401 }
      );
    }

    const dpop = request.headers.get('x-dpop') || '';
    const ua = request.headers.get('user-agent') || '';
    const clientIp = getClientIp(request);

    const resp = await fetch(`${getBackendUrl()}/api/auth/session/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(dpop ? { 'x-dpop': dpop } : {}),
        ...(ua ? { 'x-forwarded-user-agent': ua } : {}),
        ...(clientIp ? { 'x-forwarded-for': clientIp } : {}),
      },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    });

    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data?.success) {
      const res = NextResponse.json(data, { status: resp.status });
      if (resp.status !== 409) {
        clearConnectCookies(res);
      }
      return res;
    }

    const res = NextResponse.json({
      success: true,
      sessionId: data.sessionId,
      generation: data.generation,
      expiresAt: data.expiresAt,
      accessExpiresInSeconds: data.accessExpiresInSeconds,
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

    return res;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao renovar sessão.';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}

export async function DELETE(request: NextRequest) {
  const sid = request.cookies.get(CONNECT_SID_COOKIE)?.value || '';
  if (sid) {
    await fetchBackendInternal('/api/auth/session/revoke', {
      method: 'POST',
      actor: `session:${sid}`,
      body: JSON.stringify({ sessionId: sid }),
    }).catch(() => {});
  }
  const res = NextResponse.json({ success: true });
  clearConnectCookies(res);
  return res;
}
