import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { PARTICLE_PORTRAIT } from '../data/particlePortrait';

const INTRO_WORD = 'PORTFOLIO'; // First displays PORTFOLIO (PORTF bold + OLIO light)
const FINAL_WORD = 'ABHISHEK'; // Morphs into monumental ABHISHEK
const MORPH_GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function decodeParticles() {
  const bin = atob(PARTICLE_PORTRAIT.dataB64);
  const count = PARTICLE_PORTRAIT.count;
  const buckets = PARTICLE_PORTRAIT.buckets;
  const numBuckets = buckets.length;

  const tx = new Float32Array(count);
  const ty = new Float32Array(count);
  const sz = new Uint8Array(count);
  const sx = new Float32Array(count);
  const sy = new Float32Array(count);
  const phase = new Float32Array(count);

  // Track start/end slice per grayscale bucket (particles are pre-sorted by bucket index!)
  const bucketStarts = new Int32Array(numBuckets).fill(-1);
  const bucketEnds = new Int32Array(numBuckets).fill(0);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const o = i * 5;
    const xRaw = bin.charCodeAt(o) | (bin.charCodeAt(o + 1) << 8);
    const yRaw = bin.charCodeAt(o + 2) | (bin.charCodeAt(o + 3) << 8);
    const meta = bin.charCodeAt(o + 4);
    const bIdx = meta >> 1;
    const isLarge = meta & 1;

    tx[i] = xRaw / 2000;
    ty[i] = yRaw / 2000;
    sz[i] = isLarge ? 2 : 1;

    if (bucketStarts[bIdx] === -1) bucketStarts[bIdx] = i;
    bucketEnds[bIdx] = i + 1;

    sx[i] = rand();
    sy[i] = rand();
    phase[i] = rand();
  }

  return {
    count,
    aspect: PARTICLE_PORTRAIT.aspect,
    buckets,
    bucketStarts,
    bucketEnds,
    tx,
    ty,
    sz,
    sx,
    sy,
    phase,
  };
}

