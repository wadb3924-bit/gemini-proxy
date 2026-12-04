export default async function handler(req, res) {
  const url = new URL(req.url, `https://${req.headers.host}`);
  let targetPath = url.pathname.replace(/^\/api\/proxy/, '');
  
  // Заменяем имя модели на актуальную gemini-4-hydrogen
  targetPath = targetPath.replace('gemini-2.5-flash', 'gemini-4-hydrogen');
  
  const apiKey = url.searchParams.get('key');
  // ВАЖНО: поддомен generativelanguage.googleapis.com обязателен для работы API
  const targetUrl = `https://generativelanguage.googleapis.com${targetPath}`;

  let bodyObj = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  if (bodyObj && typeof bodyObj === 'object') {
    bodyObj.generationConfig = {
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
