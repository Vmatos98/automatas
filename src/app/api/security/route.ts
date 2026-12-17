import { NextRequest, NextResponse } from 'next/server';
import { fetchBackendInternal, requireAdminSession, requireAdminStepUpIfEnabled } from '@/lib/internalAuth';

export async function GET(request: NextRequest) {
  const auth = requireAdminSession(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const scope = request.nextUrl.searchParams.get('scope') || 'audit';
    const map: Record<string, string> = {
      audit: '/api/security/audit',
      verify: '/api/security/audit/verify',
      'honey-tokens': '/api/security/honey-tokens',
      bans: '/api/security/bans',
    };
    const path = map[scope] || map.audit;
    const resp = await fetchBackendInternal(path, {
      method: 'GET',
      actor: auth.session.email,
    });
    const data = await resp.json().catch(() => ({}));
    return NextResponse.json(data, { status: resp.status });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao consultar painel de segurança.';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}

export async function POST(request: NextRequest) {
  const auth = requireAdminSession(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const action = String(body.action || '');

    if (action === 'kill-switch') {
      const stepUpErr = await requireAdminStepUpIfEnabled(request, auth.session);
      if (stepUpErr) return stepUpErr;
      const resp = await fetchBackendInternal('/api/security/kill-switch', {
        method: 'POST',
        actor: auth.session.email,
        body: JSON.stringify({ reason: body.reason }),
      });
      const data = await resp.json().catch(() => ({}));
      return NextResponse.json(data, { status: resp.status });
    }

    if (action === 'create-honey-token') {
      const resp = await fetchBackendInternal('/api/security/honey-tokens', {
        method: 'POST',
        actor: auth.session.email,
        body: JSON.stringify({
          kind: body.kind,
          label: body.label,
          customValue: body.customValue,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      return NextResponse.json(data, { status: resp.status });
    }

    return NextResponse.json({ success: false, error: 'Ação de segurança inválida.' }, { status: 400 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao executar ação de segurança.';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = requireAdminSession(request);
  if (auth.errorResponse) return auth.errorResponse;

  const ip = request.nextUrl.searchParams.get('ip') || '';
  if (!ip) {
    return NextResponse.json({ success: false, error: 'ip é obrigatório.' }, { status: 400 });
  }

  try {
    const resp = await fetchBackendInternal(`/api/security/bans/${encodeURIComponent(ip)}`, {
      method: 'DELETE',
      actor: auth.session.email,
    });
    const data = await resp.json().catch(() => ({}));
    return NextResponse.json(data, { status: resp.status });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao remover ban de IP.';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}
