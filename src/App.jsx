import { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import Navbar from './components/Navbar';
import LandingHero from './components/LandingHero';
import ProjectsSection from './components/ProjectsSection';
import GitHubSection from './components/GitHubSection';
import BlogPreviewSection from './components/BlogPreviewSection';
import BlogHub from './components/BlogHub';
import ContactSection from './components/ContactSection';
import AdminPage from './components/AdminPage';
import { GITHUB_SNAPSHOT } from './data/githubSnapshot';
import { PROFILE } from './data/profile';
import { BLOG_POSTS } from './data/blogPosts';

function getInitialFallbackContent() {
  return {
    home: {
      heroName: 'ABHISHEK',
      heroRole: 'Backend, AI & DevOps',
      navBrand: 'PORTFOLIO',
      githubHandle: PROFILE.handle,
      contactHeading: 'Get in touch.',
      contactNote: 'Reach out for internships, backend/AI collaborations, or DevOps projects.',
      homeBlogCount: 4,
      sections: { work: true, github: true, writing: true, contact: true },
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
    projects: PROFILE.projects.map((p, idx) => ({ ...p, showOnHome: true, order: idx })),
    blogs: [...BLOG_POSTS]
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
      .map((post) => ({ ...post, published: true })),
  };
}

function parseRoute() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const hash = window.location.hash.replace(/^#/, '');

  if (path === '/abhishek' || hash === '/abhishek') {
    return { view: 'admin', slug: null };
  }
  if (path === '/blog' || hash === '/blog' || hash === 'blog') {
    return { view: 'blog', slug: null };
  }
  if (path.startsWith('/blog/')) {
    return { view: 'blog', slug: decodeURIComponent(path.slice('/blog/'.length)) };
  }
  if (hash.startsWith('/blog/')) {
    return { view: 'blog', slug: decodeURIComponent(hash.slice('/blog/'.length)) };
  }
  return { view: 'portfolio', slug: null };
}

export default function App() {
  const currentYear = Math.max(2026, new Date().getFullYear());
  const availableYears = Array.from(
    { length: currentYear - 2026 + 1 },
    (_, i) => currentYear - i
  );

  const [route, setRoute] = useState(parseRoute);
  const [activeSection, setActiveSection] = useState('top');
  const [introDone, setIntroDone] = useState(() => parseRoute().view !== 'portfolio');
  const [toast, setToast] = useState('');
  const [content, setContent] = useState(getInitialFallbackContent);

  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [ghCache, setGhCache] = useState(() => ({ 2026: GITHUB_SNAPSHOT }));
  const [ghLoading, setGhLoading] = useState(false);

  const lenisRef = useRef(null);
  const progressRef = useRef(null);
  const toastTimerRef = useRef(null);

  const notify = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 2400);
  }, []);

  // Hydrate live CMS content from Vercel serverless API (/api/content)
  useEffect(() => {
    fetch('/api/content')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.content) setContent(json.content);
      })
      .catch(() => {
        // Keep instant static fallback if API unavailable
      });
  }, []);

  // Live sync GitHub contributions for configured handle & selected year
  const githubHandle = content.home?.githubHandle || PROFILE.handle;
  useEffect(() => {
    let cancelled = false;
    setGhLoading(true);
    fetch(`https://github-contributions-api.jogruber.de/v4/${githubHandle}?y=${selectedYear}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!cancelled && json?.contributions?.length) {
          setGhCache((prev) => ({ ...prev, [selectedYear]: json }));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setGhLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [githubHandle, selectedYear]);

  useEffect(() => {
    if (route.view === 'admin') {
      document.title = 'Admin — S Abhishek';
    } else if (route.view === 'blog') {
      if (route.slug) {
        const post = content.blogs.find((p) => p.slug === route.slug);
        document.title = post ? `${post.title} — S Abhishek` : 'Blog — S Abhishek';
      } else {
        document.title = 'Blog — S Abhishek';
      }
    } else {
      document.title = 'S Abhishek — Portfolio';
    }
  }, [route, content.blogs]);

  useEffect(() => {
    const sync = () => setRoute(parseRoute());
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  // Lenis inertial smooth scrolling
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: no-preference)');
    let rafId = 0;

    const startLenis = () => {
      if (!mq.matches || lenisRef.current) return;
      const lenis = new Lenis({
        duration: 1.05,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.3,
      });
      lenisRef.current = lenis;
      const raf = (time) => {
        lenis.raf(time);
        rafId = requestAnimationFrame(raf);
      };
      rafId = requestAnimationFrame(raf);
    };

    const stopLenis = () => {
      cancelAnimationFrame(rafId);
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
    };

    startLenis();
    const onPrefChange = () => (mq.matches ? startLenis() : stopLenis());
    mq.addEventListener('change', onPrefChange);
    return () => {
      mq.removeEventListener('change', onPrefChange);
      stopLenis();
    };
  }, []);

  // Scroll progress bar fallback
  useEffect(() => {
    if (typeof CSS !== 'undefined' && CSS.supports('animation-timeline: scroll()')) return;
    const bar = progressRef.current;
    if (!bar) return;
    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      bar.style.transform = `scaleX(${ratio})`;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [route]);

  // Fallback reveal observer
  useEffect(() => {
    const supportsViewTimeline =
      typeof CSS !== 'undefined' &&
      CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
    const noReducedMotion = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
    if (supportsViewTimeline || !noReducedMotion) return;

    document.documentElement.classList.add('js-reveal-pending');
    const nodes = document.querySelectorAll('.reveal-block');
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08 }
    );
    nodes.forEach((n) => io.observe(n));
    return () => {
      io.disconnect();
      document.documentElement.classList.remove('js-reveal-pending');
    };
  }, [route.view]);

  useEffect(() => {
    if (route.view !== 'portfolio') return;
    const ids = ['top', 'work', 'github', 'contact'];
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean);
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target?.id) setActiveSection(visible.target.id);
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.05, 0.25, 0.6] }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [route.view]);

  const navigateRoute = useCallback((nextRoute, nextUrl) => {
    setRoute(nextRoute);
    if (window.location.pathname + window.location.hash !== nextUrl) {
      window.history.pushState(null, '', nextUrl);
    }
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, []);

  const scrollToTopImmediate = useCallback(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, []);

  const scrollToElement = useCallback((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -68 });
    } else {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleNavigateSection = useCallback(
    (id) => {
      if (route.view !== 'portfolio') {
        navigateRoute({ view: 'portfolio', slug: null }, id === 'top' ? '/' : `/#${id}`);
        if (id !== 'top') setTimeout(() => scrollToElement(id), 80);
      } else {
        scrollToElement(id);
      }
    },
    [route.view, navigateRoute, scrollToElement]
  );

  const handleOpenBlog = useCallback(() => {
    navigateRoute({ view: 'blog', slug: null }, '/blog');
  }, [navigateRoute]);

  const handleOpenPost = useCallback(
    (slug) => {
      navigateRoute({ view: 'blog', slug }, `/blog/${encodeURIComponent(slug)}`);
    },
    [navigateRoute]
  );

  const sections = content.home?.sections || { work: true, github: true, writing: true, contact: true };

  return (
    <>
      <div ref={progressRef} className="scroll-progress" aria-hidden="true" />

      <Navbar
        brand={content.home?.navBrand || 'PORTFOLIO'}
        view={route.view}
        activeSection={activeSection}
        visible={route.view !== 'portfolio' || introDone}
        onNavigateSection={handleNavigateSection}
        onOpenBlog={handleOpenBlog}
      />

      <main>
        {route.view === 'admin' ? (
          <AdminPage
            content={content}
            onContentSaved={setContent}
            onBackToPortfolio={() => handleNavigateSection('top')}
            onNotify={notify}
          />
        ) : route.view === 'portfolio' ? (
          <>
            <LandingHero
              heroName={content.home?.heroName || 'ABHISHEK'}
              heroRole={content.home?.heroRole || 'Backend, AI & DevOps'}
              onIntroComplete={setIntroDone}
              onNavigateSection={handleNavigateSection}
              onScrollToTop={scrollToTopImmediate}
            />
            {sections.work !== false && <ProjectsSection projects={content.projects} />}
            {sections.github !== false && (
              <GitHubSection
                data={ghCache[selectedYear] || GITHUB_SNAPSHOT}
                handle={githubHandle}
                years={availableYears}
                selectedYear={selectedYear}
                onSelectYear={setSelectedYear}
                loading={ghLoading && !ghCache[selectedYear]}
              />
            )}
            {sections.writing !== false && (
              <BlogPreviewSection
                posts={content.blogs}
                maxCount={content.home?.homeBlogCount || 4}
                onOpenBlog={handleOpenBlog}
                onOpenPost={handleOpenPost}
              />
            )}
            {sections.contact !== false && (
              <ContactSection
                heading={content.home?.contactHeading}
                note={content.home?.contactNote}
                links={content.contactLinks}
                onNotify={notify}
              />
            )}
          </>
        ) : (
          <BlogHub
            posts={content.blogs}
            activeSlug={route.slug}
            onSelectPost={handleOpenPost}
            onBackToBlog={handleOpenBlog}
            onBackToPortfolio={() => handleNavigateSection('top')}
            onScrollToSection={scrollToElement}
            onNotify={notify}
          />
        )}
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>
            © {Math.max(2027, new Date().getFullYear())} {PROFILE.name}
          </span>
          <div style={{ display: 'flex', gap: '1.25rem' }}>
            <a
              href={PROFILE.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'inherit', textDecoration: 'none' }}
            >
              GitHub
            </a>
            <a
              href={PROFILE.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'inherit', textDecoration: 'none' }}
            >
              LinkedIn
            </a>
            <button
              type="button"
              onClick={handleOpenBlog}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                color: 'var(--ink)',
                font: 'inherit',
                cursor: 'pointer',
              }}
            >
              Blog
            </button>
          </div>
        </div>
      </footer>

      {toast && (
        <div className="toast-banner" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </>
  );
}
