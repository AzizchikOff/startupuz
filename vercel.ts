// Only a verified Render origin may receive browser cookies and API requests.
const backend = process.env.STARTUPHUB_RENDER_ORIGIN;
if (!backend || !/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(backend)) {
  throw new Error('Set STARTUPHUB_RENDER_ORIGIN to the verified HTTPS Render origin without a trailing slash.');
}

export const config = {
  framework: 'vite',
  outputDirectory: 'dist',
  rewrites: [
    { source: '/api/:path*', destination: backend + '/api/:path*' },
    { source: '/((?!api(?:/|$)|assets(?:/|$)).*)', destination: '/index.html' },
  ],
  headers: [{
    source: '/(.*)',
    headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'same-origin' },
      { key: 'Content-Security-Policy', value: "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'" },
    ],
  }],
};
