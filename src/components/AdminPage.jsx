import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  LogOut,
  Mail,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || `post-${Date.now()}`;
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

// Convert structured blog sections into editable Markdown-like text
function sectionsToText(sections = []) {
  return sections
    .map((sec) => {
      const parts = [];
      if (sec.heading) parts.push(`## ${sec.heading}`);
      for (const p of sec.paragraphs || []) parts.push(p);
      if (sec.code?.content) {
        parts.push(`\`\`\`${sec.code.lang || 'text'}\n${sec.code.content}\n\`\`\``);
      }
      if (sec.quote) parts.push(`> ${sec.quote}`);
      return parts.join('\n\n');
    })
    .join('\n\n');
}

// Parse simple Markdown-like text (## headings, ```lang code, > quotes, paragraphs) back into structured sections
function textToSections(raw = '') {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const sections = [];
  let current = { id: 'intro', heading: '', paragraphs: [] };
  let paraBuf = [];
  let inCode = false;
  let codeLang = 'text';
  let codeLines = [];

  const flushPara = () => {
    if (paraBuf.length > 0) {
      current.paragraphs.push(paraBuf.join(' ').trim());
      paraBuf = [];
    }
  };

  const pushCurrent = () => {
    flushPara();
    if (current.heading || current.paragraphs.length || current.code || current.quote) {
      sections.push(current);
    }
  };

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      if (!inCode) {
        flushPara();
        inCode = true;
        codeLang = line.trim().slice(3).trim() || 'text';
        codeLines = [];
      } else {
        inCode = false;
        current.code = {
          lang: codeLang,
          filename: `snippet.${codeLang === 'javascript' ? 'js' : codeLang}`,
          content: codeLines.join('\n'),
        };
      }
      continue;
    }

    if (inCode) {
      codeLines.push(line);
      continue;
    }

    if (line.startsWith('## ')) {
      pushCurrent();
      const heading = line.slice(3).trim();
      current = { id: slugify(heading), heading, paragraphs: [] };
      continue;
    }

    if (line.startsWith('> ')) {
      flushPara();
      current.quote = line.slice(2).trim();
      continue;
    }

    if (line.trim() === '') {
      flushPara();
      continue;
    }

    paraBuf.push(line.trim());
  }

  pushCurrent();
  return sections.length > 0
    ? sections
    : [{ id: 'overview', heading: 'Overview', paragraphs: [raw.trim() || ''] }];
}

function estimateReadTime(text) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
  const mins = Math.max(1, Math.round(words / 200));
  return `${mins} min read`;
}

const EMPTY_BLOG = () => ({
  slug: '',
  title: '',
  subtitle: '',
  date: todayISO(),
  category: 'Backend',
  tagsText: 'Backend, DevOps',
  excerpt: '',
  bodyText: '## Overview\n\nWrite your engineering log here...',
  published: true,
});

const EMPTY_PROJECT = () => ({
  id: '',
  title: '',
  year: String(new Date().getFullYear()),
  language: 'Go',
  liveUrl: '',
  repoUrl: 'https://github.com/Abhishek07-NITT',
  summary: '',
  architecture: '',
  highlightsText: '',
  stackText: 'Go, Docker, Linux',
  showOnHome: true,
});

