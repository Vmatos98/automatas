import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';

const SESSION_COOKIE_NAME = 'automatas_admin_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 horas

const FORBIDDEN_DEFAULT_SECRET_HASHES = new Set([
  '2c8f36bb04df08f19b7af28e27392fafcf790beaa9094b654df1e9d552e4b434',
  '0ca65db2dfa1c6b4331a43b61b257981621842e526aa645929da4f6264da3fd7',
  '678c2fe28b2dd461a22d4af46111c44ce1d458b17a5db5420d9cffe3ec400495',
  'ddf844614f407eb4e8ab4435e055c51c7ad0fa428cf9b9e61d32a33dcc560c3d',
  '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9',
  'a6c7724039621f349cb6c29e0b6b65af21ce4af463d37827273e35750be881be',
  '057ba03d6c44104863dc7361fe4578965d1887360f90a0895882e58a6248fc86',
  '2bb80d537b1da3e38bd30361aa855686bde0eacd7162fef6a25fe97bf527a25b',
]);

function isForbiddenDefaultSecret(val: string): boolean {
  const hash = crypto.createHash('sha256').update(val, 'utf8').digest('hex');
  return FORBIDDEN_DEFAULT_SECRET_HASHES.has(hash);
}

export interface AdminSession {
  email: string;
  name: string;
  role: 'admin';
  isAuditorMode: boolean;
  isExempt: boolean;
  iat: number;
  exp: number;
}

export function timingSafeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getBackendUrl(): string {
  const raw = (
    process.env.BACKEND_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    (process.env.NODE_ENV !== 'production' ? 'http://127.0.0.1:4000' : '')
  ).trim();
  if (!raw) {
    throw new Error('[Segurança] BACKEND_URL não configurada.');
  }
  return raw.replace(/\/+$/, '');
}

export function getInternalApiKey(): string {
  const key = (process.env.INTERNAL_API_KEY || '').trim();
  if (!key || key.length < 16) {
    throw new Error(
      '[Segurança] INTERNAL_API_KEY ausente ou muito curta no servidor Next.js.'
    );
  }
  if (process.env.NODE_ENV === 'production' && isForbiddenDefaultSecret(key)) {
    throw new Error(
      '[Segurança] INTERNAL_API_KEY está usando um valor padrão inseguro em produção.'
    );
  }
  return key;
}

function getSessionSecret(): string {
  const explicit = (process.env.SESSION_SECRET || '').trim();
  if (explicit && explicit.length >= 24) {
    return explicit;
  }
  return crypto
    .createHmac('sha256', getInternalApiKey())
    .update('automatas:site:admin-session:v1')
    .digest('hex');
}

export function createAdminSessionToken(
  input: Omit<AdminSession, 'iat' | 'exp'>
): string {
  const now = Date.now();
  const payload: AdminSession = {
    ...input,
    iat: now,
    exp: now + SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64, 'utf8')
    .digest('hex');
  return `${payloadB64}.${sig}`;
}

