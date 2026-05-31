const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-File-Path',
};

async function verifyJWT(token, secret) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const base64UrlDecode = (str) =>
      Uint8Array.from(
        atob(str.replace(/-/g, '+').replace(/_/g, '/')),
        (c) => c.charCodeAt(0)
      );

    const signature = base64UrlDecode(parts[2]);
    const data = encoder.encode(`${parts[0]}.${parts[1]}`);

    const valid = await crypto.subtle.verify('HMAC', key, signature, data);
    if (!valid) return null;

    const payload = JSON.parse(
      new TextDecoder().decode(base64UrlDecode(parts[1]))
    );
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;

    return payload;
  } catch {
    return null;
  }
}

function withCors(response) {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(CORS_HEADERS)) headers.set(k, v);
  return new Response(response.body, { status: response.status, headers });
}

async function handleUpload(request, env) {
  const authHeader = request.headers.get('Authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) return new Response('Unauthorized', { status: 401 });
  const token = authHeader.slice(7);
  if (!token || !(await verifyJWT(token, env.SUPABASE_JWT_SECRET))) {
    return new Response('Unauthorized', { status: 401 });
  }

  const key = request.headers.get('X-File-Path');
  const contentType = request.headers.get('Content-Type') || 'application/octet-stream';

  if (!key) return new Response('Missing X-File-Path header', { status: 400 });
  if (key.startsWith('/') || key.includes('..')) {
    return new Response('Invalid file path', { status: 400 });
  }

  await env.BUCKET.put(key, request.body, { httpMetadata: { contentType } });

  return Response.json({ url: `${env.R2_PUBLIC_URL}/${key}` });
}

async function handleDelete(request, env) {
  const authHeader = request.headers.get('Authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) return new Response('Unauthorized', { status: 401 });
  const token = authHeader.slice(7);
  if (!token || !(await verifyJWT(token, env.SUPABASE_JWT_SECRET))) {
    return new Response('Unauthorized', { status: 401 });
  }

  let key;
  try {
    ({ key } = await request.json());
  } catch {
    return new Response('Invalid JSON body', { status: 400 });
  }
  if (!key) return new Response('Missing key in body', { status: 400 });

  await env.BUCKET.delete(key);
  return Response.json({ success: true });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS_HEADERS });
    }

    const { pathname } = new URL(request.url);

    let response;
    if (request.method === 'POST' && pathname === '/upload') {
      response = await handleUpload(request, env);
    } else if (request.method === 'DELETE' && pathname === '/delete') {
      response = await handleDelete(request, env);
    } else {
      response = new Response('Not Found', { status: 404 });
    }

    return withCors(response);
  },
};
