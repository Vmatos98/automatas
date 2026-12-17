import { NextRequest, NextResponse } from 'next/server';
import { getBackendUrl, getClientIp } from '@/lib/internalAuth';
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

export async function GET(request: NextRequest) {
  const cookieAccess = request.cookies.get(CONNECT_ACCESS_COOKIE)?.value || '';
  const credential =
    cookieAccess ||
    request.nextUrl.searchParams.get('token') ||
    request.nextUrl.searchParams.get('apiKey') ||
    request.headers.get('x-project-jwt') ||
    request.headers.get('x-api-key') ||
    '';

  if (!credential.trim()) {
    return NextResponse.json(
      { success: false, error: 'Informe a Chave JWT de Login, Ticket ou API Key do projeto.' },
      { status: 400 }
    );
  }

  try {
    const clean = credential.trim();
    const isJwt = clean.split('.').length === 3;
    const dpop = request.headers.get('x-dpop') || '';
    const ua = request.headers.get('user-agent') || '';
    const clientIp = getClientIp(request);

    const resp = await fetch(`${getBackendUrl()}/api/hub/v1/me`, {
      headers: {
        ...(isJwt ? { 'x-project-jwt': clean } : { 'x-api-key': clean }),
        ...(dpop ? { 'x-dpop': dpop } : {}),
        ...(ua ? { 'x-forwarded-user-agent': ua } : {}),
        ...(clientIp ? { 'x-forwarded-for': clientIp } : {}),
      },
      cache: 'no-store',
    });
    const data = await resp.json().catch(() => ({}));
    const res = NextResponse.json(
      {
        ...data,
        appId: data.appId || process.env.NEXT_PUBLIC_META_APP_ID || '',
        configId: data.configId || process.env.NEXT_PUBLIC_META_CONFIG_ID || '',
        instagramConfigId:
          data.instagramConfigId ||
          process.env.NEXT_PUBLIC_META_IG_CONFIG_ID ||
          '',
        apiVersion: data.apiVersion || process.env.NEXT_PUBLIC_META_API_VERSION || 'v24.0',
      },
      { status: resp.status }
    );
    if (
      resp.status === 401 &&
      (data?.code === 'SESSION_REVOKED_CONCURRENT_ACCESS' || data?.code === 'SESSION_COMPROMISED')
    ) {
      clearConnectCookies(res);
    }
    return res;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Falha ao validar credencial no Hub';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const cookieAccess = request.cookies.get(CONNECT_ACCESS_COOKIE)?.value || '';
    const credential = String(
      cookieAccess ||
        body.token ||
        body.apiKey ||
        request.headers.get('x-project-jwt') ||
        request.headers.get('x-api-key') ||
        ''
    ).trim();
    if (!credential) {
      return NextResponse.json(
        { success: false, error: 'Credencial (Sessão, JWT ou API Key) do projeto é obrigatória.' },
        { status: 400 }
      );
    }

    const { apiKey: _ignoreKey, token: _ignoreToken, channel, ...forwardPayload } = body;
    const isJwt = credential.split('.').length === 3;
    const targetPath =
      channel === 'instagram' ? '/api/hub/v1/instagram/onboard' : '/api/hub/v1/meta/onboard';
    const dpop = request.headers.get('x-dpop') || '';
    const ua = request.headers.get('user-agent') || '';
    const clientIp = getClientIp(request);

    const resp = await fetch(`${getBackendUrl()}${targetPath}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(isJwt ? { 'x-project-jwt': credential } : { 'x-api-key': credential }),
        ...(dpop ? { 'x-dpop': dpop } : {}),
        ...(ua ? { 'x-forwarded-user-agent': ua } : {}),
        ...(clientIp ? { 'x-forwarded-for': clientIp } : {}),
      },
      body: JSON.stringify(forwardPayload),
    });
    const data = await resp.json().catch(() => ({}));
    const res = NextResponse.json(data, { status: resp.status });
    if (
      resp.status === 401 &&
      (data?.code === 'SESSION_REVOKED_CONCURRENT_ACCESS' || data?.code === 'SESSION_COMPROMISED')
    ) {
      clearConnectCookies(res);
    }
    return res;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao conectar conta no Hub';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}
