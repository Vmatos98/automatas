import { NextRequest, NextResponse } from 'next/server';
import { fetchBackendInternal, requireAdminSession } from '@/lib/internalAuth';

export const STEP_UP_COOKIE = 'automatas_step_up';

export async function GET(request: NextRequest) {
  const auth = requireAdminSession(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const subjectKey = `admin:${auth.session.email}`;
    const resp = await fetchBackendInternal(
      `/api/auth/mfa/status?subjectKey=${encodeURIComponent(subjectKey)}`,
      { method: 'GET', actor: auth.session.email }
    );
    const data = await resp.json().catch(() => ({}));
    return NextResponse.json(
      {
        ...data,
        hasActiveStepUpCookie: Boolean(request.cookies.get(STEP_UP_COOKIE)?.value),
      },
      { status: resp.status }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao consultar status 2FA.';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}

export async function POST(request: NextRequest) {
  const auth = requireAdminSession(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const action = String(body.action || '');
    const subjectKey = `admin:${auth.session.email}`;

    const map: Record<string, string> = {
      setup: '/api/auth/mfa/setup',
      'verify-setup': '/api/auth/mfa/verify-setup',
      verify: '/api/auth/mfa/verify',
      disable: '/api/auth/mfa/disable',
    };

    const targetPath = map[action];
    if (!targetPath) {
      return NextResponse.json({ success: false, error: 'Ação MFA inválida.' }, { status: 400 });
    }

    const resp = await fetchBackendInternal(targetPath, {
      method: 'POST',
      actor: auth.session.email,
      body: JSON.stringify({
        subjectKey,
        label: auth.session.email,
        code: body.code,
      }),
    });

    const data = await resp.json().catch(() => ({}));
    const res = NextResponse.json(
      {
        ...data,
        stepUpToken: undefined, // mantido apenas em cookie HttpOnly
      },
      { status: resp.status }
    );

    const isProd = process.env.NODE_ENV === 'production';
    if (resp.ok && data?.stepUpToken) {
      res.cookies.set(STEP_UP_COOKIE, String(data.stepUpToken), {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProd,
        path: '/',
        maxAge: 5 * 60, // 5 minutos
      });
    } else if (action === 'disable' && resp.ok) {
      res.cookies.set(STEP_UP_COOKIE, '', {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProd,
        path: '/',
        maxAge: 0,
      });
    }

    return res;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro na operação 2FA.';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}
