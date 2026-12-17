import { NextRequest, NextResponse } from 'next/server';
import { fetchBackendInternal } from '@/lib/internalAuth';
import { CONNECT_SID_COOKIE } from '@/app/api/hub/connect/exchange/route';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  // Segurança (C4): aceitar apenas o sessionId vindo do cookie HttpOnly do próprio navegador
  const sessionId = request.cookies.get(CONNECT_SID_COOKIE)?.value || '';

  if (!sessionId) {
    return NextResponse.json({ success: false, error: 'Sessão de conexão ausente.' }, { status: 401 });
  }

  try {
    const upstream = await fetchBackendInternal(
      `/api/auth/session/events?sessionId=${encodeURIComponent(sessionId)}`,
      {
        method: 'GET',
        actor: `session:${sessionId}`,
        headers: { Accept: 'text/event-stream' },
        signal: request.signal,
      }
    );

    if (!upstream.ok || !upstream.body) {
      return NextResponse.json(
        { success: false, error: 'Não foi possível abrir canal de eventos da sessão.' },
        { status: upstream.status || 502 }
      );
    }

    return new NextResponse(upstream.body, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch {
    return new NextResponse(null, { status: 204 });
  }
}
