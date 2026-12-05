export const config = {
  runtime: 'edge'
};

export default async function handler(req) {
  try {
    const url = new URL(req.url);
    const apiKey = url.searchParams.get('key');
    const rewrittenPath = url.searchParams.get('path');

    let targetPath = '';
    if (rewrittenPath) {
      targetPath = `/v1beta/${rewrittenPath}`;
    } else {
      targetPath = url.pathname.replace(/^\/api\/proxy/, '');
    }

    if (!targetPath.startsWith('/v1beta')) {
      targetPath = '/v1beta/models/gemini-3.5-flash-lite:generateContent';
    }

    const targetUrl = new URL(`https://generativelanguage.googleapis.com${targetPath}`);
    if (apiKey) {
      targetUrl.searchParams.set('key', apiKey);
    }

    let bodyObj = null;
    if (req.method !== 'GET') {
      const rawBody = await req.text();
      if (rawBody && rawBody.length > 0) {
        try {
          bodyObj = JSON.parse(rawBody);
        } catch (e) {
          return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
    }

    if (bodyObj && typeof bodyObj === 'object') {
      bodyObj.generationConfig = {
        ...bodyObj.generationConfig,
        maxOutputTokens: 150,
        // Отключаем длительные размышления, чтобы ответ приходил за 1.5 - 2 секунды
        thinkingConfig: {
          thinkingBudget: 0
        }
      };
    }

    const response = await fetch(targetUrl.toString(), {
      method: req.method,
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { 'x-goog-api-key': apiKey } : {})
      },
      body: bodyObj ? JSON.stringify(bodyObj) : undefined,
      signal: AbortSignal.timeout(24000)
    });

    const data = await response.text();

    // Если вдруг конкретная модель не поддерживает поле thinkingConfig, повторим запрос без него
    if (response.status === 400 && data.includes('thinkingConfig') && bodyObj?.generationConfig) {
      delete bodyObj.generationConfig.thinkingConfig;
      const retryResp = await fetch(targetUrl.toString(), {
        method: req.method,
        headers: {
          'Content-Type': 'application/json',
          ...(apiKey ? { 'x-goog-api-key': apiKey } : {})
        },
        body: JSON.stringify(bodyObj),
        signal: AbortSignal.timeout(24000)
      });
      const retryData = await retryResp.text();
      return new Response(retryData, {
        status: retryResp.status,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return new Response(data, {
      status: response.status,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: 'Proxy fetch failed', details: err.message }),
      {
        status: 502,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}
