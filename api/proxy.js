export default async function handler(req, res) {
  try {
    const url = new URL(req.url, `https://${req.headers.host}`);
    const apiKey = url.searchParams.get('key');

    // Убираем префикс /api/proxy, если он есть, и оставляем только чистый путь без ?key=
    let targetPath = url.pathname.replace(/^\/api\/proxy/, '');
    if (!targetPath.startsWith('/v1beta')) {
      targetPath = '/v1beta/models/gemini-2.5-flash:generateContent';
    }

    const targetUrl = `https://googleapis.com${targetPath}`;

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
        maxOutputTokens: 100
      };
    }

    const response = await fetch(targetUrl, {
      method: req.method,
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { 'x-goog-api-key': apiKey } : {})
      },
      body: req.method !== 'GET' ? JSON.stringify(bodyObj) : undefined,
      signal: AbortSignal.timeout(9000)
    });

    const data = await response.text();
    res.setHeader('Content-Type', 'application/json');
    return res.status(response.status).send(data);
  } catch (err) {
    return res.status(502).json({ error: 'Proxy fetch failed', details: err.message });
  }
}
