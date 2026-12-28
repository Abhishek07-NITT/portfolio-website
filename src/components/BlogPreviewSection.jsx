import { ArrowRight } from 'lucide-react';

export default function BlogPreviewSection({ posts = [], maxCount = 4, onOpenBlog, onOpenPost }) {
  const latest = [...posts]
    .filter((p) => p.published !== false)
    .sort((a, b) => {
      const cmp = String(b.date || '').localeCompare(String(a.date || ''));
      if (cmp !== 0) return cmp;
      return (b.createdAt || 0) - (a.createdAt || 0);
    })
    .slice(0, maxCount);

  return (
    <section className="section reveal-block" id="writing">
      <div className="container">
        <div className="section-header">
          <h2 className="section-title">Latest Blogs</h2>
          <button type="button" className="text-link" style={{ fontSize: '0.86rem' }} onClick={onOpenBlog}>
            All posts
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>

        <div className="post-list">
          {latest.map((post) => (
            <button
              key={post.slug}
              type="button"
              className="post-row"
              onClick={() => onOpenPost(post.slug)}
            >
              <span className="post-row-date">{post.date}</span>
              <span className="post-row-title">{post.title}</span>
              <span className="post-row-meta">{post.readTime}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
