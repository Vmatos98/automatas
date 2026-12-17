import { NextRequest, NextResponse } from 'next/server';
import {
  fetchBackendInternal,
  isValidResourceId,
  requireAdminSession,
  requireAdminStepUpIfEnabled,
} from '@/lib/internalAuth';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAdminSession(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    if (!isValidResourceId(id)) {
      return NextResponse.json({ success: false, error: 'ID de projeto inválido.' }, { status: 400 });
    }
    const body = await request.json();
    const stepUpErr = await requireAdminStepUpIfEnabled(request, auth.session);
    if (stepUpErr) return stepUpErr;

    const resp = await fetchBackendInternal(`/api/projects/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      actor: auth.session.email,
      body: JSON.stringify(body),
    });
    const data = await resp.json().catch(() => ({}));
    return NextResponse.json(data, { status: resp.status });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao atualizar projeto';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAdminSession(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    if (!isValidResourceId(id)) {
      return NextResponse.json({ success: false, error: 'ID de projeto inválido.' }, { status: 400 });
    }
    const body = await request.json().catch(() => ({}));
    const allowedActions = new Set(['rotate-key', 'rotate-jwt', 'assign-phone', 'assign-instagram']);
    const action = allowedActions.has(String(body.action)) ? String(body.action) : 'rotate-key';

    if (action === 'rotate-key' || action === 'rotate-jwt') {
      const stepUpErr = await requireAdminStepUpIfEnabled(request, auth.session);
      if (stepUpErr) return stepUpErr;
    }

    const resp = await fetchBackendInternal(
      `/api/projects/${encodeURIComponent(id)}/${action}`,
      {
        method: 'POST',
        actor: auth.session.email,
        body: JSON.stringify(body),
      }
    );
    const data = await resp.json().catch(() => ({}));
    return NextResponse.json(data, { status: resp.status });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao executar ação do projeto';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAdminSession(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    if (!isValidResourceId(id)) {
      return NextResponse.json({ success: false, error: 'ID de projeto inválido.' }, { status: 400 });
    }
    const stepUpErr = await requireAdminStepUpIfEnabled(request, auth.session);
    if (stepUpErr) return stepUpErr;

    const resp = await fetchBackendInternal(`/api/projects/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      actor: auth.session.email,
    });
    const data = await resp.json().catch(() => ({}));
    return NextResponse.json(data, { status: resp.status });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao excluir projeto';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}
