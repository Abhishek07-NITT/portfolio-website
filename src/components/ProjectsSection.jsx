import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';

export default function ProjectsSection({ projects = [] }) {
  const [selected, setSelected] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const dialogRef = useRef(null);

  const featured = projects.filter((p) => p.showOnHome !== false);
  const hasHidden = featured.length < projects.length;
  const visibleProjects = showAll ? projects : featured;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selected) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [selected]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      setSelected(null);
    };
    dialog.addEventListener('close', handleClose);

    if ('closedBy' in HTMLDialogElement.prototype) {
      return () => dialog.removeEventListener('close', handleClose);
    }

    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let downOutside = false;
    const onDown = (e) => {
      downOutside = isOutside(e);
    };
    const onUp = (e) => {
      if (downOutside && isOutside(e)) dialog.close();
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  return (
    <section className="section reveal-block" id="work">
      <div className="container">
        <div className="section-header">
          <h2 className="section-title">Featured Work</h2>
          {hasHidden ? (
            <button
              type="button"
              className="quiet-btn"
              onClick={() => setShowAll((s) => !s)}
            >
              {showAll ? `Show featured (${featured.length})` : `View all (${projects.length})`}
            </button>
          ) : (
            <p className="section-note">Backend, AI, DevOps, and web builds</p>
          )}
        </div>

        <div className="work-list">
          {visibleProjects.map((project) => (
            <article key={project.id} className="work-item">
              <div className="work-title-col">
                <h3 className="work-title">{project.title}</h3>
                <span className="work-meta">
                  {project.language} · {project.year}
                </span>
              </div>

              <p className="work-desc">{project.summary}</p>

              <div className="work-actions">
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-link"
                    style={{ fontSize: '0.84rem' }}
                  >
                    Live
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                )}

                {project.repoUrl && (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-link text-link-muted"
                    style={{ fontSize: '0.84rem' }}
                  >
                    Code
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                )}

                <button
                  type="button"
                  className="quiet-btn"
                  onClick={() => setSelected(project)}
                >
                  Notes
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>

      <dialog
        ref={dialogRef}
        className="app-dialog"
        aria-labelledby="project-dialog-title"
        closedby="any"
      >
        {selected && (
          <>
            <div className="dialog-head">
              <div>
                <h1 id="project-dialog-title">{selected.title}</h1>
                <span className="work-meta">
                  {selected.language} · {selected.year}
                </span>
              </div>
              <form method="dialog">
                <button
                  type="submit"
                  className="quiet-btn"
                  aria-label="Close project notes"
                  autoFocus
                >
                  <X size={15} aria-hidden="true" />
                </button>
              </form>
            </div>

            <div className="dialog-body">
              <p style={{ margin: 0, color: 'var(--ink)', lineHeight: 1.68 }}>{selected.summary}</p>
              {selected.architecture && (
                <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: '0.94rem', lineHeight: 1.68 }}>
                  {selected.architecture}
                </p>
              )}

              {Array.isArray(selected.highlights) && selected.highlights.length > 0 && (
                <ul style={{ margin: 0, paddingInlineStart: '1.15rem', color: 'var(--ink-secondary)', fontSize: '0.92rem', display: 'grid', gap: '0.35rem' }}>
                  {selected.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              )}

              {Array.isArray(selected.stack) && selected.stack.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  {selected.stack.map((tech) => (
                    <span key={tech} className="work-meta" style={{ padding: '0.2rem 0.5rem', border: '1px solid var(--hairline)', borderRadius: 4 }}>
                      {tech}
                    </span>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', gap: '1rem', paddingTop: '0.4rem' }}>
                {selected.liveUrl && (
                  <a
                    href={selected.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-link"
                  >
                    Open Live
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                )}
                {selected.repoUrl && (
                  <a
                    href={selected.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-link text-link-muted"
                  >
                    View on GitHub
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}
