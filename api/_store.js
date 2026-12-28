import fs from 'node:fs/promises';
import path from 'node:path';
import { get as blobGet, put as blobPut } from '@vercel/blob';
import { PROFILE } from '../src/data/profile.js';
import { BLOG_POSTS } from '../src/data/blogPosts.js';

const CONTENT_KEY = 'portfolio:content:v1';
const MESSAGES_KEY = 'portfolio:messages:v1';
const BLOB_CONTENT_PATH = 'portfolio/content.json';
const BLOB_MESSAGES_PATH = 'portfolio/messages.json';
const LOCAL_STORE_PATH = path.resolve(process.cwd(), '.local-store.json');

export function getDefaultContent() {
  return {
    home: {
      heroName: 'ABHISHEK',
      heroRole: 'Backend, AI & DevOps',
      navBrand: 'PORTFOLIO',
      githubHandle: PROFILE.handle,
      contactHeading: 'Get in touch.',
      contactNote: 'Reach out for internships, backend/AI collaborations, or DevOps projects.',
      homeBlogCount: 4,
      sections: {
        work: true,
        github: true,
        writing: true,
        contact: true,
      },
    },
    contactLinks: [
      {
        id: 'github',
        label: 'GitHub',
        handle: 'github.com/Abhishek07-NITT',
        url: 'https://github.com/Abhishek07-NITT',
      },
      {
        id: 'linkedin',
        label: 'LinkedIn',
        handle: 'linkedin.com/in/abhishek-s-nitt',
        url: 'https://www.linkedin.com/in/abhishek-s-nitt/',
      },
    ],
    projects: PROFILE.projects.map((p, idx) => ({
      ...p,
      showOnHome: true,
      order: idx,
    })),
    blogs: [...BLOG_POSTS]
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
      .map((post) => ({
        ...post,
        published: true,
      })),
  };
}

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (url && token) return { url: url.replace(/\/$/, ''), token };
  return null;
}

function hasBlobStorage() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

export function getStorageMode() {
  if (getRedisConfig()) return 'redis';
  if (hasBlobStorage()) return 'vercel-blob';
  return process.env.VERCEL ? 'memory-ephemeral' : 'local-file';
}

async function redisCommand(commandParts) {
  const cfg = getRedisConfig();
  if (!cfg) return null;
  const res = await fetch(cfg.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commandParts),
  });
  if (!res.ok) throw new Error(`Redis REST error: ${res.status}`);
  const data = await res.json();
  return data.result;
}

async function readBlobJson(pathname) {
  try {
    const res = await blobGet(pathname, { access: 'private', useCache: false });
    if (!res || res.statusCode !== 200 || !res.stream) return null;
    const text = await new Response(res.stream).text();
    return text ? JSON.parse(text) : null;
  } catch (err) {
    // 404 / not found on first write is expected
    if (err?.statusCode === 404 || String(err?.message || '').includes('404') || String(err?.name || '').includes('NotFound')) {
      return null;
    }
    console.error(`Blob GET ${pathname} failed:`, err);
    return null;
  }
}

async function writeBlobJson(pathname, data) {
  await blobPut(pathname, JSON.stringify(data), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
  });
}

const memFallback = { content: null, messages: [] };

async function readLocalStore() {
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

async function writeLocalStore(obj) {
  await fs.writeFile(LOCAL_STORE_PATH, JSON.stringify(obj, null, 2), 'utf8');
}

export async function getContent() {
  if (getRedisConfig()) {
    try {
      const raw = await redisCommand(['GET', CONTENT_KEY]);
      if (raw) return mergeWithDefaults(typeof raw === 'string' ? JSON.parse(raw) : raw);
    } catch (err) {
      console.error('Redis GET content failed:', err);
    }
    return getDefaultContent();
  }

  if (hasBlobStorage()) {
    const data = await readBlobJson(BLOB_CONTENT_PATH);
    return mergeWithDefaults(data || getDefaultContent());
  }

  if (process.env.VERCEL) {
    return mergeWithDefaults(memFallback.content || getDefaultContent());
  }

  const local = await readLocalStore();
  return mergeWithDefaults(local.content || getDefaultContent());
}

export async function saveContent(nextContent) {
  const clean = mergeWithDefaults(nextContent);
  clean.blogs = [...clean.blogs].sort((a, b) => {
    const cmp = String(b.date || '').localeCompare(String(a.date || ''));
    if (cmp !== 0) return cmp;
    return (b.createdAt || 0) - (a.createdAt || 0);
  });

  if (getRedisConfig()) {
    await redisCommand(['SET', CONTENT_KEY, JSON.stringify(clean)]);
    return clean;
  }

  if (hasBlobStorage()) {
    await writeBlobJson(BLOB_CONTENT_PATH, clean);
    return clean;
  }

  if (process.env.VERCEL) {
    memFallback.content = clean;
    return clean;
  }

  const local = await readLocalStore();
  local.content = clean;
  await writeLocalStore(local);
  return clean;
}

export async function getMessages() {
  if (getRedisConfig()) {
    try {
      const raw = await redisCommand(['GET', MESSAGES_KEY]);
      if (raw) return typeof raw === 'string' ? JSON.parse(raw) : raw;
    } catch (err) {
      console.error('Redis GET messages failed:', err);
    }
    return [];
  }

  if (hasBlobStorage()) {
    const data = await readBlobJson(BLOB_MESSAGES_PATH);
    return Array.isArray(data) ? data : [];
  }

  if (process.env.VERCEL) {
    return memFallback.messages || [];
  }

  const local = await readLocalStore();
  return Array.isArray(local.messages) ? local.messages : [];
}

export async function saveMessages(messages) {
  const sorted = [...messages].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  if (getRedisConfig()) {
    await redisCommand(['SET', MESSAGES_KEY, JSON.stringify(sorted)]);
    return sorted;
  }

  if (hasBlobStorage()) {
    await writeBlobJson(BLOB_MESSAGES_PATH, sorted);
    return sorted;
  }

  if (process.env.VERCEL) {
    memFallback.messages = sorted;
    return sorted;
  }

  const local = await readLocalStore();
  local.messages = sorted;
  await writeLocalStore(local);
  return sorted;
}

function mergeWithDefaults(data) {
  const defaults = getDefaultContent();
  if (!data || typeof data !== 'object') return defaults;
  return {
    home: {
      ...defaults.home,
      ...(data.home || {}),
      sections: {
        ...defaults.home.sections,
        ...(data.home?.sections || {}),
      },
    },
    contactLinks: Array.isArray(data.contactLinks) ? data.contactLinks : defaults.contactLinks,
    projects: Array.isArray(data.projects) ? data.projects : defaults.projects,
    blogs: Array.isArray(data.blogs)
      ? [...data.blogs].sort((a, b) => {
          const cmp = String(b.date || '').localeCompare(String(a.date || ''));
          if (cmp !== 0) return cmp;
          return (b.createdAt || 0) - (a.createdAt || 0);
        })
      : defaults.blogs,
  };
}
