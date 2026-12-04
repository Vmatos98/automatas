import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL =
  process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL || 'http://127.0.0.1:4000';
const INTERNAL_API_KEY =
  process.env.INTERNAL_API_KEY || 'automatas_internal_secret_key_2026';

async function proxyRequest(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path } = await context.params;
    const subPath = (path || []).join('/');

    const url = new URL(request.url);
    const projectId = url.searchParams.get('projectId');
    url.searchParams.delete('projectId');
    const qs = url.searchParams.toString();

    const projectJwt = request.headers.get('x-project-jwt');

    let targetUrl: string;
    const headers: Record<string, string> = {};

    if (projectJwt && !projectId) {
      targetUrl = `${BACKEND_URL}/api/hub/fiscal/${subPath}${qs ? `?${qs}` : ''}`;
      headers['x-project-jwt'] = projectJwt;
    } else if (projectId) {
      targetUrl = `${BACKEND_URL}/api/projects/${encodeURIComponent(projectId)}/fiscal/${subPath}${qs ? `?${qs}` : ''}`;
      headers['x-api-key'] = INTERNAL_API_KEY;
    } else {
      return NextResponse.json(
        { success: false, error: 'Informe projectId ou header x-project-jwt.' },
        { status: 400 }
      );
    }

    const method = request.method;
    let body: string | undefined;
    if (!['GET', 'HEAD'].includes(method)) {
      const text = await request.text();
      if (text) {
        body = text;
        headers['Content-Type'] = 'application/json';
      }
    }

    const resp = await fetch(targetUrl, {
      method,
      headers,
      body,
      cache: 'no-store',
    });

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
