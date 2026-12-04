export default async function handler(req, res) {
  const url = new URL(req.url, `https://${req.headers.host}`);
  let targetPath = url.pathname.replace(/^\/api\/proxy/, '');
  
  // Подменяем имя модели на актуальную рабочую модель Gemini
  targetPath = targetPath.replace('gemini-3.5-flash', 'gemini-2.5-flash');
  
  // Передаем ключ через заголовок x-goog-api-key (требование для новых ключей AQ.)
  const apiKey = url.searchParams.get('key');
  const targetUrl = `https://googleapis.com${targetPath}`;

  const bodyData = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);

  const response = await fetch(targetUrl, {
    method: req.method,
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey || '',
    },
    body: req.method !== 'GET' ? bodyData : undefined,
  });

  const data = await response.text();
  res.status(response.status).send(data);
}
