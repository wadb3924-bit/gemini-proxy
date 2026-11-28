export default async function handler(req, res) {
  const path = req.url.replace(/^\/api\/proxy/, '');
  const bodyData = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
  
  const response = await fetch('https://googleapis.com' + path, {
    method: req.method,
    headers: { 'Content-Type': 'application/json' },
    body: req.method !== 'GET' ? bodyData : undefined,
  });
  
  const data = await response.text();
  res.status(response.status).send(data);
}
