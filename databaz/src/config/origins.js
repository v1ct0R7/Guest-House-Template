// Origins allowed to call the API with credentials. On Vercel the project's own
// production / deployment / branch hosts are added automatically, so the
// public site and /admin (same domain) work without listing them in CORS_ORIGIN.
function allowedOrigins() {
  const list = (process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:5174')
    .split(',').map((value) => value.trim()).filter(Boolean);
  for (const host of [process.env.VERCEL_PROJECT_PRODUCTION_URL, process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]) {
    if (host) list.push(`https://${host}`);
  }
  return [...new Set(list)];
}

module.exports = { allowedOrigins };
