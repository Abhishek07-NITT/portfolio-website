export const BLOG_POSTS = [
  {
    slug: 'building-ip-hash-load-balancer-in-go',
    title: 'Deterministic Routing: Building an IP-Hash Load Balancer in Pure Go',
    subtitle:
      'How 120 lines of Go standard library, FNV-1a hashing, and ReverseProxy deliver sticky session affinity without Redis.',
    date: '2026-11-18',
    readTime: '6 min read',
    category: 'Systems',
    featured: true,
    tags: ['Go', 'Networking', 'Reverse Proxy', 'Load Balancing'],
    excerpt:
      'When you need consistent client-to-backend affinity without spinning up a distributed session store, FNV-1a IP hashing inside net/http/httputil gets you surprisingly far.',
    sections: [
      {
        id: 'why-ip-hash',
        heading: 'Why Sticky Routing Matters Before You Reach for Redis',
        paragraphs: [
          'Most load-balancing tutorials begin and end with round-robin. Round-robin spreads traffic evenly across healthy nodes, which works great for stateless microservices—until a service holds local in-memory caches, WebSocket state, or rate-limit buckets per client.',
          'IP-hash routing solves this deterministically: hash the canonical client IP, map it to a backend index, and every subsequent request from that client lands on the same upstream server with zero shared-state coordination.',
        ],
      },
      {
        id: 'extracting-client-ip',
        heading: 'Getting the Real Client IP Behind Proxies',
        paragraphs: [
          'In real deployments, RemoteAddr often points to an upstream CDN or ingress proxy rather than the caller. The clean precedence order is the first IP in X-Forwarded-For, falling back to X-Real-IP, and finally stripping the port from RemoteAddr via net.SplitHostPort.',
        ],
        code: {
          lang: 'go',
          filename: 'main.go',
          content: `func clientIP(r *http.Request) string {
  if xff := r.Header.Get("X-Forwarded-For"); xff != "" {
    first := strings.TrimSpace(strings.Split(xff, ",")[0])
    if first != "" {
      return first
    }
  }
  if xri := strings.TrimSpace(r.Header.Get("X-Real-IP")); xri != "" {
    return xri
  }
  host, _, err := net.SplitHostPort(r.RemoteAddr)
  if err != nil {
    return r.RemoteAddr
  }
  return host
}`,
        },
      },
      {
        id: 'fnv-and-consistent-rings',
        heading: 'FNV-1a Modulo vs. Consistent Hash Rings',
        paragraphs: [
          'Go ships hash/fnv in the standard library. Computing a 32-bit FNV-1a digest takes nanoseconds and produces an even distribution across small backend pools via uint32(h.Sum32()) % uint32(len(backends)).',
          'The trade-off is topology changes: adding or removing one backend remaps roughly (N-1)/N of existing keys. When horizontal autoscaling enters the picture, upgrading the modulo step to a consistent hash ring with virtual nodes limits remapping to roughly 1/N of clients.',
        ],
        quote:
          'Start with the simplest deterministic primitive that fits your failure domain—measure before you add distributed consensus.',
      },
    ],
  },
  {
    slug: 'high-craft-ascii-portrait-canvas',
    title: 'Rendering Photographic ASCII Portraits at 60 FPS in HTML5 Canvas',
    subtitle:
      'Turning raw portrait luminance and color tensors into an interactive typographic shader without DOM layout thrashing.',
    date: '2026-12-14',
    readTime: '5 min read',
    category: 'Frontend',
    featured: false,
    tags: ['Canvas 2D', 'Typography', 'Shaders', 'Performance'],
    excerpt:
      'Rendering 5,000 animated ASCII characters as individual DOM spans melts main-thread layout. Moving the glyph matrix to a DPR-aware Canvas 2D surface unlocks fluid cursor lighting at 60fps.',
    sections: [
      {
        id: 'luminance-ramps',
        heading: 'Designing a Perceptual Character Density Ramp',
        paragraphs: [
          'Naive ASCII converters map grayscale brightness linearly across a tiny 10-character string. On dark themes, facial features vanish unless you compensate for monospace aspect ratios (~0.48 width-to-height), apply subtle unsharp masking around eyes and hairlines, and vignette cluttered backgrounds into pure void.',
          'Combining glyph density with per-cell alpha luminance effectively doubles perceived bit depth: a light cheek renders as a bright dense glyph while deep shadows dissolve softly into obsidian.',
        ],
      },
      {
        id: 'canvas-vs-dom',
        heading: 'Why Canvas Beats 5,000 Animated Spans',
        paragraphs: [
          'A 92×56 ASCII matrix holds 5,152 characters. Mutating inline styles on 5,152 DOM nodes per mousemove frame triggers massive style recalculation. By pre-decoding the luminance and RGB buffers into flat Uint8Arrays and painting directly to a devicePixelRatio-scaled Canvas 2D context, each frame completes in under 2 milliseconds.',
        ],
        code: {
          lang: 'javascript',
          filename: 'AsciiPortrait.jsx',
          content: `// Fast radial cursor illumination in flat typed-array loop
const dx = col - pointerCol;
const dy = (row - pointerRow) * 1.9;
const distSq = dx * dx + dy * dy;
if (distSq < radiusSq) {
  const influence = 1 - Math.sqrt(distSq) / radius;
  const shifted = Math.min(RAMP.length - 1, baseIdx + Math.round(influence * 14));
  glyph = RAMP[shifted];
}`,
        },
      },
      {
        id: 'accessibility-and-motion',
        heading: 'Respecting Motion Preferences & Screen Readers',
        paragraphs: [
          'Visual flair should never come at the expense of usability. Always expose an explicit Pause Motion control alongside prefers-reduced-motion detection, wrap the canvas inside a semantic <figure> with an informative <figcaption>, and let visitors copy the pure plaintext ASCII in one click.',
        ],
      },
    ],
  },
  {
    slug: 'shipping-transfinitte-under-hackathon-traffic',
    title: "Shipping Transfinitte '26: Frontend Craft Under Hackathon Traffic",
    subtitle:
      'Lessons from building and deploying an NIT Trichy flagship hackathon site where visual drama meets mobile campus networks.',
    date: '2026-10-12',
    readTime: '7 min read',
    category: 'Architecture',
    featured: false,
    tags: ['NIT Trichy', 'Performance', 'Vercel', 'UX'],
    excerpt:
      'College fest websites are notorious for 40MB unoptimized hero assets that stall on hostel Wi-Fi. Here is how we balanced editorial motion with fast first paint.',
    sections: [
      {
        id: 'real-world-constraints',
        heading: 'Designing for Campus Wi-Fi, Not Fiber',
        paragraphs: [
          'When registrations open for a flagship hackathon at NIT Trichy, hundreds of students open the site simultaneously on phones over congested campus networks. If your LCP depends on an unoptimized video or megabytes of blocking JavaScript, the experience feels broken before the hero even fades in.',
          'Our rule was strict: keep critical CSS minimal, lean on compositor-only transforms and opacity, and reserve high-cost assets for progressive hydration.',
        ],
      },
      {
        id: 'scroll-choreography',
        heading: 'Compositor-First Scroll Choreography',
        paragraphs: [
          'Instead of binding scroll listeners that read getBoundingClientRect() on every tick, modern browsers let us attach reveals and scroll progress bars directly to CSS scroll() and view() timelines—falling back gracefully to IntersectionObserver where needed.',
        ],
        quote:
          'Fast is a visual property. Users feel a 60fps interaction before they consciously notice a gradient.',
      },
    ],
  },
  {
    slug: 'zero-friction-qr-attendance-at-campus-scale',
    title: 'Zero-Friction QR Attendance Systems at Campus Scale',
    subtitle:
      'Eliminating check-in queues at technical workshops with browser-native camera scanning and optimistic deduplication.',
    date: '2026-09-24',
    readTime: '4 min read',
    category: 'Architecture',
    featured: false,
    tags: ['PWA', 'Web APIs', 'QR', 'Tooling'],
    excerpt:
      'Spreadsheets and manual roll numbers break down the moment 300 students arrive five minutes before a keynote. AttendanceScanner turned any volunteer phone into a sub-second scanner.',
    sections: [
      {
        id: 'bottle-necks',
        heading: 'Where Event Check-Ins Actually Fail',
        paragraphs: [
          'The bottleneck is rarely the backend database—it is the human loop between framing a QR code, confirming the scan succeeded in noisy auditorium lighting, and preventing accidental double scans when a student holds their phone steady for half a second too long.',
        ],
      },
      {
        id: 'debounce-and-feedback',
        heading: 'Cooldown Windows & Unmistakable Feedback',
        paragraphs: [
          'Introducing a per-token 2.5-second cooldown map paired with high-contrast visual flashes and crisp status badges reduced average check-in time per attendee to under 1.8 seconds—zero app store downloads required.',
        ],
        code: {
          lang: 'javascript',
          filename: 'dedupe.js',
          content: `const recentScans = new Map();

export function acceptScan(token, cooldownMs = 2500) {
  const now = performance.now();
  const prev = recentScans.get(token);
  if (prev && now - prev < cooldownMs) return false;
  recentScans.set(token, now);
  return true;
}`,
        },
      },
    ],
  },
  {
    slug: 'modern-css-scroll-driven-and-native-dialogs',
    title: 'Modern Web Platform Gems: Native <dialog>, View Transitions & Scroll Timelines',
    subtitle:
      'Replacing brittle overlay libraries and scroll-jacking scripts with crisp, accessible browser primitives.',
    date: '2026-12-26',
    readTime: '5 min read',
    category: 'Design',
    featured: false,
    tags: ['CSS', 'HTML', 'Accessibility', 'View Transitions'],
    excerpt:
      'The native web platform quietly caught up to years of custom UI engineering: top-layer modals with automatic inertness, scroll-bound CSS keyframes, and seamless view transitions.',
    sections: [
      {
        id: 'native-top-layer',
        heading: 'Goodbye Z-Index Wars: Native <dialog>',
        paragraphs: [
          'Calling showModal() promotes a <dialog> into the browser top layer, automatically renders the page inert, traps focus cleanly, binds Escape dismissal, and returns focus to the triggering button when closed. Adding overscroll-behavior: contain on both dialog:modal and dialog::backdrop stops scroll bleed without ever locking body overflow.',
        ],
      },
      {
        id: 'scroll-timelines',
        heading: 'Zero-JS Scroll Progress Bars',
        paragraphs: [
          'With animation-timeline: scroll() gated inside @supports and prefers-reduced-motion: no-preference, a hairline reading progress bar runs completely off the main thread on the GPU compositor.',
        ],
        code: {
          lang: 'css',
          filename: 'scroll-progress.css',
          content: `@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: scroll()) {
    .scroll-progress {
      transform-origin: 0 50%;
      animation: grow-progress auto linear;
      animation-timeline: scroll(root block);
    }
  }
}`,
        },
      },
    ],
  },
];
