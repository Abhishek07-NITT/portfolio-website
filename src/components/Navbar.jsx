const LINKS = [
  { id: 'top', label: 'Home' },
  { id: 'work', label: 'Work' },
  { id: 'github', label: 'GitHub' },
  { id: 'contact', label: 'Contact' },
];

export default function Navbar({
  brand = 'PORTFOLIO',
  view,
  activeSection,
  visible = true,
  onNavigateSection,
  onOpenBlog,
}) {
  return (
    <header className={`site-header${visible ? ' is-visible' : ' is-hidden-nav'}`}>
      <a href="#main-heading" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <div className="container nav-inner">
        <a
          href="/"
          className="nav-brand"
          onClick={(e) => {
            e.preventDefault();
            onNavigateSection('top');
          }}
        >
          {brand}
        </a>

        <nav aria-label="Primary">
          <ul className="nav-links">
            {LINKS.map((item) => (
              <li key={item.id}>
                <a
                  href={`/#${item.id}`}
                  className={`nav-link${view === 'portfolio' && activeSection === item.id ? ' is-active' : ''}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateSection(item.id);
                  }}
                >
                  {item.label}
                </a>
              </li>
            ))}
            <li>
              <button
                type="button"
                className="nav-link"
                aria-current={view === 'blog' ? 'page' : undefined}
                onClick={onOpenBlog}
              >
                Blog
              </button>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
