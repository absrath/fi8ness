import { useEffect, useRef } from "react";

/**
 * HeroCanvas — Interactive black hero background.
 *
 * Renders a perspective grid of dots on a true-black canvas.
 * Reacts to:
 *   • Mouse movement  → dots near cursor glow emerald and push outward (repulsion field)
 *   • Scroll          → entire grid tilts on the X-axis (parallax depth tilt)
 *
 * Runs entirely on GPU-composited layers (canvas + will-change: transform).
 * z-index: 0 so hero text sits above it.
 */
export default function HeroCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // ── Config ──────────────────────────────────────────────────────────────
    const COLS = 28;
    const ROWS = 18;
    const EMERALD = "#00FF66";
    const BASE_RADIUS = 1.5;
    const REPULSION_RADIUS = 130;
    const REPULSION_STRENGTH = 42;
    const SCROLL_TILT_MAX = 0.18; // radians
    const GLOW_FALLOFF = 0.85;

    // ── State ────────────────────────────────────────────────────────────────
    let mouse = { x: -9999, y: -9999 };
    let scrollY = window.scrollY;
    let raf = 0;
    let W = 0, H = 0;

    // ── Resize ───────────────────────────────────────────────────────────────
    const resize = () => {
      W = canvas.offsetWidth;
      H = canvas.offsetHeight;
      canvas.width = W * devicePixelRatio;
      canvas.height = H * devicePixelRatio;
      ctx.scale(devicePixelRatio, devicePixelRatio);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // ── Event listeners ───────────────────────────────────────────────────────
    const onMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const onScroll = () => { scrollY = window.scrollY; };
    const onMouseLeave = () => { mouse = { x: -9999, y: -9999 }; };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("scroll", onScroll, { passive: true });
    canvas.addEventListener("mouseleave", onMouseLeave);

    // ── Draw loop ─────────────────────────────────────────────────────────────
    const draw = () => {
      ctx.clearRect(0, 0, W, H);

      // Scroll-driven tilt: map scrollY to a perspective skew
      const tiltFraction = Math.min(scrollY / 600, 1);
      const tilt = tiltFraction * SCROLL_TILT_MAX;

      // Grid spacing
      const cellW = W / (COLS - 1);
      const cellH = H / (ROWS - 1);

      // Perspective vanishing point at center-top
      const vx = W / 2;
      const vy = -H * 0.3;

      for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
          // Base grid position
          let bx = col * cellW;
          let by = row * cellH;

          // Apply perspective tilt (rotate around X axis)
          // Shift y toward vanishing point proportionally
          const dy = by - H / 2;
          const perspectiveShift = dy * Math.sin(tilt) * 0.5;
          const px = bx + (bx - vx) * Math.sin(tilt) * 0.08;
          const py = by + perspectiveShift;

          // Mouse repulsion
          const dx = px - mouse.x;
          const dy2 = py - mouse.y;
          const dist = Math.sqrt(dx * dx + dy2 * dy2);
          let rx = px, ry = py;
          let glowStrength = 0;

          if (dist < REPULSION_RADIUS) {
            const force = (1 - dist / REPULSION_RADIUS);
            const angle = Math.atan2(dy2, dx);
            rx = px + Math.cos(angle) * force * REPULSION_STRENGTH;
            ry = py + Math.sin(angle) * force * REPULSION_STRENGTH;
            glowStrength = Math.pow(force, GLOW_FALLOFF);
          }

          // Draw dot
          const radius = BASE_RADIUS + glowStrength * 2.5;
          ctx.beginPath();
          ctx.arc(rx, ry, radius, 0, Math.PI * 2);

          if (glowStrength > 0) {
            // Emerald glow
            const alpha = 0.25 + glowStrength * 0.75;
            ctx.fillStyle = `rgba(0, 255, 102, ${alpha})`;

            // Outer glow ring
            if (glowStrength > 0.4) {
              ctx.shadowColor = EMERALD;
              ctx.shadowBlur = 8 * glowStrength;
            }
          } else {
            // Dim white dot
            const rowFade = 0.12 + (row / ROWS) * 0.18;
            ctx.fillStyle = `rgba(255, 255, 255, ${rowFade})`;
            ctx.shadowBlur = 0;
          }

          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.shadowColor = "transparent";

          // Draw connecting lines to right and bottom neighbours (subtle grid)
          const lineAlpha = glowStrength > 0 ? 0.08 + glowStrength * 0.18 : 0.04;
          ctx.strokeStyle = glowStrength > 0
            ? `rgba(0, 255, 102, ${lineAlpha})`
            : `rgba(255, 255, 255, ${lineAlpha})`;
          ctx.lineWidth = 0.5;

          if (col < COLS - 1) {
            const nx = (col + 1) * cellW;
            const nxp = nx + (nx - vx) * Math.sin(tilt) * 0.08;
            const nyp = (row * cellH) + (row * cellH - H / 2) * Math.sin(tilt) * 0.5;
            ctx.beginPath();
            ctx.moveTo(rx, ry);
            ctx.lineTo(nxp, nyp);
            ctx.stroke();
          }
          if (row < ROWS - 1) {
            const ny = (row + 1) * cellH;
            const nxp = bx + (bx - vx) * Math.sin(tilt) * 0.08;
            const nyp = ny + (ny - H / 2) * Math.sin(tilt) * 0.5;
            ctx.beginPath();
            ctx.moveTo(rx, ry);
            ctx.lineTo(nxp, nyp);
            ctx.stroke();
          }
        }
      }

      raf = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("scroll", onScroll);
      canvas.removeEventListener("mouseleave", onMouseLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full"
      style={{
        zIndex: 0,
        pointerEvents: "none",
        background: "#000000",
        willChange: "transform",
      }}
    />
  );
}
