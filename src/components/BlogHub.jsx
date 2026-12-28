import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Copy, Search } from 'lucide-react';

function CodeSnippet({ code, onNotify }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code.content);
      setCopied(true);
      onNotify?.(`Copied ${code.filename}`);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify?.('Clipboard unavailable');
    }
  };

  return (
    <div className="code-block">
      <div className="code-block-head">
        <span>
          {code.filename || 'snippet'} · {code.lang || 'text'}
        </span>
        <button
          type="button"
          className="quiet-btn"
          onClick={handleCopy}
          aria-label={`Copy ${code.filename || 'code'}`}
        >
          {copied ? (
            <>
              <Check size={12} aria-hidden="true" /> Copied
            </>
          ) : (
            <>
              <Copy size={12} aria-hidden="true" /> Copy
            </>
          )}
        </button>
      </div>
      <pre>
        <code>{code.content}</code>
      </pre>
    </div>
  );
}

export default function BlogHub({
  posts = [],
  activeSlug,
  onSelectPost,
  onBackToBlog,
  onBackToPortfolio,
  onScrollToSection,
  onNotify,
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');

  const sortedPosts = useMemo(
    () =>
      [...posts]
        .filter((p) => p.published !== false)
        .sort((a, b) => {
          const cmp = String(b.date || '').localeCompare(String(a.date || ''));
          if (cmp !== 0) return cmp;
          return (b.createdAt || 0) - (a.createdAt || 0);
        }),
    [posts]
  );

  const categories = useMemo(() => {
    const set = new Set(sortedPosts.map((p) => p.category).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [sortedPosts]);

  const activePost = useMemo(
    () => (activeSlug ? sortedPosts.find((p) => p.slug === activeSlug) : null),
    [activeSlug, sortedPosts]
  );

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortedPosts.filter((post) => {
      if (category !== 'All' && post.category !== category) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        (post.subtitle || '').toLowerCase().includes(q) ||
        (post.excerpt || '').toLowerCase().includes(q) ||
        (post.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [sortedPosts, query, category]);

  if (activePost) {
    const idx = sortedPosts.findIndex((p) => p.slug === activePost.slug);
    const prevPost = idx > 0 ? sortedPosts[idx - 1] : null;
    const nextPost = idx < sortedPosts.length - 1 ? sortedPosts[idx + 1] : null;

    return (
      <div className="blog-page">
        <div className="container">
          <div style={{ display: 'flex', gap: '1.25rem', marginBlockEnd: '2rem' }}>
            <button type="button" className="text-link text-link-muted" onClick={onBackToBlog}>
              <ArrowLeft size={14} aria-hidden="true" />
              All posts
            </button>
            <button type="button" className="text-link text-link-muted" onClick={onBackToPortfolio}>
              Portfolio
            </button>
          </div>

          <div className="article-layout">
            <article className="article-prose">
              <div className="work-meta">
                {activePost.date} · {activePost.category} · {activePost.readTime}
              </div>

              <h1 id="main-heading" tabIndex={-1}>
                {activePost.title}
              </h1>
              {activePost.subtitle && <p className="article-subtitle">{activePost.subtitle}</p>}

              <div className="article-body">
                {(activePost.sections || []).map((sec) => (
                  <section key={sec.id} id={sec.id} className="article-section">
                    {sec.heading && <h2>{sec.heading}</h2>}
                    {(sec.paragraphs || []).map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                    {sec.code && <CodeSnippet code={sec.code} onNotify={onNotify} />}
                    {sec.quote && <blockquote className="article-quote">“{sec.quote}”</blockquote>}
                  </section>
                ))}
              </div>

              <nav
                aria-label="Adjacent posts"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  flexWrap: 'wrap',
                  paddingTop: '1.75rem',
                  borderTop: '1px solid var(--hairline)',
                }}
              >
                {prevPost ? (
                  <button
                    type="button"
                    className="text-link text-link-muted"
                    onClick={() => onSelectPost(prevPost.slug)}
                  >
                    <ArrowLeft size={14} aria-hidden="true" />
                    {prevPost.title}
                  </button>
                ) : (
                  <span />
                )}

                {nextPost && (
                  <button
                    type="button"
                    className="text-link text-link-muted"
                    onClick={() => onSelectPost(nextPost.slug)}
                  >
                    {nextPost.title}
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                )}
              </nav>
            </article>

            {Array.isArray(activePost.sections) && activePost.sections.some((s) => s.heading) && (
              <aside className="article-toc" aria-label="On this page">
                <h2>Contents</h2>
                <ul>
                  {activePost.sections
                    .filter((s) => s.heading)
                    .map((sec) => (
                      <li key={sec.id}>
                        <a
                          href={`#${sec.id}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onScrollToSection?.(sec.id);
                          }}
                        >
                          {sec.heading}
                        </a>
                      </li>
                    ))}
                </ul>
              </aside>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="blog-page">
      <div className="container">
        <div className="blog-page-head">
          <button type="button" className="text-link text-link-muted" onClick={onBackToPortfolio}>
            <ArrowLeft size={14} aria-hidden="true" />
            Back to portfolio
          </button>

          <h1 id="main-heading" tabIndex={-1}>
            Blog
          </h1>
          <p className="section-note" style={{ maxWidth: '56ch' }}>
            Latest engineering logs first — notes on backend systems, AI, DevOps, and architecture.
          </p>
        </div>

        <div className="blog-controls">
          <search className="blog-search">
            <form onSubmit={(e) => e.preventDefault()} role="search">
              <label htmlFor="blog-search" className="visually-hidden">
                Search blog posts
              </label>
              <Search size={15} className="blog-search-icon" aria-hidden="true" />
              <input
                id="blog-search"
                type="search"
                name="q"
                placeholder="Search posts..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
              />
            </form>
          </search>

          <div className="blog-cats" role="group" aria-label="Filter by topic">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className="quiet-btn"
                aria-pressed={category === cat}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filteredPosts.length === 0 ? (
          <p className="section-note">No posts matching “{query}”.</p>
        ) : (
          <div className="post-list">
            {filteredPosts.map((post) => (
              <button
                key={post.slug}
                type="button"
                className="post-row"
                onClick={() => onSelectPost(post.slug)}
              >
                <span className="post-row-date">{post.date}</span>
                <span>
                  <span className="post-row-title" style={{ display: 'block' }}>
                    {post.title}
                  </span>
                  {post.excerpt && (
                    <span style={{ display: 'block', marginTop: '0.25rem', fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                      {post.excerpt}
                    </span>
                  )}
                </span>
                <span className="post-row-meta">
                  {post.category} · {post.readTime}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
