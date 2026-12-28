export const PROFILE = {
  name: 'S Abhishek',
  handle: 'Abhishek07-NITT',
  institution: 'NIT Trichy · ICE',
  location: 'Chennai, India',
  email: 'abhishekgowtam102007@gmail.com',
  githubUrl: 'https://github.com/Abhishek07-NITT',
  linkedinUrl: 'https://www.linkedin.com/in/abhishek-s-nitt/',
  bio: 'Undergraduate studying Instrumentation & Control Engineering at NIT Trichy. I build web applications, campus tooling for technical fests, and backend networking utilities in Go and TypeScript.',
  links: [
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
    {
      id: 'email',
      label: 'Email',
      handle: 'abhishekgowtam102007@gmail.com',
      url: 'mailto:abhishekgowtam102007@gmail.com',
    },
    {
      id: 'transfinitte',
      label: "Transfinitte '26",
      handle: 'transfinitte26-sable.vercel.app',
      url: 'https://transfinitte26-sable.vercel.app',
    },
    {
      id: 'scanner',
      label: 'AttendanceScanner',
      handle: 'attendance-scanner-sandy.vercel.app',
      url: 'https://attendance-scanner-sandy.vercel.app',
    },
    {
      id: 'gallery',
      label: 'Transfinitte Gallery',
      handle: 'transfinitte-gallery.vercel.app',
      url: 'https://transfinitte-gallery.vercel.app',
    },
  ],
  projects: [
    {
      id: 'transfinitte26',
      title: "Transfinitte '26",
      year: '2026',
      language: 'JavaScript',
      liveUrl: 'https://transfinitte26-sable.vercel.app',
      repoUrl: 'https://github.com/Abhishek07-NITT/transfinitte26',
      summary:
        "Web platform for NIT Trichy's flagship hackathon with event timelines, problem tracks, and fast mobile loading.",
      architecture:
        'Built responsive section layouts and asset pipelines deployed on Vercel to stay fast across mobile campus networks during peak registrations.',
      highlights: [
        'Live deployment at transfinitte26-sable.vercel.app',
        'Structured schedule, problem statements, and sponsor views',
        'Tuned for low-latency mobile browsing',
      ],
      stack: ['JavaScript', 'React', 'CSS', 'Vercel'],
    },
    {
      id: 'attendance-scanner',
      title: 'AttendanceScanner',
      year: '2026',
      language: 'JavaScript',
      liveUrl: 'https://attendance-scanner-sandy.vercel.app',
      repoUrl: 'https://github.com/Abhishek07-NITT/AttendanceScanner',
      summary:
        'Browser-based QR attendance scanner built to speed up check-ins at workshops and campus technical events.',
      architecture:
        'Uses direct in-browser camera streaming with debounced scan deduplication and clear confirmation states so volunteers need zero app installs.',
      highlights: [
        'Sub-second camera QR scanning in mobile browsers',
        'Cooldown deduplication prevents accidental double entries',
        'Deployed live at attendance-scanner-sandy.vercel.app',
      ],
      stack: ['JavaScript', 'Web Camera API', 'QR Decoding', 'Vercel'],
    },
    {
      id: 'ip-hash-lb',
      title: 'Go IP-Hash Load Balancer',
      year: '2026',
      language: 'Go',
      liveUrl: null,
      repoUrl: 'https://github.com/Abhishek07-NITT',
      summary:
        'HTTP reverse-proxy load balancer in pure Go using FNV-1a client IP hashing for sticky backend routing.',
      architecture:
        'Resolves client IPs from X-Forwarded-For, X-Real-IP, or RemoteAddr, hashes via 32-bit FNV-1a, and proxies requests using net/http/httputil.ReverseProxy.',
      highlights: [
        'Zero external dependencies—built purely on Go 1.22+ stdlib',
        'Deterministic client-to-backend affinity without shared state',
        'Configurable listen address and backend pool via CLI flags',
      ],
      stack: ['Go', 'httputil.ReverseProxy', 'FNV-1a', 'Networking'],
    },
    {
      id: 'transfinitte-gallery',
      title: 'Transfinitte Gallery',
      year: '2026',
      language: 'JavaScript',
      liveUrl: 'https://transfinitte-gallery.vercel.app',
      repoUrl: 'https://github.com/Abhishek07-NITT/transfinitte-gallery',
      summary:
        'Responsive event photography gallery built for smooth browsing and minimal layout shift.',
      architecture:
        'Intrinsic aspect-ratio grid with progressive image loading and keyboard-friendly inspection.',
      highlights: [
        'Live at transfinitte-gallery.vercel.app',
        'Zero layout shift across desktop and mobile viewports',
      ],
      stack: ['JavaScript', 'CSS Grid', 'Vercel'],
    },
    {
      id: 'universal-ticket-booking',
      title: 'Universal Ticket Booking System',
      year: '2026',
      language: 'JavaScript',
      liveUrl: null,
      repoUrl: 'https://github.com/Abhishek07-NITT/Universal-Ticket-Booking-System',
      summary:
        'Reservation and seat booking backend/frontend unifying schedules, seat holds, and ticket confirmation.',
      architecture:
        'Structured booking workflow designed around clear seat availability transitions and validation checks.',
      highlights: [
        'Extensible event and venue schema',
        'Clean checkout state transitions',
      ],
      stack: ['JavaScript', 'Node.js', 'REST'],
    },
    {
      id: 'onsite3',
      title: 'Onsite3 & WebOps',
      year: '2026',
      language: 'TypeScript',
      liveUrl: null,
      repoUrl: 'https://github.com/Abhishek07-NITT/Onsite3',
      summary:
        'TypeScript and NITTFEST WebOps builds developed for NIT Trichy Technical Council & WebOps tasks.',
      architecture:
        'Typed state models paired with minimal reusable UI components.',
      highlights: [
        'Strict TypeScript component contracts',
        'Companion repositories across NITTFEST & Technical Council tasks',
      ],
      stack: ['TypeScript', 'React', 'WebOps'],
    },
  ],
};
