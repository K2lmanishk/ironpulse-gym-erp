import React, { useEffect, useRef } from 'react';

interface Star {
  x: number;
  y: number;
  z: number;
  radius: number;
  alpha: number;
  twinkleSpeed: number;
  twinklePhase: number;
  hue: number;
}

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  alpha: number;
  active: boolean;
}

export function UniverseBackground({ isDark = true }: { isDark?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mouseRef = useRef({ x: 0.5, y: 0.5, targetX: 0.5, targetY: 0.5 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let animationId = 0;

    const STAR_COUNT = Math.min(220, Math.floor((width * height) / 7200));
    const stars: Star[] = Array.from({ length: STAR_COUNT }, () => {
      const z = Math.random() * 0.85 + 0.15;
      const palette = [215, 230, 38, 0, 260];
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        z,
        radius: z * 1.45 + 0.35,
        alpha: Math.random() * 0.65 + 0.25,
        twinkleSpeed: Math.random() * 0.025 + 0.008,
        twinklePhase: Math.random() * Math.PI * 2,
        hue: palette[Math.floor(Math.random() * palette.length)],
      };
    });

    const meteors: Meteor[] = Array.from({ length: 2 }, () => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      length: 0,
      alpha: 0,
      active: false,
    }));

    const spawnMeteor = (m: Meteor) => {
      m.x = Math.random() * width * 0.8 + width * 0.2;
      m.y = Math.random() * height * 0.35;
      const speed = Math.random() * 6 + 9;
      const angle = Math.PI * 0.78;
      m.vx = Math.cos(angle) * speed;
      m.vy = Math.sin(angle) * speed;
      m.length = Math.random() * 90 + 70;
      m.alpha = 1;
      m.active = true;
    };

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current.targetX = e.clientX / Math.max(1, width);
      mouseRef.current.targetY = e.clientY / Math.max(1, height);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    let frame = 0;
    const render = () => {
      frame += 1;
      ctx.clearRect(0, 0, width, height);

      // Smooth mouse interpolation for subtle depth parallax
      mouseRef.current.x += (mouseRef.current.targetX - mouseRef.current.x) * 0.04;
      mouseRef.current.y += (mouseRef.current.targetY - mouseRef.current.y) * 0.04;
      const offsetX = (mouseRef.current.x - 0.5) * 28;
      const offsetY = (mouseRef.current.y - 0.5) * 22;

      // Draw stars
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        if (!prefersReducedMotion) {
          s.y -= s.z * 0.12;
          s.x -= s.z * 0.04;
          s.twinklePhase += s.twinkleSpeed;
          if (s.y < -4) s.y = height + 4;
          if (s.x < -4) s.x = width + 4;
        }

        const px = s.x - offsetX * s.z;
        const py = s.y - offsetY * s.z;
        const twinkle = 0.55 + 0.45 * Math.sin(s.twinklePhase);
        const opacity = s.alpha * twinkle * (isDark ? 1 : 0.45);

        ctx.beginPath();
        ctx.arc(px, py, s.radius, 0, Math.PI * 2);
        ctx.fillStyle = isDark
          ? `hsla(${s.hue}, 85%, 90%, ${opacity})`
          : `hsla(228, 45%, 35%, ${opacity})`;
        ctx.fill();

        // Subtle halo on brightest stars
        if (s.radius > 1.45 && isDark) {
          ctx.beginPath();
          ctx.arc(px, py, s.radius * 2.8, 0, Math.PI * 2);
          ctx.fillStyle = `hsla(${s.hue}, 90%, 75%, ${opacity * 0.12})`;
          ctx.fill();
        }
      }

      // Shooting stars (dark mode & motion enabled)
      if (!prefersReducedMotion && isDark) {
        if (frame % 210 === 45) {
          const inactive = meteors.find((m) => !m.active);
          if (inactive) spawnMeteor(inactive);
        }

        for (const m of meteors) {
          if (!m.active) continue;
          m.x += m.vx;
          m.y += m.vy;
          m.alpha -= 0.014;
          if (m.alpha <= 0 || m.x < -150 || m.y > height + 150) {
            m.active = false;
            continue;
          }

          const tailX = m.x - (m.vx / 12) * m.length;
          const tailY = m.y - (m.vy / 12) * m.length;
          const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
          grad.addColorStop(0, `rgba(255, 255, 255, ${m.alpha})`);
          grad.addColorStop(0.35, `rgba(251, 191, 36, ${m.alpha * 0.55})`);
          grad.addColorStop(1, 'rgba(99, 102, 241, 0)');

          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(tailX, tailY);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.6;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
      }

      if (!prefersReducedMotion) {
        animationId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [isDark]);

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden select-none" aria-hidden="true">
      {/* Base Cosmic Gradient */}
      <div
        className={`absolute inset-0 transition-colors duration-500 ${
          isDark
            ? 'bg-[radial-gradient(ellipse_at_top,#121329_0%,#070712_48%,#020205_100%)]'
            : 'bg-[radial-gradient(ellipse_at_top,#eef2ff_0%,#f8fafc_55%,#f1f5f9_100%)]'
        }`}
      />

      {/* Volumetric Nebula Clouds */}
      <div
        className={`absolute -top-48 -left-32 h-[38rem] w-[38rem] rounded-full blur-[150px] animate-float-slow ${
          isDark ? 'bg-indigo-600/20' : 'bg-indigo-400/20'
        }`}
      />
      <div
        className={`absolute top-1/4 -right-32 h-[34rem] w-[34rem] rounded-full blur-[150px] animate-float-slower ${
          isDark ? 'bg-rose-600/15' : 'bg-rose-400/15'
        }`}
      />
      <div
        className={`absolute -bottom-48 left-1/3 h-[32rem] w-[32rem] rounded-full blur-[160px] ${
          isDark ? 'bg-amber-500/10' : 'bg-amber-300/20'
        }`}
      />

      {/* Interactive Starfield & Meteors Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Subtle Orbital Rings & Celestial Horizon */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className={`h-[48rem] w-[48rem] rounded-full border ${
            isDark ? 'border-indigo-300/[0.06]' : 'border-indigo-500/[0.08]'
          }`}
          style={{ transform: 'perspective(1000px) rotateX(68deg) rotateY(-12deg)' }}
        />
        <div
          className={`absolute h-[64rem] w-[64rem] rounded-full border border-dashed ${
            isDark ? 'border-rose-400/[0.05]' : 'border-rose-500/[0.07]'
          }`}
          style={{ transform: 'perspective(1000px) rotateX(72deg) rotateY(8deg)' }}
        />
      </div>

      {/* Subtle Cosmic Horizon Glow */}
      <div
        className={`absolute inset-x-0 bottom-0 h-44 ${
          isDark
            ? 'bg-gradient-to-t from-indigo-950/25 via-transparent to-transparent'
            : 'bg-gradient-to-t from-indigo-100/40 via-transparent to-transparent'
        }`}
      />
    </div>
  );
}
