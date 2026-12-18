import { NextRequest, NextResponse } from 'next/server';
import {
  fetchBackendInternal,
  getBackendUrl,
  isValidResourceId,
  requireAdminSession,
  requireAdminStepUpIfEnabled,
  sanitizeProxyPath,
} from '@/lib/internalAuth';

const ALLOWED_FISCAL_ROOTS = new Set([
  'status',
  'provision',
  'rotate-key',
  'emitters',
  'documents',
  'nfse',
  'tax-calculator',
]);

async function proxyRequest(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path } = await context.params;
    const subPath = sanitizeProxyPath(path, ALLOWED_FISCAL_ROOTS);
    if (!subPath) {
      return NextResponse.json(
        { success: false, error: 'Caminho fiscal inválido ou não permitido.' },
        { status: 400 }
      );
    }

    const url = new URL(request.url);
    const projectId = url.searchParams.get('projectId');
    url.searchParams.delete('projectId');
    const qs = url.searchParams.toString();

    const projectJwt = request.headers.get('x-project-jwt')?.trim() || '';
    const method = request.method;
    let body: string | undefined;
    if (!['GET', 'HEAD'].includes(method)) {
      const text = await request.text();
      if (text) {
        body = text;
      }
    }

    let resp: Response;

    if (projectJwt && !projectId) {
      const targetUrl = `${getBackendUrl()}/api/hub/v1/fiscal/${subPath}${qs ? `?${qs}` : ''}`;
      const headers: Record<string, string> = { 'x-project-jwt': projectJwt };
      if (body) headers['Content-Type'] = 'application/json';
      resp = await fetch(targetUrl, {
        method,
        headers,
        body,
        cache: 'no-store',
      });
    } else if (projectId) {
      const auth = requireAdminSession(request);
      if (auth.errorResponse) return auth.errorResponse;

      // Segurança (C6): exigir Step-Up Auth (2FA) quando ativo para upload de certificado .pfx e rotação de chave fiscal
      if (
        method === 'POST' &&
        (subPath.endsWith('/certificate') || subPath === 'rotate-key')
      ) {
        const stepUpErr = await requireAdminStepUpIfEnabled(request, auth.session);
        if (stepUpErr) return stepUpErr;
      }

      if (!isValidResourceId(projectId)) {
        return NextResponse.json(
          { success: false, error: 'projectId inválido.' },
          { status: 400 }
        );
      }

      const pathAndQuery = `/api/projects/${encodeURIComponent(projectId)}/fiscal/${subPath}${qs ? `?${qs}` : ''}`;
      resp = await fetchBackendInternal(pathAndQuery, {
        method,
        body,
        actor: auth.session.email,
      });
    } else {
      return NextResponse.json(
        { success: false, error: 'Informe projectId (admin autenticado) ou header x-project-jwt.' },
        { status: 400 }
      );
    }

    const contentType = resp.headers.get('content-type') || '';
    if (contentType.includes('application/pdf')) {
      const buf = await resp.arrayBuffer();
      return new NextResponse(buf, {
        status: resp.status,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition':
            resp.headers.get('content-disposition') || 'inline; filename="documento-fiscal.pdf"',
        },
      });
    }

    const data = await resp.json().catch(() => ({}));
    return NextResponse.json(data, { status: resp.status });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Falha ao comunicar com o backend fiscal.';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx);
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx);
}

export async function PUT(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx);
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx);
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx);
}
