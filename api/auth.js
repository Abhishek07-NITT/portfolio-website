import crypto from 'node:crypto';
import {
  getAdminPassword,
  isAuthenticated,
  makeClearCookie,
  makeSessionCookie,
  readJsonBody,
  sendJson,
  signSession,
} from './_auth.js';
import { getStorageMode } from './_store.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const authed = isAuthenticated(req);
    return sendJson(res, 200, {
      authenticated: authed,
      storageMode: getStorageMode(),
      emailConfigured: Boolean(process.env.RESEND_API_KEY || process.env.WEB3FORMS_ACCESS_KEY),
      isLocalDev: !process.env.VERCEL,
    });
  }

  if (req.method === 'POST') {
    let body;
    try {
      body = await readJsonBody(req);
    } catch {
      return sendJson(res, 400, { error: 'Invalid JSON body' });
    }

    if (body.action === 'logout') {
      return sendJson(
        res,
        200,
        { authenticated: false },
        { 'Set-Cookie': makeClearCookie() }
      );
    }

    const expected = getAdminPassword();
    if (!expected) {
      return sendJson(res, 503, {
        error: 'ADMIN_PASSWORD environment variable is not set in Vercel project settings.',
      });
    }

    const supplied = String(body.password || '');
    const a = Buffer.from(supplied);
    const b = Buffer.from(expected);
    const match = a.length === b.length && crypto.timingSafeEqual(a, b);

    if (!match) {
      return sendJson(res, 401, { error: 'Incorrect password.' });
    }

    const token = signSession({
      role: 'admin',
      iat: Date.now(),
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    });

    return sendJson(
      res,
      200,
      {
        authenticated: true,
        storageMode: getStorageMode(),
        emailConfigured: Boolean(process.env.RESEND_API_KEY || process.env.WEB3FORMS_ACCESS_KEY),
      },
      { 'Set-Cookie': makeSessionCookie(token) }
    );
  }

  return sendJson(res, 405, { error: 'Method not allowed' });
}
