import { isAuthenticated, readJsonBody, sendJson } from './_auth.js';
import { getContent, getStorageMode, saveContent } from './_store.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const content = await getContent();
    return sendJson(res, 200, {
      content,
      storageMode: getStorageMode(),
    });
  }

  if (req.method === 'PUT' || req.method === 'POST') {
    if (!isAuthenticated(req)) {
      return sendJson(res, 401, { error: 'Unauthorized. Please log in at /abhishek.' });
    }
    let body;
    try {
      body = await readJsonBody(req);
    } catch {
      return sendJson(res, 400, { error: 'Invalid JSON body' });
    }
    if (!body || typeof body !== 'object') {
      return sendJson(res, 400, { error: 'Missing content payload' });
    }
    const saved = await saveContent(body.content || body);
    return sendJson(res, 200, {
      ok: true,
      content: saved,
      storageMode: getStorageMode(),
    });
  }

  return sendJson(res, 405, { error: 'Method not allowed' });
}
