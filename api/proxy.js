export default async function handler(req, res) {
  const url = new URL(req.url, `https://${req.headers.host}`);
  const targetPath = url.pathname.replace(/^\/api\/proxy/, '');
  const targetUrl = `https://googleapis.com${targetPath}${url.search}`;

  const bodyData = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);

  const response = await fetch(targetUrl, {
    method: req.method,
    headers: {
      'Content-Type': 'application/json',
    },
    body: req.method !== 'GET' ? bodyData : undefined,
  });

  const data = await response.text();
  res.status(response.status).send(data);
}

