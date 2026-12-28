export const PROFILE = {
  name: 'S Abhishek',
  handle: 'Abhishek07-NITT',
  institution: 'NIT Trichy · ICE',
  location: 'Chennai, India',
  email: 'abhishekgowtam102007@gmail.com',
  githubUrl: 'https://github.com/Abhishek07-NITT',
  linkedinUrl: 'https://www.linkedin.com/in/abhishek-s-nitt/',
  bio: 'Undergraduate studying Instrumentation & Control Engineering at NIT Trichy. Focused on Backend systems, AI, and DevOps.',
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
        "Official website for NIT Trichy's flagship annual hackathon with event schedules, problem tracks, and fast mobile delivery.",
      architecture:
        'Built responsive sections and edge-cached assets deployed on Vercel to stay fast under peak student registration traffic.',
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
        'Direct in-browser camera streaming with debounced scan deduplication and instant visual confirmation so volunteers need zero app installs.',
      highlights: [
        'Sub-second camera QR scanning in mobile browsers',
        'Cooldown deduplication prevents accidental double entries',
        'Deployed live at attendance-scanner-sandy.vercel.app',
      ],
      stack: ['JavaScript', 'Web Camera API', 'QR Decoding', 'Vercel'],
    },
    {
      id: 'dmusic-delta-task3',
      title: 'dMusic',
      year: '2026',
      language: 'Python · DevOps',
      liveUrl: null,
      repoUrl: 'https://github.com/Abhishek07-NITT/Delta_SysAd_Task3',
      summary:
        'Terminal-based music player and end-to-end deployment pipeline built for Delta Force SysAd Task 3.',
      architecture:
        'Split into a lightweight CLI audio player (Task 3A) and containerized server deployment setup (Task 3B) with reverse proxying and automated service management.',
      highlights: [
        'Terminal-based music player engineered for fast keyboard-driven playback',
        'Full production deployment workflow for Delta Force SysAd Task 3',
        'Containerized backend & automated infrastructure configuration',
      ],
      stack: ['Python', 'Terminal CLI', 'Linux', 'Docker', 'Deployment', 'Delta Task 3'],
    },
  ],
};
