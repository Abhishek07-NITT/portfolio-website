import crypto from 'node:crypto';
import { isAuthenticated, readJsonBody, sendJson } from './_auth.js';
import { getMessages, saveMessages } from './_store.js';

const TARGET_EMAIL = process.env.CONTACT_TO_EMAIL || 'abhishekgowtam102007@gmail.com';

async function deliverEmail({ name, email, message }) {
  // Option 1: Resend (Free tier: 3,000 emails/mo)
  if (process.env.RESEND_API_KEY) {
    try {
      const fromAddr = process.env.RESEND_FROM_EMAIL || 'Portfolio <onboarding@resend.dev>';
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddr,
          to: [TARGET_EMAIL],
          reply_to: email,
          subject: `Portfolio message from ${name}`,
          text: `From: ${name} <${email}>\n\n${message}`,
        }),
      });
      if (r.ok) return { delivered: true, provider: 'resend' };
    } catch (err) {
      console.error('Resend delivery failed:', err);
    }
  }

  // Option 2: Web3Forms (Free tier: unlimited forms, no custom DNS needed, delivers straight to Gmail)
  if (process.env.WEB3FORMS_ACCESS_KEY) {
    try {
      const r = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          access_key: process.env.WEB3FORMS_ACCESS_KEY,
          name,
          email,
          subject: `Portfolio message from ${name}`,
          message,
        }),
      });
      if (r.ok) return { delivered: true, provider: 'web3forms' };
    } catch (err) {
      console.error('Web3Forms delivery failed:', err);
    }
  }

  return { delivered: false, provider: 'inbox-only' };
}

export default async function handler(req, res) {
  // POST: Public contact form submission -> saves to /abhishek inbox AND emails Abhishek
  if (req.method === 'POST') {
    let body;
    try {
      body = await readJsonBody(req);
    } catch {
      return sendJson(res, 400, { error: 'Invalid JSON body' });
    }

    // Silent honeypot spam check
    if (body.website) {
      return sendJson(res, 200, { ok: true });
    }

    const name = String(body.name || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().slice(0, 160);
    const message = String(body.message || '').trim().slice(0, 4000);

    if (name.length < 2) return sendJson(res, 400, { error: 'Please enter your name.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendJson(res, 400, { error: 'Please enter a valid email address.' });
    }
    if (message.length < 5) {
      return sendJson(res, 400, { error: 'Please enter a message.' });
    }

    const entry = {
      id: crypto.randomUUID(),
      name,
      email,
      message,
      read: false,
      createdAt: Date.now(),
    };

    const existing = await getMessages();
    await saveMessages([entry, ...existing].slice(0, 200));

    const emailResult = await deliverEmail({ name, email, message });

    return sendJson(res, 200, {
      ok: true,
      id: entry.id,
      emailed: emailResult.delivered,
      provider: emailResult.provider,
    });
  }

  // GET / PATCH / DELETE: Authenticated admin inbox management for /abhishek
  if (!isAuthenticated(req)) {
    return sendJson(res, 401, { error: 'Unauthorized' });
  }

  if (req.method === 'GET') {
    const messages = await getMessages();
    return sendJson(res, 200, { messages });
  }

  if (req.method === 'PATCH') {
    const body = await readJsonBody(req);
    const messages = await getMessages();
    const updated = messages.map((m) =>
      m.id === body.id ? { ...m, read: Boolean(body.read) } : m
    );
    await saveMessages(updated);
    return sendJson(res, 200, { messages: updated });
  }

  if (req.method === 'DELETE') {
    const body = await readJsonBody(req);
    const messages = await getMessages();
    const updated = messages.filter((m) => m.id !== body.id);
    await saveMessages(updated);
    return sendJson(res, 200, { messages: updated });
  }

  return sendJson(res, 405, { error: 'Method not allowed' });
}
