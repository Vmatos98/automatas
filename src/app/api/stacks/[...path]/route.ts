import { NextRequest, NextResponse } from 'next/server';
import {
  fetchBackendInternal,
  isValidResourceId,
  requireAdminSession,
  sanitizeProxyPath,
} from '@/lib/internalAuth';

const ALLOWED_STACK_ROOTS = new Set(['tenants']);

async function proxyRequest(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const auth = requireAdminSession(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { path } = await context.params;
    const subPath = sanitizeProxyPath(path, ALLOWED_STACK_ROOTS);
    if (!subPath) {
      return NextResponse.json(
        { success: false, error: 'Caminho de Stack inválido ou não permitido.' },
        { status: 400 }
      );
    }

    const url = new URL(request.url);
    const projectId = url.searchParams.get('projectId');
    url.searchParams.delete('projectId');
    const qs = url.searchParams.toString();

    if (!projectId || !isValidResourceId(projectId)) {
      return NextResponse.json(
        { success: false, error: 'Informe um projectId válido na query string.' },
        { status: 400 }
      );
    }

    const method = request.method;
    let body: string | undefined;
    if (!['GET', 'HEAD'].includes(method)) {
      const text = await request.text();
      if (text) {
        body = text;
      }
    }

    const pathAndQuery = `/api/projects/${encodeURIComponent(projectId)}/${subPath}${qs ? `?${qs}` : ''}`;
    const resp = await fetchBackendInternal(pathAndQuery, {
      method,
      body,
      actor: auth.session.email,
    });

    const data = await resp.json().catch(() => ({}));
    return NextResponse.json(data, { status: resp.status });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Falha ao comunicar com o backend de Stacks.';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx);
}
export async function POST(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx);
}
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx);
}
export async function DELETE(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx);
}
