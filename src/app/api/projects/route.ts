import { NextRequest, NextResponse } from 'next/server';
import { fetchBackendInternal, requireAdminSession } from '@/lib/internalAuth';

export async function GET(request: NextRequest) {
  const auth = requireAdminSession(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const resp = await fetchBackendInternal('/api/projects', {
      method: 'GET',
      actor: auth.session.email,
    });
    const data = await resp.json().catch(() => ({}));
    return NextResponse.json(data, { status: resp.status });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Falha ao consultar projetos no backend';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}

export async function POST(request: NextRequest) {
  const auth = requireAdminSession(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const resp = await fetchBackendInternal('/api/projects', {
      method: 'POST',
      actor: auth.session.email,
      body: JSON.stringify(body),
    });
    const data = await resp.json().catch(() => ({}));
    return NextResponse.json(data, { status: resp.status });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Falha ao criar projeto no backend';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}
