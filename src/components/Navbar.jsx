const LINKS = [
  { id: 'top', label: 'Home' },
  { id: 'work', label: 'Work' },
  { id: 'github', label: 'GitHub' },
  { id: 'writing', label: 'Blog' },
  { id: 'contact', label: 'Contact Us' },
];

export default function Navbar({
  brand = 'PORTFOLIO',
  view,
  activeSection,
  visible = true,
  onNavigateSection,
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
            {LINKS.map((item) => {
              const isActive =
                (view === 'portfolio' && activeSection === item.id) ||
                (view === 'blog' && item.id === 'writing');
              return (
                <li key={item.id}>
                  <a
                    href={`/#${item.id}`}
                    className={`nav-link${isActive ? ' is-active' : ''}`}
                    aria-current={view === 'blog' && item.id === 'writing' ? 'page' : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigateSection(item.id);
                    }}
                  >
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
