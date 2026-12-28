import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { PROFILE } from '../data/profile';
import AsciiPortrait from './AsciiPortrait';

export default function Hero({ onOpenBlog, onNotify }) {
  return (
    <section className="hero" id="top">
      <div className="container hero-grid">
        <div>
          <p className="hero-kicker">
            {PROFILE.institution} · {PROFILE.location}
          </p>

          <h1 id="main-heading" tabIndex={-1} className="hero-name">
            {PROFILE.name}
          </h1>

          <p className="hero-lead">{PROFILE.bio}</p>

          <div className="hero-links">
            <a
              href={PROFILE.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-link"
            >
              GitHub
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>

            <a
              href={PROFILE.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-link"
            >
              LinkedIn
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>

            <a href={`mailto:${PROFILE.email}`} className="text-link text-link-muted">
              Email
            </a>

            <button type="button" className="text-link text-link-muted" onClick={onOpenBlog}>
              Blog
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>

        <AsciiPortrait onNotify={onNotify} />
      </div>
    </section>
  );
}
