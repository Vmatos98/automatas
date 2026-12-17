'use client';

/**
 * Cliente WebCrypto DPoP (RFC 9449 leve) para vínculo criptográfico da sessão ao navegador.
 * A chave privada ECDSA P-256 é gerada com `extractable: false` em memória (não-exportável),
 * impedindo que cookies/tokens copiados para outro navegador ou script funcionem.
 */

export interface DpopPublicJwk {
  kty: 'EC';
  crv: 'P-256';
  x: string;
  y: string;
}

export interface DpopSessionHandle {
  sessionId: string;
  publicKeyJwk: DpopPublicJwk;
  signProof: (method: string) => Promise<string>;
  startMonitoring: (onRevoked: (reason: string, code: string) => void) => () => void;
}

const DPOP_IDB_NAME = 'automatas_dpop_keys';
const DPOP_IDB_STORE = 'keys';

function openDpopDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DPOP_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(DPOP_IDB_STORE)) {
          db.createObjectStore(DPOP_IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function saveDpopKey(sessionId: string, privateKey: CryptoKey, publicKeyJwk: DpopPublicJwk): Promise<void> {
  const db = await openDpopDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(DPOP_IDB_STORE, 'readwrite');
      tx.objectStore(DPOP_IDB_STORE).put({ privateKey, publicKeyJwk }, sessionId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadDpopKey(
  sessionId: string
): Promise<{ privateKey: CryptoKey; publicKeyJwk: DpopPublicJwk } | null> {
  const db = await openDpopDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(DPOP_IDB_STORE, 'readonly');
      const req = tx.objectStore(DPOP_IDB_STORE).get(sessionId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function deleteDpopKey(sessionId: string): Promise<void> {
  const db = await openDpopDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(DPOP_IDB_STORE, 'readwrite');
      tx.objectStore(DPOP_IDB_STORE).delete(sessionId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function jsonToBase64Url(obj: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  return bytesToBase64Url(bytes);
}

function randomJti(): string {
  const arr = new Uint8Array(12);
  crypto.getRandomValues(arr);
  return bytesToBase64Url(arr);
}

export async function generateDpopKeyPair(): Promise<{
  privateKey: CryptoKey;
  publicKeyJwk: DpopPublicJwk;
}> {
  const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    false, // NÃO-EXPORTÁVEL: a chave privada nunca sai do WebCrypto
    ['sign', 'verify']
  );

  const rawJwk = await crypto.subtle.exportKey('jwk', keyPair.publicKey);
  if (rawJwk.kty !== 'EC' || rawJwk.crv !== 'P-256' || !rawJwk.x || !rawJwk.y) {
    throw new Error('Falha ao exportar chave pública ECDSA P-256.');
  }

  return {
    privateKey: keyPair.privateKey,
    publicKeyJwk: {
      kty: 'EC',
      crv: 'P-256',
      x: rawJwk.x,
      y: rawJwk.y,
    },
  };
}

export async function signDpopProofWithKey(
  privateKey: CryptoKey,
  method: string,
  sessionId?: string
): Promise<string> {
  const headerB64 = jsonToBase64Url({ alg: 'ES256', typ: 'dpop+jwt' });
  const payloadB64 = jsonToBase64Url({
    htm: method.toUpperCase(),
    iat: Math.floor(Date.now() / 1000),
    jti: randomJti(),
    ...(sessionId ? { sid: sessionId } : {}),
  });
  const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
  const sigBuf = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    privateKey,
    signingInput
  );
  const sigB64 = bytesToBase64Url(new Uint8Array(sigBuf));
  return `${headerB64}.${payloadB64}.${sigB64}`;
}

/**
 * Troca um One-Time Ticket (`ctk_...`) por uma sessão HttpOnly vinculada à chave DPoP
 * recém-gerada neste navegador, retornando um handle para assinar chamadas e monitorar
 * revogação em tempo real via SSE + renovação silenciosa automática.
 */
export async function exchangeConnectTicketWithDpop(ticket: string): Promise<{
  ok: true;
  handle: DpopSessionHandle;
  expiresAt: string;
  scopes: string[];
}> {
  const { privateKey, publicKeyJwk } = await generateDpopKeyPair();
  const initialProof = await signDpopProofWithKey(privateKey, 'POST');

  const resp = await fetch('/api/hub/connect/exchange', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-dpop': initialProof,
    },
    body: JSON.stringify({ ticket, publicKeyJwk }),
  });

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || !data?.success || !data?.sessionId) {
    throw new Error(
      data?.error || 'Não foi possível validar o link de conexão de uso único.'
    );
  }

  const sessionId = String(data.sessionId);
  await saveDpopKey(sessionId, privateKey, publicKeyJwk);
  const refreshIntervalMs = Math.max(
    60_000,
    Math.floor(Number(data.accessExpiresInSeconds || 600) * 0.8) * 1000
  );

  const signProof = (method: string) => signDpopProofWithKey(privateKey, method, sessionId);

  const startMonitoring = (onRevoked: (reason: string, code: string) => void) => {
    let closed = false;
    let es: EventSource | null = null;

    // 1. Canal SSE em tempo real para logout imediato em colisão
    try {
      es = new EventSource(`/api/auth/session-events?sessionId=${encodeURIComponent(sessionId)}`);
      es.addEventListener('session_revoked', (evt: MessageEvent) => {
        if (closed) return;
        deleteDpopKey(sessionId).catch(() => {});
        try {
          const parsed = JSON.parse(evt.data);
          onRevoked(
            parsed?.reason || 'SESSION_REVOKED',
            parsed?.code || 'SESSION_REVOKED_CONCURRENT_ACCESS'
          );
        } catch {
          onRevoked('SESSION_REVOKED', 'SESSION_REVOKED_CONCURRENT_ACCESS');
        }
        es?.close();
      });
    } catch {
      // fallback no refresh periódico abaixo
    }

    // 2. Renovação silenciosa automática (Refresh Token Rotation)
    const timer = window.setInterval(async () => {
      if (closed) return;
      try {
        const proof = await signProof('POST');
        const refreshRes = await fetch('/api/auth/session-refresh', {
          method: 'POST',
          headers: { 'x-dpop': proof },
        });
        if (!refreshRes.ok) {
          if (refreshRes.status === 409) {
            return; // corrida simultânea de refresh no mesmo dispositivo; aguarda ciclo seguinte
          }
          const errData = await refreshRes.json().catch(() => ({}));
          deleteDpopKey(sessionId).catch(() => {});
          onRevoked(
            errData?.error || 'SESSION_EXPIRED',
            errData?.code || 'SESSION_REVOKED'
          );
        }
      } catch {
        // erro transitório de rede; tenta no próximo ciclo
      }
    }, refreshIntervalMs);

    return () => {
      closed = true;
      window.clearInterval(timer);
      es?.close();
    };
  };

  return {
    ok: true,
    handle: {
      sessionId,
      publicKeyJwk,
      signProof,
      startMonitoring,
    },
    expiresAt: String(data.expiresAt || ''),
    scopes: Array.isArray(data.scopes) ? data.scopes : [],
  };
}