export function verifyAdminSessionToken(token: string): AdminSession | null {
  if (!token || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return null;

  try {
    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(payloadB64, 'utf8')
      .digest('hex');
    if (!timingSafeEqualString(sig, expectedSig)) return null;

    const decoded = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as AdminSession;

    if (
      !decoded ||
      decoded.role !== 'admin' ||
      typeof decoded.email !== 'string' ||
      typeof decoded.exp !== 'number' ||
      decoded.exp <= Date.now()
    ) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function setAdminSessionCookie(
  response: NextResponse,
  input: Omit<AdminSession, 'iat' | 'exp'>
): void {
  const token = createAdminSessionToken(input);
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export function clearAdminSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

export function getAdminSession(request: NextRequest): AdminSession | null {
  const raw = request.cookies.get(SESSION_COOKIE_NAME)?.value || '';
  if (!raw) return null;
  return verifyAdminSessionToken(raw);
}

export function getClientIp(request: NextRequest): string {
  const cfIp = request.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;
  const xff = request.headers.get('x-forwarded-for')?.trim();
  if (xff) return xff.split(',')[0].trim();
  return request.headers.get('x-real-ip')?.trim() || '';
}

export function requireAdminSession(
  request: NextRequest,
  options: { allowAuditor?: boolean } = {}
): { session: AdminSession; errorResponse?: undefined } | { session?: undefined; errorResponse: NextResponse } {
  const session = getAdminSession(request);
  if (!session) {
    return {
      errorResponse: NextResponse.json(
        { success: false, error: 'Sessão administrativa ausente ou expirada. Faça login novamente.' },
        { status: 401 }
      ),
    };
  }
  if (session.isAuditorMode && !options.allowAuditor) {
    return {
      errorResponse: NextResponse.json(
        { success: false, error: 'Acesso negado: conta de auditoria (Meta App Review) não possui permissão neste recurso.' },
        { status: 403 }
      ),
    };
  }
  return { session };
}

/**
 * Realiza chamada server-to-server autenticada por HMAC-SHA256 + timestamp + nonce
 * do BFF Next.js para o Backend na rede interna Docker.
 */
export async function fetchBackendInternal(
  pathAndQuery: string,
  options: {
    method?: string;
    body?: string;
    actor?: string;
    headers?: Record<string, string>;
    signal?: AbortSignal;
  } = {}
): Promise<Response> {
  const backendUrl = getBackendUrl();
  const secret = getInternalApiKey();
  const normalizedPath = pathAndQuery.startsWith('/') ? pathAndQuery : `/${pathAndQuery}`;
  const method = (options.method || 'GET').toUpperCase();
  const timestamp = String(Date.now());
  const nonce = crypto.randomBytes(16).toString('hex');
  const actor = (options.actor || 'admin-bff').trim();
  const bodyStr = options.body ?? '';

  const bodyHash = crypto.createHash('sha256').update(bodyStr, 'utf8').digest('hex');
  const canonical = [method, normalizedPath, timestamp, nonce, actor, bodyHash].join('\n');
  const signature = crypto.createHmac('sha256', secret).update(canonical, 'utf8').digest('hex');

  const headers: Record<string, string> = {
    ...(options.headers || {}),
    'x-internal-timestamp': timestamp,
    'x-internal-nonce': nonce,
    'x-internal-actor': actor,
    'x-internal-signature': signature,
  };

  if (bodyStr && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  return fetch(`${backendUrl}${normalizedPath}`, {
    method,
    headers,
    body: ['GET', 'HEAD'].includes(method) ? undefined : bodyStr || undefined,
    cache: 'no-store',
    ...(options.signal ? { signal: options.signal } : {}),
  });
}

const MFA_CHALLENGE_TTL_MS = 5 * 60 * 1000;
const STEP_UP_COOKIE_NAME = 'automatas_step_up';

export function createMfaChallengeToken(email: string, name: string): string {
  const now = Date.now();
  const payloadB64 = Buffer.from(
    JSON.stringify({ typ: 'automatas_mfa_challenge', email, name, iat: now, exp: now + MFA_CHALLENGE_TTL_MS }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64, 'utf8')
    .digest('hex');
  return `${payloadB64}.${sig}`;
}

export function verifyMfaChallengeToken(token: string): { email: string; name: string } | null {
  if (!token || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  try {
    const expected = crypto
      .createHmac('sha256', getSessionSecret())
      .update(payloadB64, 'utf8')
      .digest('hex');
    if (!timingSafeEqualString(sig, expected)) return null;
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (
      decoded?.typ !== 'automatas_mfa_challenge' ||
      typeof decoded?.email !== 'string' ||
      typeof decoded?.exp !== 'number' ||
      decoded.exp <= Date.now()
    ) {
      return null;
    }
    return { email: decoded.email, name: String(decoded.name || decoded.email) };
  } catch {
    return null;
  }
}

/**
 * Exige Step-Up Auth (cookie `automatas_step_up` válido por 5 min) em ações críticas
 * sempre que o administrador possuir 2FA TOTP ativo.
 */
export async function requireAdminStepUpIfEnabled(
  request: NextRequest,
  session: AdminSession
): Promise<NextResponse | null> {
  try {
    const subjectKey = `admin:${session.email}`;
    const stepUpToken = request.cookies.get(STEP_UP_COOKIE_NAME)?.value || '';
    const resp = await fetchBackendInternal('/api/auth/mfa/verify-step-up', {
      method: 'POST',
      actor: session.email,
      body: JSON.stringify({ subjectKey, stepUpToken }),
    });
    if (!resp.ok) {
      return NextResponse.json(
        { success: false, code: 'STEP_UP_CHECK_FAILED', error: 'Falha ao validar status 2FA/Step-Up.' },
        { status: 503 }
      );
    }
    const data = await resp.json().catch(() => ({}));
    if (data?.mfaEnabled && !data?.valid) {
      return NextResponse.json(
        {
          success: false,
          code: 'STEP_UP_REQUIRED',
          error: 'Ação crítica bloqueada: confirme seu código 2FA (Step-Up Auth) para continuar.',
        },
        { status: 403 }
      );
    }
    return null;
  } catch {
    return NextResponse.json(
      { success: false, code: 'STEP_UP_CHECK_FAILED', error: 'Serviço de verificação 2FA indisponível.' },
      { status: 503 }
    );
  }
}

const SAFE_SEGMENT_RE = /^[a-zA-Z0-9._-]{1,128}$/;
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{2,100}$/;

export function isValidResourceId(id: string): boolean {
  return SAFE_ID_RE.test(id);
}

/**
 * Sanitiza segmentos de rotas proxy dinâmicas `[...path]` contra Path Traversal.
 */
export function sanitizeProxyPath(
  segments: string[] | undefined,
  allowedRoots: Set<string>
): string | null {
  if (!Array.isArray(segments) || segments.length === 0 || segments.length > 8) {
    return null;
  }

  const cleaned: string[] = [];
  for (const rawSeg of segments) {
    const seg = String(rawSeg || '').trim();
    if (!seg || seg === '.' || seg === '..' || seg.includes('..')) {
      return null;
    }
    if (!SAFE_SEGMENT_RE.test(seg)) {
      return null;
    }
    cleaned.push(encodeURIComponent(seg));
  }

  if (!allowedRoots.has(cleaned[0])) {
    return null;
  }

  return cleaned.join('/');
}
