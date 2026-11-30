/**
 * Server-Side Expo Router API Route: /api/llm
 * Proxies LLM requests to FreeLLMAPI gateway without CORS restrictions
 * Keeps API keys and upstream URLs secure on the server side
 */

export async function POST(request: Request) {
  try {
    const payload = await request.json().catch(() => ({}));

    const baseUrl = (
      process.env.FREELLM_BASE_URL ||
      process.env.EXPO_PUBLIC_FREELLMAPI_BASE_URL ||
      process.env.VITE_FREELLM_BASE_URL ||
      'https://api.freellmapi.co/v1'
    ).replace(/\/$/, '');

    const apiKey =
      process.env.FREELLM_API_KEY ||
      process.env.EXPO_PUBLIC_FREELLMAPI_KEY ||
      process.env.VITE_FREELLM_API_KEY ||
      '';

    const model =
      process.env.FREELLM_MODEL ||
      process.env.VITE_FREELLM_MODEL ||
      payload.model ||
      'auto';

    const upstreamPayload = {
      ...payload,
      model,
    };

    const upstreamUrl = `${baseUrl}/chat/completions`;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      const upstreamRes = await fetch(upstreamUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify(upstreamPayload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const responseText = await upstreamRes.text();
      let responseJson: any;
      try {
        responseJson = JSON.parse(responseText);
      } catch {
        responseJson = { error: responseText };
      }

      return new Response(JSON.stringify(responseJson), {
        status: upstreamRes.status,
        headers: {
          'Content-Type': 'application/json',
        },
      });
    } catch (fetchErr: any) {
      console.error(
        `[FreeLLM Proxy Error] Upstream server at ${upstreamUrl} is unreachable:`,
        fetchErr.message || fetchErr
      );
      return new Response(
        JSON.stringify({
          error: `Upstream FreeLLM server at ${upstreamUrl} is unreachable: ${fetchErr.message || fetchErr}`,
        }),
        {
          status: 502,
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
    }
  } catch (err: any) {
    console.error('[FreeLLM Proxy Error] Invalid request payload:', err);
    return new Response(
      JSON.stringify({
        error: `Invalid request payload or internal server error: ${err.message || err}`,
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  }
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
