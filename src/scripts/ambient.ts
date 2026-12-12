// Ambient background, kept deliberately quiet so it never pulls focus from the content:
//  1. Aurora: two or three very large, very soft colour glows drifting over ~minute-long loops.
//  2. Dot grid: tiny faint dots with a slow "breathing" swell passing diagonally across them.
//     The grid scrolls slower than the page for a hint of depth.
// Drawn on one fixed <canvas class="bg-ambient"> (Layout.astro), behind all content.
//
// Tuning: GLOW (aurora strength), DOT (dot strength), GAP (dot spacing), PACE (speed).

const GLOW = { dark: 0.07, light: 0.1 };
const DOT = { dark: 0.07, light: 0.09 };
const GAP = 30;
const PACE = 0.00006;

const canvas = document.querySelector<HTMLCanvasElement>('.bg-ambient');
const ctx = canvas?.getContext('2d');

if (canvas && ctx) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0;
  let h = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  // Each glow drifts on its own slow elliptical path (x, y as fractions of the screen).
  const glows = [
    { x: 0.82, y: 0.18, rx: 0.1, ry: 0.08, size: 0.55, speed: 1.0, offset: 0, hue: 'lime' },
    { x: 0.12, y: 0.75, rx: 0.08, ry: 0.1, size: 0.5, speed: 0.75, offset: 2.1, hue: 'lime' },
    { x: 0.55, y: 0.55, rx: 0.14, ry: 0.06, size: 0.4, speed: 0.6, offset: 4.2, hue: 'orange' },
  ];

  const rgb = (hue: string, light: boolean) =>
    hue === 'orange' ? '255, 122, 61' : light ? '150, 190, 40' : '205, 245, 100';

  const draw = (now: number) => {
    const t = now * PACE;
    const light = document.documentElement.dataset.theme === 'light';
    ctx.clearRect(0, 0, w, h);

    // 1. Aurora glows
    const glowA = light ? GLOW.light : GLOW.dark;
    glows.forEach((g) => {
      const cx = (g.x + Math.sin(t * g.speed + g.offset) * g.rx) * w;
      const cy = (g.y + Math.cos(t * g.speed * 0.8 + g.offset) * g.ry) * h;
      const r = Math.max(w, h) * g.size;
      const a = glowA * (g.hue === 'orange' ? 0.5 : 1);
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      grad.addColorStop(0, `rgba(${rgb(g.hue, light)}, ${a})`);
      grad.addColorStop(1, `rgba(${rgb(g.hue, light)}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    });

    // 2. Dot grid with a slow diagonal swell
    const dotA = light ? DOT.light : DOT.dark;
    const ink = light ? '18, 18, 17' : '242, 238, 230';
    const shift = (window.scrollY * 0.25) % GAP; // parallax: grid moves slower than the page
    for (let y = -GAP - shift; y < h + GAP; y += GAP) {
      for (let x = GAP / 2; x < w; x += GAP) {
        const swell = 0.5 + 0.5 * Math.sin((x + y) * 0.004 - t * 18);
        const a = dotA * (0.35 + 0.65 * swell * swell);
        ctx.fillStyle = `rgba(${ink}, ${a.toFixed(3)})`;
        ctx.fillRect(x, y, 1.4, 1.4);
      }
    }
  };

  resize();

  if (reduceMotion) {
    // One still frame; redraw only when the window, scroll or theme changes
    const still = () => draw(0);
    still();
    window.addEventListener('resize', () => (resize(), still()), { passive: true });
    window.addEventListener('scroll', still, { passive: true });
    new MutationObserver(still).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  } else {
    window.addEventListener('resize', resize, { passive: true });
    let last = 0;
    const loop = (now: number) => {
      // ~24 fps is plenty for motion this slow; pause in background tabs
      if (!document.hidden && now - last > 40) {
        last = now;
        draw(now);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}