export default function AdminPage({ content, onContentSaved, onBackToPortfolio, onNotify }) {
  const [authState, setAuthState] = useState({
    loading: true,
    authenticated: false,
    storageMode: 'local-file',
    emailConfigured: false,
    isLocalDev: false,
  });
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [authError, setAuthError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState('blogs'); // 'blogs' | 'work' | 'home' | 'inbox'
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState(content);

  // Blog editor state
  const [editingBlogSlug, setEditingBlogSlug] = useState(null); // null = list, '__new__' = new, slug = edit
  const [blogForm, setBlogForm] = useState(EMPTY_BLOG);

  // Project editor state
  const [editingProjectId, setEditingProjectId] = useState(null);
  const [projectForm, setProjectForm] = useState(EMPTY_PROJECT);

  // Inbox state
  const [messages, setMessages] = useState([]);
  const [loadingInbox, setLoadingInbox] = useState(false);

  useEffect(() => {
    setDraft(content);
  }, [content]);

  const loadInbox = useCallback(async () => {
    setLoadingInbox(true);
    try {
      const res = await fetch('/api/contact');
      if (res.ok) {
        const json = await res.json();
        setMessages(Array.isArray(json.messages) ? json.messages : []);
      }
    } catch {
      // ignore
    } finally {
      setLoadingInbox(false);
    }
  }, []);

  useEffect(() => {
    fetch('/api/auth')
      .then((r) => r.json())
      .then((data) => {
        setAuthState({
          loading: false,
          authenticated: Boolean(data.authenticated),
          storageMode: data.storageMode || 'local-file',
          emailConfigured: Boolean(data.emailConfigured),
          isLocalDev: Boolean(data.isLocalDev),
        });
        if (data.authenticated) loadInbox();
      })
      .catch(() => {
        setAuthState((s) => ({ ...s, loading: false }));
      });
  }, [loadInbox]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setLoggingIn(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAuthError(json.error || 'Login failed.');
        return;
      }
      setPassword('');
      setAuthState((s) => ({
        ...s,
        authenticated: true,
        storageMode: json.storageMode || s.storageMode,
        emailConfigured: Boolean(json.emailConfigured),
      }));
      loadInbox();
      onNotify?.('Signed in to /abhishek');
    } catch {
      setAuthError('Unable to reach auth endpoint.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    });
    setAuthState((s) => ({ ...s, authenticated: false }));
    onNotify?.('Logged out');
  };

  const persistContent = async (nextContent, successMsg = 'Saved changes') => {
    setSaving(true);
    try {
      const res = await fetch('/api/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: nextContent }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Save failed');
      setDraft(json.content);
      onContentSaved?.(json.content);
      onNotify?.(successMsg);
      return true;
    } catch (err) {
      onNotify?.(err.message || 'Could not save changes');
      return false;
    } finally {
      setSaving(false);
    }
  };

  // --- BLOG HANDLERS ---
  const openNewBlog = () => {
    setBlogForm(EMPTY_BLOG());
    setEditingBlogSlug('__new__');
  };

  const openEditBlog = (post) => {
    setBlogForm({
      slug: post.slug,
      title: post.title || '',
      subtitle: post.subtitle || '',
      date: post.date || todayISO(),
      category: post.category || 'Backend',
      tagsText: (post.tags || []).join(', '),
      excerpt: post.excerpt || '',
      bodyText: sectionsToText(post.sections),
      published: post.published !== false,
    });
    setEditingBlogSlug(post.slug);
  };

  const saveBlogForm = async (e) => {
    e.preventDefault();
    if (!blogForm.title.trim()) return;
    const slug =
      editingBlogSlug === '__new__'
        ? slugify(blogForm.slug || blogForm.title)
        : editingBlogSlug;

    const newPost = {
      slug,
      title: blogForm.title.trim(),
      subtitle: blogForm.subtitle.trim(),
      date: blogForm.date || todayISO(),
      readTime: estimateReadTime(blogForm.bodyText),
      category: blogForm.category.trim() || 'Backend',
      tags: blogForm.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      excerpt: blogForm.excerpt.trim() || blogForm.subtitle.trim(),
      sections: textToSections(blogForm.bodyText),
      published: blogForm.published,
      createdAt:
        editingBlogSlug === '__new__'
          ? Date.now()
          : draft.blogs.find((b) => b.slug === slug)?.createdAt || Date.now(),
    };

    const nextBlogs =
      editingBlogSlug === '__new__'
        ? [newPost, ...draft.blogs.filter((b) => b.slug !== slug)]
        : draft.blogs.map((b) => (b.slug === slug ? newPost : b));

    const ok = await persistContent({ ...draft, blogs: nextBlogs }, 'Blog post saved');
    if (ok) setEditingBlogSlug(null);
  };

  const deleteBlog = async (slug) => {
    const nextBlogs = draft.blogs.filter((b) => b.slug !== slug);
    await persistContent({ ...draft, blogs: nextBlogs }, 'Blog deleted');
  };

  // --- PROJECT HANDLERS ---
  const openNewProject = () => {
    setProjectForm(EMPTY_PROJECT());
    setEditingProjectId('__new__');
  };

  const openEditProject = (proj) => {
    setProjectForm({
      id: proj.id,
      title: proj.title || '',
      year: proj.year || String(new Date().getFullYear()),
      language: proj.language || 'Go',
      liveUrl: proj.liveUrl || '',
      repoUrl: proj.repoUrl || '',
      summary: proj.summary || '',
      architecture: proj.architecture || '',
      highlightsText: (proj.highlights || []).join('\n'),
      stackText: (proj.stack || []).join(', '),
      showOnHome: proj.showOnHome !== false,
    });
    setEditingProjectId(proj.id);
  };

  const saveProjectForm = async (e) => {
    e.preventDefault();
    if (!projectForm.title.trim()) return;
    const id =
      editingProjectId === '__new__'
        ? slugify(projectForm.title) + '-' + String(Date.now()).slice(-4)
        : editingProjectId;

    const item = {
      id,
      title: projectForm.title.trim(),
      year: projectForm.year.trim() || String(new Date().getFullYear()),
      language: projectForm.language.trim() || 'Go',
      liveUrl: projectForm.liveUrl.trim() || null,
      repoUrl: projectForm.repoUrl.trim() || null,
      summary: projectForm.summary.trim(),
      architecture: projectForm.architecture.trim(),
      highlights: projectForm.highlightsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      stack: projectForm.stackText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      showOnHome: projectForm.showOnHome,
    };

    const nextProjects =
      editingProjectId === '__new__'
        ? [item, ...draft.projects]
        : draft.projects.map((p) => (p.id === id ? item : p));

    const ok = await persistContent({ ...draft, projects: nextProjects }, 'Project saved');
    if (ok) setEditingProjectId(null);
  };

  const toggleProjectOnHome = async (id) => {
    const nextProjects = draft.projects.map((p) =>
      p.id === id ? { ...p, showOnHome: p.showOnHome === false } : p
    );
    await persistContent({ ...draft, projects: nextProjects }, 'Updated initial page projects');
  };

  const moveProject = async (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= draft.projects.length) return;
    const next = [...draft.projects];
    [next[idx], next[target]] = [next[target], next[idx]];
    await persistContent({ ...draft, projects: next }, 'Reordered projects');
  };

  const deleteProject = async (id) => {
    const nextProjects = draft.projects.filter((p) => p.id !== id);
    await persistContent({ ...draft, projects: nextProjects }, 'Project removed');
  };

  // --- HOME SETTINGS HANDLERS ---
  const saveHomeSettings = async (e) => {
    e.preventDefault();
    await persistContent(draft, 'Initial page settings saved');
  };

  const addContactLink = () => {
    setDraft((prev) => ({
      ...prev,
      contactLinks: [
        ...prev.contactLinks,
        { id: `link-${Date.now()}`, label: 'New Link', handle: '', url: 'https://' },
      ],
    }));
  };

  const updateContactLink = (idx, field, val) => {
    setDraft((prev) => ({
      ...prev,
      contactLinks: prev.contactLinks.map((l, i) => (i === idx ? { ...l, [field]: val } : l)),
    }));
  };

  const removeContactLink = (idx) => {
    setDraft((prev) => ({
      ...prev,
      contactLinks: prev.contactLinks.filter((_, i) => i !== idx),
    }));
  };

  // --- INBOX HANDLERS ---
  const toggleMessageRead = async (msg) => {
    const res = await fetch('/api/contact', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: msg.id, read: !msg.read }),
    });
    if (res.ok) {
      const json = await res.json();
      setMessages(json.messages || []);
    }
  };

  const deleteMessage = async (id) => {
    const res = await fetch('/api/contact', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      const json = await res.json();
      setMessages(json.messages || []);
      onNotify?.('Message deleted');
    }
  };

  const unreadCount = messages.filter((m) => !m.read).length;

  if (authState.loading) {
    return (
      <div className="admin-page container">
        <p className="work-meta">Checking session...</p>
      </div>
    );
  }

  if (!authState.authenticated) {
    return (
      <div className="admin-page container">
        <div className="admin-login-box">
          <button type="button" className="text-link text-link-muted" onClick={onBackToPortfolio}>
            <ArrowLeft size={14} aria-hidden="true" />
            Back to portfolio
          </button>

          <h1 id="main-heading" tabIndex={-1} style={{ margin: '1.25rem 0 0.4rem', fontSize: '1.75rem', letterSpacing: '-0.03em' }}>
            Admin Login
          </h1>
          <p className="section-note" style={{ marginBlockEnd: '1.5rem' }}>
            Sign in to manage blogs, featured work, initial page layout, and contact messages.
          </p>

          <form onSubmit={handleLogin}>
            <div className="form-field">
              <label htmlFor="admin-password">Admin Password</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  id="admin-password"
                  name="password"
                  type={showPwd ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ flex: 1 }}
                />
                <button
                  type="button"
                  className="quiet-btn"
                  aria-pressed={showPwd}
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPwd((v) => !v)}
                >
                  {showPwd ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                </button>
              </div>
            </div>

            {authError && (
              <p className="field-error" role="alert" style={{ marginBottom: '1rem' }}>
                {authError}
              </p>
            )}

            <button type="submit" className="btn-solid" disabled={loggingIn} style={{ width: '100%' }}>
              {loggingIn ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          {authState.isLocalDev && (
            <p className="work-meta" style={{ marginTop: '1.25rem', lineHeight: 1.6 }}>
              Local dev password: <code style={{ color: 'var(--ink)' }}>abhishek2026</code> (override via{' '}
              <code>ADMIN_PASSWORD</code> in Vercel Environment Variables).
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page container">
      <div className="admin-topbar">
        <div>
          <button type="button" className="text-link text-link-muted" onClick={onBackToPortfolio}>
            <ArrowLeft size={14} aria-hidden="true" />
            View live portfolio
          </button>
          <h1 id="main-heading" tabIndex={-1} style={{ margin: '0.6rem 0 0.25rem', fontSize: '1.85rem', letterSpacing: '-0.03em' }}>
            /abhishek — Control Panel
          </h1>
          <p className="work-meta" style={{ margin: 0 }}>
            Storage:{' '}
            {authState.storageMode === 'vercel-blob'
              ? 'Vercel Private Blob (Free Tier)'
              : authState.storageMode === 'redis'
                ? 'Upstash Redis (Free Tier)'
                : authState.storageMode === 'local-file'
                  ? 'Local .local-store.json'
                  : 'Ephemeral memory'}{' '}
            · Email forwarding:{' '}
            {authState.emailConfigured
              ? 'Active'
              : 'Inbox-only (add WEB3FORMS_ACCESS_KEY or RESEND_API_KEY in Vercel)'}
          </p>
        </div>

        <button type="button" className="quiet-btn" onClick={handleLogout}>
          <LogOut size={13} aria-hidden="true" />
          Log out
        </button>
      </div>

      <div className="admin-tabs" role="tablist" aria-label="Admin sections">
        {[
          { id: 'blogs', label: `Blogs (${draft.blogs.length})` },
          { id: 'work', label: `Featured Work (${draft.projects.length})` },
          { id: 'home', label: 'Initial Page' },
          { id: 'inbox', label: `Inbox${unreadCount ? ` (${unreadCount} new)` : ` (${messages.length})`}` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className="quiet-btn"
            aria-pressed={tab === t.id}
            onClick={() => {
              setTab(t.id);
              if (t.id === 'inbox') loadInbox();
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: BLOGS */}
      {tab === 'blogs' && (
        <div className="admin-panel">
          {editingBlogSlug ? (
            <form onSubmit={saveBlogForm} className="admin-form">
              <div className="section-header" style={{ marginBlockEnd: '1.25rem' }}>
                <h2 className="section-title">
                  {editingBlogSlug === '__new__' ? 'New Blog Post' : 'Edit Blog Post'}
                </h2>
                <button type="button" className="quiet-btn" onClick={() => setEditingBlogSlug(null)}>
                  Cancel
                </button>
              </div>

              <div className="admin-grid-2">
                <div className="form-field">
                  <label htmlFor="blog-title">Title *</label>
                  <input
                    id="blog-title"
                    required
                    value={blogForm.title}
                    onChange={(e) => setBlogForm((f) => ({ ...f, title: e.target.value }))}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="blog-date">Date (latest appears first)</label>
                  <input
                    id="blog-date"
                    type="date"
                    value={blogForm.date}
                    onChange={(e) => setBlogForm((f) => ({ ...f, date: e.target.value }))}
                  />
                </div>
              </div>

              <div className="admin-grid-2">
                <div className="form-field">
                  <label htmlFor="blog-category">Category</label>
                  <input
                    id="blog-category"
                    value={blogForm.category}
                    onChange={(e) => setBlogForm((f) => ({ ...f, category: e.target.value }))}
                    placeholder="Backend, AI, DevOps, Systems..."
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="blog-tags">Tags (comma separated)</label>
                  <input
                    id="blog-tags"
                    value={blogForm.tagsText}
                    onChange={(e) => setBlogForm((f) => ({ ...f, tagsText: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="blog-subtitle">Subtitle / Excerpt</label>
                <input
                  id="blog-subtitle"
                  value={blogForm.subtitle}
                  onChange={(e) =>
                    setBlogForm((f) => ({ ...f, subtitle: e.target.value, excerpt: e.target.value }))
                  }
                />
              </div>

              <div className="form-field">
                <label htmlFor="blog-body">
                  Content (use <code>## Heading</code>, <code>```lang</code> code blocks, <code>&gt; quote</code>)
                </label>
                <textarea
                  id="blog-body"
                  rows={12}
                  style={{ fontFamily: 'var(--font-mono)', fontSize: '0.86rem', minHeight: '260px' }}
                  value={blogForm.bodyText}
                  onChange={(e) => setBlogForm((f) => ({ ...f, bodyText: e.target.value }))}
                />
              </div>

              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={blogForm.published}
                  onChange={(e) => setBlogForm((f) => ({ ...f, published: e.target.checked }))}
                />
                <span>Published (visible on Blog &amp; Home latest list)</span>
              </label>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.25rem' }}>
                <button type="submit" className="btn-solid" disabled={saving}>
                  <Save size={14} aria-hidden="true" />
                  {saving ? 'Saving...' : 'Save blog post'}
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="section-header" style={{ marginBlockEnd: '1.25rem' }}>
                <h2 className="section-title">All Blogs (Latest First)</h2>
                <button type="button" className="btn-solid" style={{ minHeight: 38, padding: '0.4rem 0.9rem' }} onClick={openNewBlog}>
                  <Plus size={15} aria-hidden="true" />
                  New blog post
                </button>
              </div>

              <div className="admin-list">
                {draft.blogs.map((post) => (
                  <div key={post.slug} className="admin-row">
                    <div>
                      <div className="work-title">{post.title}</div>
                      <div className="work-meta">
                        {post.date} · {post.category} · {post.readTime}
                        {post.published === false ? ' · Draft' : ''}
                      </div>
                    </div>
                    <div className="admin-row-actions">
                      <button type="button" className="quiet-btn" onClick={() => openEditBlog(post)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="quiet-btn"
                        aria-label={`Delete ${post.title}`}
                        onClick={() => deleteBlog(post.slug)}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: FEATURED WORK */}
      {tab === 'work' && (
        <div className="admin-panel">
          {editingProjectId ? (
            <form onSubmit={saveProjectForm} className="admin-form">
              <div className="section-header" style={{ marginBlockEnd: '1.25rem' }}>
                <h2 className="section-title">
                  {editingProjectId === '__new__' ? 'Add Featured Work' : 'Edit Work Item'}
                </h2>
                <button type="button" className="quiet-btn" onClick={() => setEditingProjectId(null)}>
                  Cancel
                </button>
              </div>

              <div className="admin-grid-3">
                <div className="form-field">
                  <label htmlFor="proj-title">Project Title *</label>
                  <input
                    id="proj-title"
                    required
                    value={projectForm.title}
                    onChange={(e) => setProjectForm((f) => ({ ...f, title: e.target.value }))}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="proj-lang">Primary Stack / Language</label>
                  <input
                    id="proj-lang"
                    value={projectForm.language}
                    onChange={(e) => setProjectForm((f) => ({ ...f, language: e.target.value }))}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="proj-year">Year</label>
                  <input
                    id="proj-year"
                    value={projectForm.year}
                    onChange={(e) => setProjectForm((f) => ({ ...f, year: e.target.value }))}
                  />
                </div>
              </div>

              <div className="admin-grid-2">
                <div className="form-field">
                  <label htmlFor="proj-live">Live URL (optional)</label>
                  <input
                    id="proj-live"
                    type="url"
                    value={projectForm.liveUrl}
                    onChange={(e) => setProjectForm((f) => ({ ...f, liveUrl: e.target.value }))}
                    placeholder="https://..."
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="proj-repo">GitHub Repo URL</label>
                  <input
                    id="proj-repo"
                    type="url"
                    value={projectForm.repoUrl}
                    onChange={(e) => setProjectForm((f) => ({ ...f, repoUrl: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="proj-summary">One-line Summary *</label>
                <input
                  id="proj-summary"
                  required
                  value={projectForm.summary}
                  onChange={(e) => setProjectForm((f) => ({ ...f, summary: e.target.value }))}
                />
              </div>

              <div className="form-field">
                <label htmlFor="proj-arch">Architecture Notes (shown in Notes modal)</label>
                <textarea
                  id="proj-arch"
                  rows={3}
                  value={projectForm.architecture}
                  onChange={(e) => setProjectForm((f) => ({ ...f, architecture: e.target.value }))}
                />
              </div>

              <div className="admin-grid-2">
                <div className="form-field">
                  <label htmlFor="proj-highlights">Highlights (one per line)</label>
                  <textarea
                    id="proj-highlights"
                    rows={3}
                    value={projectForm.highlightsText}
                    onChange={(e) => setProjectForm((f) => ({ ...f, highlightsText: e.target.value }))}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="proj-stack">Stack Tags (comma separated)</label>
                  <input
                    id="proj-stack"
                    value={projectForm.stackText}
                    onChange={(e) => setProjectForm((f) => ({ ...f, stackText: e.target.value }))}
                  />
                  <label className="admin-check" style={{ marginTop: '0.85rem' }}>
                    <input
                      type="checkbox"
                      checked={projectForm.showOnHome}
                      onChange={(e) => setProjectForm((f) => ({ ...f, showOnHome: e.target.checked }))}
                    />
                    <span>Appear on initial page (Featured)</span>
                  </label>
                </div>
              </div>

              <button type="submit" className="btn-solid" disabled={saving}>
                <Save size={14} aria-hidden="true" />
                {saving ? 'Saving...' : 'Save project'}
              </button>
            </form>
          ) : (
            <>
              <div className="section-header" style={{ marginBlockEnd: '1.25rem' }}>
                <div>
                  <h2 className="section-title">Featured Work ({draft.projects.filter((p) => p.showOnHome !== false).length} shown on initial page)</h2>
                </div>
                <button type="button" className="btn-solid" style={{ minHeight: 38, padding: '0.4rem 0.9rem' }} onClick={openNewProject}>
                  <Plus size={15} aria-hidden="true" />
                  Add work
                </button>
              </div>

              <div className="admin-list">
                {draft.projects.map((proj, idx) => (
                  <div key={proj.id} className="admin-row">
                    <div>
                      <div className="work-title">{proj.title}</div>
                      <div className="work-meta">
                        {proj.language} · {proj.year} · {proj.showOnHome !== false ? 'Shown on Home' : 'Hidden from Home'}
                      </div>
                    </div>
                    <div className="admin-row-actions">
                      <button
                        type="button"
                        className="quiet-btn"
                        aria-pressed={proj.showOnHome !== false}
                        onClick={() => toggleProjectOnHome(proj.id)}
                      >
                        {proj.showOnHome !== false ? 'On Home' : 'Hidden'}
                      </button>
                      <button
                        type="button"
                        className="quiet-btn"
                        aria-label={`Move ${proj.title} up`}
                        disabled={idx === 0}
                        onClick={() => moveProject(idx, -1)}
                      >
                        <ArrowUp size={13} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="quiet-btn"
                        aria-label={`Move ${proj.title} down`}
                        disabled={idx === draft.projects.length - 1}
                        onClick={() => moveProject(idx, 1)}
                      >
                        <ArrowDown size={13} aria-hidden="true" />
                      </button>
                      <button type="button" className="quiet-btn" onClick={() => openEditProject(proj)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="quiet-btn"
                        aria-label={`Delete ${proj.title}`}
                        onClick={() => deleteProject(proj.id)}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 3: INITIAL PAGE SETTINGS */}
      {tab === 'home' && (
        <form className="admin-panel admin-form" onSubmit={saveHomeSettings}>
          <h2 className="section-title" style={{ marginBottom: '1.25rem' }}>
            Edit Initial Page Content &amp; Sections
          </h2>

          <div className="admin-grid-3">
            <div className="form-field">
              <label htmlFor="home-name">Hero Wordmark</label>
              <input
                id="home-name"
                value={draft.home.heroName}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, home: { ...d.home, heroName: e.target.value } }))
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="home-role">Hero Subtitle</label>
              <input
                id="home-role"
                value={draft.home.heroRole}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, home: { ...d.home, heroRole: e.target.value } }))
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="home-brand">Top-Left Corner Label</label>
              <input
                id="home-brand"
                value={draft.home.navBrand}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, home: { ...d.home, navBrand: e.target.value } }))
                }
              />
            </div>
          </div>

          <div className="admin-grid-2">
            <div className="form-field">
              <label htmlFor="home-gh">GitHub Username</label>
              <input
                id="home-gh"
                value={draft.home.githubHandle}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, home: { ...d.home, githubHandle: e.target.value } }))
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="home-blog-count">Latest Blogs Shown on Initial Page</label>
              <input
                id="home-blog-count"
                type="number"
                min={1}
                max={12}
                value={draft.home.homeBlogCount}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    home: { ...d.home, homeBlogCount: Math.max(1, Number(e.target.value) || 4) },
                  }))
                }
              />
            </div>
          </div>

          <fieldset className="admin-fieldset">
            <legend>Sections Visible on Initial Page</legend>
            <div className="admin-checks-row">
              {[
                { key: 'work', label: 'Featured Work' },
                { key: 'github', label: 'GitHub Contributions' },
                { key: 'writing', label: 'Latest Blogs' },
                { key: 'contact', label: 'Contact Section' },
              ].map((sec) => (
                <label key={sec.key} className="admin-check">
                  <input
                    type="checkbox"
                    checked={draft.home.sections[sec.key] !== false}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        home: {
                          ...d.home,
                          sections: { ...d.home.sections, [sec.key]: e.target.checked },
                        },
                      }))
                    }
                  />
                  <span>{sec.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="admin-grid-2" style={{ marginTop: '1.25rem' }}>
            <div className="form-field">
              <label htmlFor="contact-heading-in">Contact Heading</label>
              <input
                id="contact-heading-in"
                value={draft.home.contactHeading}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, home: { ...d.home, contactHeading: e.target.value } }))
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="contact-note-in">Contact Subtitle</label>
              <input
                id="contact-note-in"
                value={draft.home.contactNote}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, home: { ...d.home, contactNote: e.target.value } }))
                }
              />
            </div>
          </div>

          <div style={{ marginBlock: '1.25rem' }}>
            <div className="section-header" style={{ marginBlockEnd: '0.75rem' }}>
              <h3 className="section-title">Contact Links</h3>
              <button type="button" className="quiet-btn" onClick={addContactLink}>
                <Plus size={12} aria-hidden="true" /> Add link
              </button>
            </div>
            <div style={{ display: 'grid', gap: '0.65rem' }}>
              {draft.contactLinks.map((lnk, i) => (
                <div key={lnk.id} className="admin-link-row">
                  <input
                    aria-label="Link label"
                    value={lnk.label}
                    onChange={(e) => updateContactLink(i, 'label', e.target.value)}
                    placeholder="Label"
                  />
                  <input
                    aria-label="Link handle text"
                    value={lnk.handle}
                    onChange={(e) => updateContactLink(i, 'handle', e.target.value)}
                    placeholder="Display text"
                  />
                  <input
                    aria-label="Link URL"
                    value={lnk.url}
                    onChange={(e) => updateContactLink(i, 'url', e.target.value)}
                    placeholder="https://..."
                  />
                  <button
                    type="button"
                    className="quiet-btn"
                    aria-label={`Remove ${lnk.label}`}
                    onClick={() => removeContactLink(i)}
                  >
                    <Trash2 size={13} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <button type="submit" className="btn-solid" disabled={saving}>
            <Save size={14} aria-hidden="true" />
            {saving ? 'Saving...' : 'Save initial page settings'}
          </button>
        </form>
      )}

      {/* TAB 4: CONTACT MESSAGES INBOX */}
      {tab === 'inbox' && (
        <div className="admin-panel">
          <div className="section-header" style={{ marginBlockEnd: '1.25rem' }}>
            <h2 className="section-title">Received Messages ({messages.length})</h2>
            <button type="button" className="quiet-btn" onClick={loadInbox}>
              {loadingInbox ? 'Loading...' : 'Reload inbox'}
            </button>
          </div>

          {messages.length === 0 ? (
            <p className="section-note">
              No messages yet. Any message submitted via the Contact form will appear here immediately (and also forward to your email when RESEND_API_KEY or WEB3FORMS_ACCESS_KEY is set in Vercel).
            </p>
          ) : (
            <div className="admin-list">
              {messages.map((msg) => (
                <article
                  key={msg.id}
                  className="admin-msg-card"
                  style={{ opacity: msg.read ? 0.68 : 1 }}
                >
                  <div className="admin-row" style={{ border: 'none', padding: 0 }}>
                    <div>
                      <strong>{msg.name}</strong>{' '}
                      <span className="work-meta">&lt;{msg.email}&gt;</span>
                      <div className="work-meta">
                        {new Date(msg.createdAt).toLocaleString()} {msg.read ? '· Read' : '· Unread'}
                      </div>
                    </div>
                    <div className="admin-row-actions">
                      <a
                        href={`mailto:${msg.email}?subject=${encodeURIComponent('Re: Portfolio message')}`}
                        className="quiet-btn"
                        style={{ textDecoration: 'none' }}
                      >
                        <Mail size={12} aria-hidden="true" /> Reply
                      </a>
                      <button type="button" className="quiet-btn" onClick={() => toggleMessageRead(msg)}>
                        <Check size={12} aria-hidden="true" /> {msg.read ? 'Mark unread' : 'Mark read'}
                      </button>
                      <button
                        type="button"
                        className="quiet-btn"
                        aria-label={`Delete message from ${msg.name}`}
                        onClick={() => deleteMessage(msg.id)}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <p style={{ margin: '0.75rem 0 0', color: 'var(--ink)', lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>
                    {msg.message}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