export default function LandingHero({
  heroName = 'ABHISHEK',
  heroRole = 'Backend, AI & DevOps',
  onIntroComplete,
  onNavigateSection,
  onScrollToTop,
}) {
  const finalWord = (heroName || 'ABHISHEK').trim().toUpperCase();
  const heroRef = useRef(null);
  const canvasRef = useRef(null);

  const reduceMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const [replayCount, setReplayCount] = useState(0);
  const [phase, setPhase] = useState(reduceMotion ? 'ready' : 'spot');
  const [displayChars, setDisplayChars] = useState(
    reduceMotion ? finalWord.split('') : INTRO_WORD.split('')
  );
  const [revealedCount, setRevealedCount] = useState(reduceMotion ? finalWord.length : 0);

  const particles = useMemo(decodeParticles, []);
  const coalesceStartRef = useRef(reduceMotion ? -99999 : 0);

  // Cinematic intro: PORTFOLIO spotlight drop -> hold -> morph into ABHISHEK -> glide down + 22k-particle portrait
  useEffect(() => {
    if (reduceMotion) {
      setPhase('ready');
      setDisplayChars(finalWord.split(''));
      setRevealedCount(finalWord.length);
      coalesceStartRef.current = -99999;
      onIntroComplete?.(true);
      return;
    }

    onIntroComplete?.(false);
    setPhase('spot');
    setDisplayChars(INTRO_WORD.split(''));
    setRevealedCount(0);
    coalesceStartRef.current = 0;

    const timers = [];

    for (let i = 0; i < INTRO_WORD.length; i++) {
      timers.push(
        setTimeout(() => {
          setRevealedCount(i + 1);
        }, 140 + i * 88)
      );
    }

    timers.push(setTimeout(() => setPhase('hold'), 1020));

    let morphInterval = 0;
    timers.push(
      setTimeout(() => {
        setPhase('morph');
        const morphStart = performance.now();
        const morphDur = 680;
        morphInterval = window.setInterval(() => {
          const p = Math.min(1, (performance.now() - morphStart) / morphDur);
          const next = [];
          for (let i = 0; i < finalWord.length; i++) {
            const lockAt = (i + 1) / (finalWord.length + 1);
            if (p >= lockAt) {
              next.push(finalWord[i]);
            } else if (p < 0.22 && i < INTRO_WORD.length) {
              next.push(INTRO_WORD[i]);
            } else {
              next.push(MORPH_GLYPHS[Math.floor(Math.random() * MORPH_GLYPHS.length)]);
            }
          }
          setDisplayChars(next);
          setRevealedCount(finalWord.length);
          if (p >= 1) {
            clearInterval(morphInterval);
            setDisplayChars(finalWord.split(''));
          }
        }, 42);
      }, 1620)
    );

    timers.push(
      setTimeout(() => {
        setPhase('settle');
        coalesceStartRef.current = performance.now();
      }, 2380)
    );

    timers.push(
      setTimeout(() => {
        setPhase('ready');
        onIntroComplete?.(true);
      }, 3100)
    );

    return () => {
      timers.forEach(clearTimeout);
      clearInterval(morphInterval);
    };
  }, [replayCount, reduceMotion, finalWord, onIntroComplete]);

  // Ultra-HD 20,075-particle bucket-batched renderer (zero scroll scatter; crisp static portrait after formation)
  useEffect(() => {
    const hero = heroRef.current;
    const canvas = canvasRef.current;
    if (!hero || !canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const {
      count,
      aspect,
      buckets,
      bucketStarts,
      bucketEnds,
      tx,
      ty,
      sz,
      sx,
      sy,
      phase: pPhase,
    } = particles;
    const numBuckets = buckets.length;

    const curX = new Float32Array(count);
    const curY = new Float32Array(count);
    const velX = new Float32Array(count);
    const velY = new Float32Array(count);

    let W = 0;
    let H = 0;
    let portraitW = 0;
    let portraitH = 0;
    let ox = 0;
    let oy = 0;
    let initialized = false;
    let settledCompletely = reduceMotion;
    let rafId = 0;
    let resizeRaf = 0;

    const computeLayout = () => {
      const isMobile = W < 640;
      portraitH = isMobile
        ? Math.min(H * 0.72, (W * 1.02) / aspect)
        : Math.min(H * 0.86, W * 1.08);
      portraitW = portraitH * aspect;
      // Compensate for photo's true horizontal subject midpoint (0.459) so face & shoulders sit dead-center
      ox = W * 0.5 - portraitW * 0.459;
      oy = isMobile ? H * 0.115 : H * 0.07;
    };

    const syncSize = () => {
      const nextW = Math.floor(hero.clientWidth);
      const nextH = Math.floor(hero.clientHeight);
      if (nextW < 10 || nextH < 10) return;
      // Ignore small vertical-only mobile address-bar resizes to prevent canvas reallocation jank during scroll
      if (initialized && nextW === W && Math.abs(nextH - H) < 120) return;
      if (nextW === W && nextH === H) return;
      W = nextW;
      H = nextH;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(W * dpr));
      canvas.height = Math.max(1, Math.floor(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      computeLayout();

      if (!initialized || settledCompletely) {
        for (let i = 0; i < count; i++) {
          if (settledCompletely) {
            curX[i] = ox + tx[i] * portraitW;
            curY[i] = oy + ty[i] * portraitH;
          } else {
            curX[i] = sx[i] * W;
            curY[i] = sy[i] * H;
          }
          velX[i] = 0;
          velY[i] = 0;
        }
        initialized = true;
      }
    };

    syncSize();

    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        syncSize();
        if (!rafId) rafId = requestAnimationFrame(render);
      });
    });
    ro.observe(hero);

    const render = (now) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, W, H);

      const startMs = coalesceStartRef.current;
      const isShowing = startMs !== 0;

      if (!isShowing) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const instant = startMs < 0;
      const elapsed = instant ? 10 : Math.max(0, (now - startMs) * 0.001);
      const globalAlpha = instant ? 1 : Math.min(1, elapsed / 0.42);

      let stillMoving = !instant && elapsed < 2.35;

      // Batch draw by 12 brightness buckets -> only 12 fillStyle switches for all 20,075 particles!
      for (let b = 0; b < numBuckets; b++) {
        const start = bucketStarts[b];
        if (start === -1) continue;
        const end = bucketEnds[b];
        const v = buckets[b];
        ctx.fillStyle =
          globalAlpha >= 0.99
            ? `rgb(${v},${v},${v})`
            : `rgba(${v},${v},${v},${globalAlpha.toFixed(2)})`;

        for (let i = start; i < end; i++) {
          const targetX = ox + tx[i] * portraitW;
          const targetY = oy + ty[i] * portraitH;

          let px;
          let py;

          if (instant) {
            px = targetX;
            py = targetY;
            curX[i] = px;
            curY[i] = py;
          } else {
            const delay = pPhase[i] * 0.52;
            const localT = Math.min(1, Math.max(0, (elapsed - delay) / 1.48));
            const formEase = 1 - Math.pow(1 - localT, 4);

            const goalX = sx[i] * W + (targetX - sx[i] * W) * formEase;
            const goalY = sy[i] * H + (targetY - sy[i] * H) * formEase;

            const diffX = goalX - curX[i];
            const diffY = goalY - curY[i];
            velX[i] = (velX[i] + diffX * 0.17) * 0.72;
            velY[i] = (velY[i] + diffY * 0.17) * 0.72;
            curX[i] += velX[i];
            curY[i] += velY[i];

            if (
              Math.abs(diffX) > 0.15 ||
              Math.abs(diffY) > 0.15 ||
              Math.abs(velX[i]) > 0.08 ||
              Math.abs(velY[i]) > 0.08
            ) {
              stillMoving = true;
            } else if (localT >= 1) {
              curX[i] = targetX;
              curY[i] = targetY;
              velX[i] = 0;
              velY[i] = 0;
            }

            px = curX[i];
            py = curY[i];
          }

          const d = sz[i] === 2 ? 1.55 : 1.08;
          ctx.fillRect(px, py, d, d);
        }
      }

      if (stillMoving) {
        settledCompletely = false;
        rafId = requestAnimationFrame(render);
      } else {
        settledCompletely = true;
        rafId = 0; // Zero idle CPU & zero dismantling once settled
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(resizeRaf);
      ro.disconnect();
    };
  }, [particles, reduceMotion, replayCount]);

  const handleSkip = () => {
    setPhase('ready');
    setDisplayChars(finalWord.split(''));
    setRevealedCount(finalWord.length);
    coalesceStartRef.current = -99999;
    onIntroComplete?.(true);
  };

  const handleReplay = () => {
    onScrollToTop?.();
    setReplayCount((c) => c + 1);
  };

  const isSettled = phase === 'settle' || phase === 'ready';
  const isIntroPortfolio = phase === 'spot' || phase === 'hold';

  return (
    <section
      ref={heroRef}
      className={`landing-hero landing-phase-${phase}`}
      id="top"
      aria-label="S Abhishek Portfolio Landing"
    >
      <canvas
        ref={canvasRef}
        className="landing-canvas"
        role="img"
        aria-label="Ultra-high-resolution black and white particle portrait of S Abhishek"
      />

      <div className="landing-spotlight" aria-hidden="true" />

      <div className={`landing-wordmark-wrap${isSettled ? ' is-settled' : ''}`}>
        {phase === 'spot' && <span className="intro-beam" aria-hidden="true" />}

        <h1
          id="main-heading"
          tabIndex={-1}
          className="landing-wordmark"
          aria-label="S Abhishek — Backend, AI and DevOps"
        >
          {displayChars.map((ch, idx) => {
            const visible = idx < revealedCount;
            // Weight contrast on intro PORTFOLIO (PORTF 800 + OLIO 300), solid authoritative 800 on ABHISHEK
            const isLightTail = isIntroPortfolio && idx >= 5;
            return (
              <span
                key={idx}
                className={`landing-char${visible ? ' is-in' : ''}${isLightTail ? ' is-light' : ''}`}
              >
                {ch}
              </span>
            );
          })}
        </h1>

        <div className={`landing-subrow${phase === 'ready' ? ' is-visible' : ''}`}>
          <p className="landing-role">{heroRole}</p>
        </div>
      </div>

      <div className={`landing-bottom-bar${phase === 'ready' ? ' is-visible' : ''}`}>
        <button
          type="button"
          className="landing-quiet-action"
          onClick={handleReplay}
          aria-label="Replay intro animation"
        >
          <RotateCcw size={12} aria-hidden="true" />
          Replay intro
        </button>

        <button
          type="button"
          className="landing-scroll-cue"
          onClick={() => onNavigateSection?.('work')}
          aria-label="Scroll to selected work"
        >
          <span className="mouse-icon" aria-hidden="true">
            <span className="mouse-wheel" />
          </span>
        </button>
      </div>

      {!isSettled && (
        <button type="button" className="landing-skip-btn" onClick={handleSkip}>
          Skip intro
        </button>
      )}
    </section>
  );
}
