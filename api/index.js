const app = require('../backend/server');

module.exports = (req, res) => {
  let requestUrl;
  try {
    requestUrl = new URL(req.url, 'https://vercel.local');
  } catch {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ message: 'Invalid request URL' }));
    return;
  }

  const apiPath = requestUrl.searchParams.get('__path');
  if (!apiPath || !apiPath.startsWith('/api/')) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ message: 'Invalid API route' }));
    return;
  }

  requestUrl.searchParams.delete('__path');
  req.url = `${apiPath}${requestUrl.search}`;
  app(req, res);
};
