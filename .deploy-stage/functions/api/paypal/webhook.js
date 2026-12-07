// PayPal Webhook Proxy for Cloudflare Pages (jdp.team -> portal.jdp.team)
// Forwards any incoming PayPal webhook payload to the VPS portal backend

export async function onRequest(context) {
  const vpsTargetUrl = 'https://portal.jdp.team/api/webhooks/paypal';
  const req = context.request;

  const headers = new Headers(req.headers);
  headers.set('X-Forwarded-Host', 'jdp.team');
  headers.set('X-Forwarded-Proto', 'https');

  const init = {
    method: req.method,
    headers,
    body: (req.method !== 'GET' && req.method !== 'HEAD') ? await req.arrayBuffer() : null
  };

  try {
    const response = await fetch(vpsTargetUrl, init);
    const body = await response.arrayBuffer();
    return new Response(body, {
      status: response.status,
      headers: response.headers
    });
  } catch (err) {
    return new Response(JSON.stringify({
      error: 'Proxy to portal.jdp.team failed: ' + err.message
    }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
