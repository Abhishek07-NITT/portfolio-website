import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import { ASCII_PORTRAIT } from '../data/asciiPortrait';

const DEFAULT_RAMP = " .'`^,:;-~=+*oahkbdpqwmZO0Q#MW&8%B@";
const SCRAMBLE_POOL = '.:-=+*oahkbdpqwmZO0Q#MW&8%B@';

function cellHash(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export default function AsciiPortrait({ onNotify }) {
  const frameRef = useRef(null);
  const canvasRef = useRef(null);
  const pointerRef = useRef({ active: false, col: -999, row: -999 });
  const [copied, setCopied] = useState(false);
  const [replayKey, setReplayKey] = useState(0);

  const decoded = useMemo(() => {
    const { cols, rows, lumHex, ramp } = ASCII_PORTRAIT;
    const total = cols * rows;
    const lums = new Uint8Array(total);
    const startTimes = new Float32Array(total);
    const seeds = new Uint8Array(total);

    for (let y = 0; y < rows; y++) {
      const ny = y / (rows - 1);
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const nx = (x / (cols - 1)) * 2 - 1;
        lums[i] = parseInt(lumHex.slice(i * 2, i * 2 + 2), 16);

        // Organic darkroom formation wave from center & top with natural grain jitter
        const dx = nx;
        const dy = (ny - 0.42) * 1.15;
        const radial = Math.min(1, Math.sqrt(dx * dx + dy * dy));
        const jitter = cellHash(x, y);
        startTimes[i] = 0.04 + radial * 0.58 + ny * 0.32 + jitter * 0.32;
        seeds[i] = Math.floor(jitter * 255);
      }
    }
    return { cols, rows, lums, startTimes, seeds, ramp: ramp || DEFAULT_RAMP };
  }, []);

  useEffect(() => {
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    if (!frame || !canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const { cols, rows, lums, startTimes, seeds, ramp } = decoded;
    const rampLen = ramp.length - 1;
    const scrambleLen = SCRAMBLE_POOL.length;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const CELL_LOCK_DURATION = 0.52;
    const TOTAL_DURATION = 1.9;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let resizeRaf = 0;
    let animStart = 0;
    let formed = reduceMotion;

    const paint = (elapsedSec) => {
      if (width < 10 || height < 10) return;
      ctx.clearRect(0, 0, width, height);

      const cellW = width / cols;
      const cellH = height / rows;
      // Crisp tight monochrome characters on pure #09090a canvas (no whitish background wash!)
      const fontSize = Math.max(4.0, Math.min(cellH * 1.14, cellW * 1.88));

      ctx.font = `500 ${fontSize.toFixed(2)}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const ptr = pointerRef.current;
      const hoverRadius = 15;
      const hoverRadiusSq = hoverRadius * hoverRadius;

      for (let y = 0; y < rows; y++) {
        const pyMid = y * cellH + cellH * 0.5;

        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          const lumTarget = lums[i] / 255;
          if (lumTarget < 0.03) continue;

          let progress = 1;
          if (!formed) {
            const local = (elapsedSec - startTimes[i]) / CELL_LOCK_DURATION;
            if (local <= 0) continue;
            progress = local >= 1 ? 1 : local;
          }

          const eased = 1 - Math.pow(1 - progress, 3);
          let finalLum = lumTarget * eased;

          let hoverScramble = false;
          if (formed && ptr.active && !reduceMotion) {
            const dx = x - ptr.col;
            const dy = (y - ptr.row) * 1.5;
            const dSq = dx * dx + dy * dy;
            if (dSq < hoverRadiusSq) {
              const inf = 1 - Math.sqrt(dSq) / hoverRadius;
              finalLum = Math.min(1, finalLum + inf * 0.18);
              hoverScramble = inf > 0.58 && ((x + y + Math.floor(elapsedSec * 12)) % 3 === 0);
            }
          }

          let ch;
          if (progress < 0.72) {
            const step = Math.floor(elapsedSec * 22 + seeds[i]);
            ch = SCRAMBLE_POOL[step % scrambleLen];
          } else if (hoverScramble) {
            ch = SCRAMBLE_POOL[(seeds[i] + Math.floor(elapsedSec * 16)) % scrambleLen];
          } else {
            const charIdx = Math.min(rampLen, Math.max(1, Math.round(finalLum * rampLen)));
            ch = ramp[charIdx];
          }

          if (ch === ' ') continue;

          // Rich dark-ground monochrome tones (matching the deeper charcoal-to-silver contrast of the previous version)
          const v = Math.round(38 + finalLum * 198);
          const alpha = Math.min(0.96, (0.24 + finalLum * 0.72) * eased);
          ctx.fillStyle = `rgba(${v},${v},${v},${alpha.toFixed(2)})`;
          ctx.fillText(ch, x * cellW + cellW * 0.5, pyMid);
        }
      }
    };

    const tick = (now) => {
      if (!animStart) animStart = now;
      const elapsedSec = (now - animStart) * 0.001;
      if (elapsedSec >= TOTAL_DURATION) {
        formed = true;
        paint(TOTAL_DURATION);
        return;
      }
      paint(elapsedSec);
      rafId = requestAnimationFrame(tick);
    };

    const startFormation = () => {
      cancelAnimationFrame(rafId);
      if (reduceMotion) {
        formed = true;
        paint(TOTAL_DURATION);
      } else {
        formed = false;
        animStart = 0;
        rafId = requestAnimationFrame(tick);
      }
    };

    const syncSize = (shouldAnimate = false) => {
      const nextW = Math.floor(frame.clientWidth);
      const nextH = Math.floor(frame.clientHeight);
      if (nextW < 10 || nextH < 10) return;
      if (nextW === width && nextH === height && !shouldAnimate) return;
      width = nextW;
      height = nextH;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (shouldAnimate) {
        startFormation();
      } else if (formed) {
        paint(TOTAL_DURATION);
      }
    };

    syncSize(true);

    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => syncSize(false));
    });
    ro.observe(frame);

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (formed) paint(TOTAL_DURATION);
      });
    }

    const onMove = (e) => {
      if (reduceMotion || !formed) return;
      const rect = frame.getBoundingClientRect();
      pointerRef.current.active = true;
      pointerRef.current.col = ((e.clientX - rect.left) / rect.width) * cols;
      pointerRef.current.row = ((e.clientY - rect.top) / rect.height) * rows;
      requestAnimationFrame(() => paint(performance.now() * 0.001));
    };
    const onLeave = () => {
      pointerRef.current.active = false;
      if (formed) requestAnimationFrame(() => paint(TOTAL_DURATION));
    };

    frame.addEventListener('pointermove', onMove);
    frame.addEventListener('pointerleave', onLeave);

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(resizeRaf);
      ro.disconnect();
      frame.removeEventListener('pointermove', onMove);
      frame.removeEventListener('pointerleave', onLeave);
    };
  }, [decoded, replayKey]);

  const handleCopy = async () => {
    const { cols, rows, lums, ramp } = decoded;
    const rampLen = ramp.length - 1;
    const outLines = [];
    for (let y = 0; y < rows; y++) {
      let line = '';
      for (let x = 0; x < cols; x++) {
        const lum = lums[y * cols + x] / 255;
        line += lum < 0.03 ? ' ' : ramp[Math.min(rampLen, Math.max(1, Math.round(lum * rampLen)))];
      }
      outLines.push(line.trimEnd());
    }
    try {
      await navigator.clipboard.writeText(outLines.join('\n'));
      setCopied(true);
      onNotify?.('Copied ASCII portrait');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify?.('Clipboard unavailable');
    }
  };

  return (
    <figure className="ascii-figure" aria-labelledby="ascii-caption">
      <div ref={frameRef} className="ascii-frame">
        <canvas
          ref={canvasRef}
          className="ascii-canvas"
          role="img"
          aria-label="Monochrome ASCII art portrait of S Abhishek"
        />
      </div>
      <figcaption id="ascii-caption" className="ascii-caption">
        <span>
          {decoded.cols}×{decoded.rows} mono ascii
        </span>
        <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
          <button
            type="button"
            className="quiet-btn"
            onClick={() => setReplayKey((k) => k + 1)}
            aria-label="Replay portrait formation animation"
          >
            <RotateCcw size={12} aria-hidden="true" />
            Replay
          </button>
          <button
            type="button"
            className="quiet-btn"
            onClick={handleCopy}
            aria-label="Copy monochrome ASCII portrait"
          >
            {copied ? (
              <>
                <Check size={12} aria-hidden="true" /> Copied
              </>
            ) : (
              <>
                <Copy size={12} aria-hidden="true" /> Copy ASCII
              </>
            )}
          </button>
        </div>
      </figcaption>
    </figure>
  );
}
