import app, { serverReady } from '../server.js';

export default async function handler(req: any, res: any) {
  // Vercel must never cache API responses: sync reads must come from MongoDB.
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0, s-maxage=0');
  res.setHeader('CDN-Cache-Control', 'no-store');
  res.setHeader('Vercel-CDN-Cache-Control', 'no-store');
  res.setHeader('Surrogate-Control', 'no-store');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  await serverReady;
  return app(req, res);
}
