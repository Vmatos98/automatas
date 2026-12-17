import { NextRequest, NextResponse } from 'next/server';
import {
  fetchBackendInternal,
  getBackendUrl,
  isValidResourceId,
  requireAdminSession,
  requireAdminStepUpIfEnabled,
} from '@/lib/internalAuth';

export async function GET(request: NextRequest) {
  const scope = request.nextUrl.searchParams.get('scope') || 'plans';
  const accountJwt = request.headers.get('x-account-jwt') || '';

  try {
    if (scope === 'admin') {
      const auth = requireAdminSession(request);
      if (auth.errorResponse) return auth.errorResponse;
      const resp = await fetchBackendInternal('/api/billing/admin/overview', {
        method: 'GET',
        actor: auth.session.email,
      });
      const data = await resp.json().catch(() => ({}));
      return NextResponse.json(data, { status: resp.status });
    }

    const backendUrl = getBackendUrl();
    let url = `${backendUrl}/api/billing/plans`;
    const headers: Record<string, string> = {};

    if (scope === 'me') {
      url = `${backendUrl}/api/billing/me`;
      headers['x-account-jwt'] = accountJwt;
    } else if (scope === 'workspace') {
      url = `${backendUrl}/api/billing/workspace`;
      headers['x-account-jwt'] = accountJwt;
    }

    const resp = await fetch(url, { headers, cache: 'no-store' });
    const data = await resp.json().catch(() => ({}));
    return NextResponse.json(data, { status: resp.status });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Falha ao consultar financeiro no backend';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const action = String(body.action || '');
    const accountJwt = request.headers.get('x-account-jwt') || '';

    if (
      action === 'admin-create-account' ||
      action === 'admin-generate-codes' ||
      action === 'admin-mark-paid'
    ) {
      const auth = requireAdminSession(request);
      if (auth.errorResponse) return auth.errorResponse;

      if (action === 'admin-generate-codes' || action === 'admin-mark-paid') {
        const stepUpErr = await requireAdminStepUpIfEnabled(request, auth.session);
        if (stepUpErr) return stepUpErr;
      }

      let path = '';
      if (action === 'admin-create-account') {
        path = '/api/billing/admin/accounts';
      } else if (action === 'admin-generate-codes') {
        path = '/api/billing/admin/courtesy-codes';
      } else {
        const invoiceId = String(body.invoiceId || '').trim();
        if (!invoiceId || !isValidResourceId(invoiceId)) {
          return NextResponse.json({ success: false, error: 'invoiceId inválido.' }, { status: 400 });
        }
        path = `/api/billing/admin/invoices/${encodeURIComponent(invoiceId)}/mark-paid`;
      }

      const resp = await fetchBackendInternal(path, {
        method: 'POST',
        actor: auth.session.email,
        body: JSON.stringify(body),
      });
      const data = await resp.json().catch(() => ({}));
      return NextResponse.json(data, { status: resp.status });
    }

    const backendUrl = getBackendUrl();
    let url = '';
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };

    if (action === 'register') {
      url = `${backendUrl}/api/billing/auth/register`;
    } else if (action === 'subscribe') {
      url = `${backendUrl}/api/billing/subscribe`;
      headers['x-account-jwt'] = accountJwt;
    } else if (action === 'redeem-code') {
      url = `${backendUrl}/api/billing/redeem-code`;
      headers['x-account-jwt'] = accountJwt;
    } else {
      return NextResponse.json({ success: false, error: 'Ação financeira inválida.' }, { status: 400 });
    }

    const resp = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
    const data = await resp.json().catch(() => ({}));
    return NextResponse.json(data, { status: resp.status });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro na operação financeira';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const accountJwt = request.headers.get('x-account-jwt') || '';

    if (body.scope === 'me') {
      const resp = await fetch(`${getBackendUrl()}/api/billing/me`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-account-jwt': accountJwt,
        },
        body: JSON.stringify(body),
      });
      const data = await resp.json().catch(() => ({}));
      return NextResponse.json(data, { status: resp.status });
    }

    const auth = requireAdminSession(request);
    if (auth.errorResponse) return auth.errorResponse;

    const accountId = String(body.id || '').trim();
    if (!accountId || !isValidResourceId(accountId)) {
      return NextResponse.json({ success: false, error: 'id da conta inválido.' }, { status: 400 });
    }
    const resp = await fetchBackendInternal(
      `/api/billing/admin/accounts/${encodeURIComponent(accountId)}`,
      {
        method: 'PATCH',
        actor: auth.session.email,
        body: JSON.stringify(body),
      }
    );
    const data = await resp.json().catch(() => ({}));
    return NextResponse.json(data, { status: resp.status });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao atualizar conta';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = requireAdminSession(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const code = request.nextUrl.searchParams.get('code') || '';
    if (!code) {
      return NextResponse.json({ success: false, error: 'code obrigatório.' }, { status: 400 });
    }
    const resp = await fetchBackendInternal(
      `/api/billing/admin/courtesy-codes/${encodeURIComponent(code)}`,
      {
        method: 'DELETE',
        actor: auth.session.email,
      }
    );
    const data = await resp.json().catch(() => ({}));
    return NextResponse.json(data, { status: resp.status });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao remover código';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}
