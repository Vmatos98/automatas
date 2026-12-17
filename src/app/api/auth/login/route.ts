import { NextRequest, NextResponse } from 'next/server';
import {
  clearAdminSessionCookie,
  createMfaChallengeToken,
  fetchBackendInternal,
  getBackendUrl,
  getClientIp,
  setAdminSessionCookie,
  timingSafeEqualString,
  verifyMfaChallengeToken,
} from '@/lib/internalAuth';

const LOGIN_RATE_WINDOW_MS = 60_000;
const LOGIN_RATE_MAX_ATTEMPTS = 10;
const loginAttempts = new Map<string, number[]>();

function isLoginRateLimited(key: string): boolean {
  const now = Date.now();
  if (loginAttempts.size > 1000) {
    for (const [k, list] of loginAttempts.entries()) {
      const fresh = list.filter((ts) => now - ts < LOGIN_RATE_WINDOW_MS);
      if (fresh.length === 0) loginAttempts.delete(k);
      else loginAttempts.set(k, fresh);
    }
  }
  const existing = (loginAttempts.get(key) || []).filter((ts) => now - ts < LOGIN_RATE_WINDOW_MS);
  if (existing.length >= LOGIN_RATE_MAX_ATTEMPTS) {
    loginAttempts.set(key, existing);
    return true;
  }
  existing.push(now);
  loginAttempts.set(key, existing);
  return false;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, mfaCode, mfaChallenge } = body || {};
    const clientIp = getClientIp(request) || 'unknown';

    if (isLoginRateLimited(`ip:${clientIp}`)) {
      return NextResponse.json(
        { error: 'Muitas tentativas de login. Aguarde 1 minuto e tente novamente.' },
        { status: 429 }
      );
    }

    // 0. Etapa 2 do login admin: confirmação de código 2FA TOTP via mfaChallenge
    if (mfaChallenge && mfaCode) {
      const pending = verifyMfaChallengeToken(String(mfaChallenge));
      if (!pending) {
        return NextResponse.json(
          { error: 'Desafio 2FA expirado ou inválido. Faça login novamente.' },
          { status: 401 }
        );
      }
      const subjectKey = `admin:${pending.email}`;
      const verifyResp = await fetchBackendInternal('/api/auth/mfa/verify', {
        method: 'POST',
        actor: pending.email,
        body: JSON.stringify({ subjectKey, code: String(mfaCode).trim() }),
      });
      const verifyData = await verifyResp.json().catch(() => ({}));
      if (!verifyResp.ok || !verifyData?.success) {
        return NextResponse.json(
          { error: verifyData?.error || 'Código 2FA inválido.' },
          { status: 401 }
        );
      }
      const user = {
        email: pending.email,
        name: pending.name,
        role: 'admin' as const,
        isAuditorMode: false,
        isExempt: true,
      };
      const res = NextResponse.json({ success: true, user });
      setAdminSessionCookie(res, user);
      if (verifyData?.stepUpToken) {
        res.cookies.set('automatas_step_up', String(verifyData.stepUpToken), {
          httpOnly: true,
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'production',
          path: '/',
          maxAge: 5 * 60,
        });
      }
      return res;
    }

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Preencha o e-mail e a senha para acessar.' },
        { status: 400 }
      );
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanPassword = String(password).trim();

    if (isLoginRateLimited(`email:${cleanEmail}`)) {
      return NextResponse.json(
        { error: 'Muitas tentativas para esta conta. Aguarde 1 minuto e tente novamente.' },
        { status: 429 }
      );
    }

    // 1. Conta oficial da Meta App Review (Sandbox Isolada — exige META_REVIEW_PASSWORD no .env)
    const metaReviewEmail = (process.env.META_REVIEW_EMAIL || 'reviewer@automatas.tech')
      .trim()
      .toLowerCase();
    const metaReviewPassword = (process.env.META_REVIEW_PASSWORD || '').trim();

    if (
      metaReviewPassword &&
      (cleanEmail === metaReviewEmail || cleanEmail === 'reviewer@automatas.tech') &&
      timingSafeEqualString(cleanPassword, metaReviewPassword)
    ) {
      const user = {
        email: 'reviewer@automatas.tech',
        name: 'Auditor Meta (App Review)',
        role: 'admin' as const,
        isAuditorMode: true,
        isExempt: false,
      };
      const res = NextResponse.json({ success: true, user });
      setAdminSessionCookie(res, user);
      return res;
    }

    // 2. Conta Master de Administrador (Produção Real — exige ADMIN_PASSWORD no .env)
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@automatas.tech').trim().toLowerCase();
    const adminPassword = (process.env.ADMIN_PASSWORD || '').trim();

    const isMasterAdminEmail =
      cleanEmail === adminEmail ||
      cleanEmail === 'admin@automatas.tech' ||
      cleanEmail === 'contato@automatas.tech';

    if (adminPassword && isMasterAdminEmail && timingSafeEqualString(cleanPassword, adminPassword)) {
      const user = {
        email: cleanEmail,
        name: 'Victor Matos (Administrador)',
        role: 'admin' as const,
        isAuditorMode: false,
        isExempt: true,
      };

      // Segurança (C6): se o admin tiver 2FA TOTP ativo no backend, exigir confirmação antes de emitir cookie
      try {
        const subjectKey = `admin:${cleanEmail}`;
        const mfaStatusResp = await fetchBackendInternal(
          `/api/auth/mfa/status?subjectKey=${encodeURIComponent(subjectKey)}`,
          { method: 'GET', actor: cleanEmail }
        );
        const mfaStatus = await mfaStatusResp.json().catch(() => ({}));
        if (mfaStatusResp.ok && mfaStatus?.enabled) {
          if (!mfaCode) {
            return NextResponse.json({
              success: true,
              mfaRequired: true,
              mfaChallenge: createMfaChallengeToken(user.email, user.name),
            });
          }
          const verifyResp = await fetchBackendInternal('/api/auth/mfa/verify', {
            method: 'POST',
            actor: cleanEmail,
            body: JSON.stringify({ subjectKey, code: String(mfaCode).trim() }),
          });
          const verifyData = await verifyResp.json().catch(() => ({}));
          if (!verifyResp.ok || !verifyData?.success) {
            return NextResponse.json(
              { error: verifyData?.error || 'Código 2FA inválido.' },
              { status: 401 }
            );
          }
          const res = NextResponse.json({ success: true, user });
          setAdminSessionCookie(res, user);
          if (verifyData?.stepUpToken) {
            res.cookies.set('automatas_step_up', String(verifyData.stepUpToken), {
              httpOnly: true,
              sameSite: 'lax',
              secure: process.env.NODE_ENV === 'production',
              path: '/',
              maxAge: 5 * 60,
            });
          }
          return res;
        }
      } catch (mfaErr) {
        console.warn('[Login] Falha ao consultar status 2FA do admin:', mfaErr);
        if (process.env.REQUIRE_ADMIN_MFA === 'true') {
          return NextResponse.json(
            { error: 'Serviço de verificação 2FA indisponível. Acesso administrativo bloqueado.' },
            { status: 503 }
          );
        }
      }

      const res = NextResponse.json({ success: true, user });
      setAdminSessionCookie(res, user);
      return res;
    }

    // 3. Autenticação de Contas SaaS / Agências cadastradas no Backend
    const backendUrl = getBackendUrl();
    try {
      const saasResp = await fetch(`${backendUrl}/api/billing/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password: cleanPassword }),
        cache: 'no-store',
      });
      const saasData = await saasResp.json().catch(() => ({}));
      if (saasResp.ok && saasData.success && saasData.account && saasData.accountJwt) {
        const res = NextResponse.json({
          success: true,
          user: {
            email: saasData.account.email,
            name: saasData.account.name,
            role: 'agency',
            isAuditorMode: false,
            isExempt: Boolean(saasData.account.isExempt),
          },
          accountJwt: saasData.accountJwt,
          account: saasData.account,
        });
        // Garante que nenhuma sessão admin antiga permaneça no cookie
        clearAdminSessionCookie(res);
        return res;
      }
    } catch {
      // fallback para erro padrão abaixo
    }

    // 4. Qualquer outra credencial é estritamente rejeitada
    return NextResponse.json(
      { error: 'E-mail ou senha incorretos. Acesso restrito a usuários autorizados.' },
      { status: 401 }
    );
  } catch (error) {
    console.error('Erro na rota POST /api/auth/login:', error);
    return NextResponse.json(
      { error: 'Falha interna ao validar credenciais.' },
      { status: 500 }
    );
  }
}
