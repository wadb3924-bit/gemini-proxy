export default async function handler(req, res) {
  try {
    const url = new URL(req.url, `https://${req.headers.host}`);
    const apiKey = url.searchParams.get('key');

    // Получаем путь из query-параметра path (или из оригинального url.pathname)
    const rewrittenPath = url.searchParams.get('path');
    let targetPath = '';

    if (rewrittenPath) {
      targetPath = `/v1beta/${rewrittenPath}`;
    } else {
      targetPath = url.pathname.replace(/^\/api\/proxy/, '');
    }

    if (!targetPath.startsWith('/v1beta')) {
      targetPath = '/v1beta/models/gemini-2.5-flash:generateContent';
    }

    // Обязательно используем generativelanguage.googleapis.com
    const targetUrl = new URL(`https://generativelanguage.googleapis.com${targetPath}`);
    if (apiKey) {
      targetUrl.searchParams.set('key', apiKey);
    }

    let bodyObj = req.body;
    if (typeof req.body === 'string' && req.body.length > 0) {
      try {
        bodyObj = JSON.parse(req.body);
      } catch (e) {
        return res.status(400).json({ error: 'Invalid JSON body' });
      }
    }

    if (bodyObj && typeof bodyObj === 'object') {
      bodyObj.generationConfig = {
        ...bodyObj.generationConfig,
        maxOutputTokens: 300,
        // Отключаем бюджет на размышления, чтобы все токены шли в быстрый ответ
        thinkingConfig: { thinkingBudget: 0 }
      };
    }

    const response = await fetch(targetUrl.toString(), {
      method: req.method,
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { 'x-goog-api-key': apiKey } : {})
      },
      body: req.method !== 'GET' && bodyObj ? JSON.stringify(bodyObj) : undefined,
      signal: AbortSignal.timeout(9500)
    });

    const data = await response.text();
    res.setHeader('Content-Type', 'application/json');
    return res.status(response.status).send(data);
  } catch (err) {
    return res.status(502).json({ error: 'Proxy fetch failed', details: err.message });
  }
}
