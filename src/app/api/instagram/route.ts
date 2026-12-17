import { NextRequest, NextResponse } from 'next/server';
import { fetchBackendInternal, requireAdminSession } from '@/lib/internalAuth';

export async function GET(request: NextRequest) {
  const auth = requireAdminSession(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const scope = request.nextUrl.searchParams.get('scope') || 'overview';
    const igUserId = request.nextUrl.searchParams.get('igUserId') || '';
    const qs = igUserId && igUserId !== 'all' ? `?igUserId=${encodeURIComponent(igUserId)}` : '';
    const endpoint =
      scope === 'insights'
        ? `/api/projects/instagram/insights${qs}`
        : `/api/projects/instagram/overview${qs}`;
    const resp = await fetchBackendInternal(endpoint, {
      method: 'GET',
      actor: auth.session.email,
    });
    const data = await resp.json().catch(() => ({}));
    return NextResponse.json(
      {
        ...data,
        appId: data.appId || process.env.NEXT_PUBLIC_META_APP_ID || '',
        instagramConfigId:
          data.instagramConfigId ||
          process.env.NEXT_PUBLIC_META_IG_CONFIG_ID ||
          '',
      },
      { status: resp.status }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Falha ao consultar Instagram no backend';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}

export async function POST(request: NextRequest) {
  const auth = requireAdminSession(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const action = String(body.action || 'onboard');
    const map: Record<string, string> = {
      onboard: '/api/projects/instagram/onboard',
      reply: '/api/projects/instagram/reply',
      dm: '/api/projects/instagram/dm',
      reel: '/api/projects/instagram/reels/publish',
    };
    const path = map[action] || map.onboard;

    const resp = await fetchBackendInternal(path, {
      method: 'POST',
      actor: auth.session.email,
      body: JSON.stringify(body),
    });
    const data = await resp.json().catch(() => ({}));
    return NextResponse.json(data, { status: resp.status });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro na operação Instagram';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = requireAdminSession(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const eventId = request.nextUrl.searchParams.get('eventId') || '';
    if (eventId) {
      const resp = await fetchBackendInternal(
        `/api/projects/instagram/events/${encodeURIComponent(eventId)}`,
        {
          method: 'DELETE',
          actor: auth.session.email,
        }
      );
      const data = await resp.json().catch(() => ({}));
      return NextResponse.json(data, { status: resp.status });
    }

    const igUserId = request.nextUrl.searchParams.get('igUserId') || '';
    if (!igUserId) {
      return NextResponse.json({ success: false, error: 'igUserId ou eventId é obrigatório.' }, { status: 400 });
    }
    const resp = await fetchBackendInternal(
      `/api/projects/instagram/accounts/${encodeURIComponent(igUserId)}`,
      {
        method: 'DELETE',
        actor: auth.session.email,
      }
    );
    const data = await resp.json().catch(() => ({}));
    return NextResponse.json(data, { status: resp.status });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao remover registro do Instagram';
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}
