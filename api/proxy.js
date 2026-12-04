export default async function handler(req, res) {
  const url = new URL(req.url, `https://${req.headers.host}`);
  let targetPath = url.pathname.replace(/^\/api\/proxy/, '');
  
  // Гарантированно ставим рабочую модель gemini-2.5-flash
  targetPath = targetPath.replace(/gemini-[^:]+/, 'gemini-2.5-flash');
  
  const apiKey = url.searchParams.get('key');
  const targetUrl = `https://googleapis.com${targetPath}`;

  let bodyObj = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  if (bodyObj && typeof bodyObj === 'object') {
    bodyObj.generationConfig = {
      thinkingConfig: { thinkingBudget: 0 },
      maxOutputTokens: 100
    };
  }

  const response = await fetch(targetUrl, {
    method: req.method,
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey || '',
    },
    body: req.method !== 'GET' ? JSON.stringify(bodyObj) : undefined,
  });

  const data = await response.text();
  res.status(response.status).send(data);
}
