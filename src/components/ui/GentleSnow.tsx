"use client";

import { useEffect, useRef } from "react";

interface Flake {
  x: number;
  y: number;
  size: number;
  vy: number;
  vx: number;
  swayAmp: number;
  swaySpeed: number;
  phase: number;
  rotation: number;
  rotSpeed: number;
  opacity: number;
  variant: number; // 0-2: crystalline snowflakes, 3: soft distant bokeh flake
}

interface GentleSnowProps {
  /** Whether dark mode is active; adjusts flake contrast for light vs dark surfaces. */
  isDark?: boolean;
  /** Maximum number of snowflakes on wide viewports. */
  maxFlakes?: number;
}

/**
 * Pre-renders a 6-armed crystalline snowflake sprite onto an offscreen canvas
 * so each frame only needs a fast drawImage() call.
 */
function createSnowflakeSprite(
  variant: number,
  dark: boolean
): HTMLCanvasElement {
  const spriteSize = 48;
  const half = spriteSize / 2;
  const canvas = document.createElement("canvas");
  canvas.width = spriteSize;
  canvas.height = spriteSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const strokeColor = dark
    ? "rgba(255, 255, 255, 0.95)"
    : "rgba(130, 175, 228, 0.92)";
  const glowColor = dark
    ? "rgba(220, 240, 255, 0.45)"
    : "rgba(165, 200, 240, 0.35)";

  ctx.translate(half, half);

  if (variant === 3) {
    // Soft distant snow speck with feathered edge
    const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, half * 0.65);
    grad.addColorStop(0, strokeColor);
    grad.addColorStop(0.5, glowColor);
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, half * 0.65, 0, Math.PI * 2);
    ctx.fill();
    return canvas;
  }

  ctx.strokeStyle = strokeColor;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 4;

  const armLen = half * 0.78;
  const arms = 6;

  for (let i = 0; i < arms; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / arms);

    // Main crystalline spine
    ctx.lineWidth = variant === 0 ? 2.1 : 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -armLen);
    ctx.stroke();

    if (variant === 0) {
      // Classic dendrite: two pairs of angled side branches
      ctx.lineWidth = 1.6;
      const b1 = armLen * 0.45;
      const b2 = armLen * 0.74;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, -b1);
        ctx.lineTo(side * armLen * 0.28, -b1 - armLen * 0.2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, -b2);
        ctx.lineTo(side * armLen * 0.2, -b2 - armLen * 0.15);
        ctx.stroke();
      }
    } else if (variant === 1) {
      // Star crystal: V-chevron near tip + small inner diamond tick
      ctx.lineWidth = 1.6;
      const b1 = armLen * 0.56;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, -b1);
        ctx.lineTo(side * armLen * 0.25, -b1 - armLen * 0.22);
        ctx.stroke();
      }
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-armLen * 0.14, -armLen * 0.3);
      ctx.lineTo(0, -armLen * 0.38);
      ctx.lineTo(armLen * 0.14, -armLen * 0.3);
      ctx.stroke();
    } else {
      // Delicate fern-like crystal with 3 fine ticks + tiny tip fork
      ctx.lineWidth = 1.5;
      for (const frac of [0.35, 0.58, 0.78]) {
        const len = armLen * (0.28 - frac * 0.15);
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(0, -armLen * frac);
          ctx.lineTo(side * len, -armLen * frac - len * 0.85);
          ctx.stroke();
        }
      }
    }

    ctx.restore();
  }

  // Tiny hexagonal center highlight
  ctx.fillStyle = strokeColor;
  ctx.beginPath();
  ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();

  return canvas;
}

export default function GentleSnow({
  isDark = false,
  maxFlakes = 55,
}: GentleSnowProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    );
    if (reducedMotion?.matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    // Pre-build sprites for both light and dark modes
    const lightSprites = [0, 1, 2, 3].map((v) =>
      createSnowflakeSprite(v, false)
    );
    const darkSprites = [0, 1, 2, 3].map((v) =>
      createSnowflakeSprite(v, true)
    );

    const targetCount = Math.max(
      24,
      Math.min(maxFlakes, Math.round((width * height) / 28000))
    );

    const createFlake = (randomY: boolean): Flake => {
      // ~70% crystalline snowflakes with visible edges, ~30% soft distant flakes
      const isDistant = Math.random() < 0.3;
      const variant = isDistant ? 3 : Math.floor(Math.random() * 3);
      const size = isDistant
        ? 5 + Math.random() * 5
        : 11 + Math.random() * 13; // 11–24px so snowflake edges are clearly readable

      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -size,
        size,
        vy: isDistant ? 14 + Math.random() * 14 : 20 + Math.random() * 24,
        vx: -4 + Math.random() * 8,
        swayAmp: 12 + Math.random() * 20,
        swaySpeed: 0.35 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.55),
        opacity: isDistant
          ? 0.25 + Math.random() * 0.3
          : 0.4 + Math.random() * 0.45,
        variant,
      };
    };

    const flakes: Flake[] = Array.from({ length: targetCount }, () =>
      createFlake(true)
    );

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const draw = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      const sprites = isDarkRef.current ? darkSprites : lightSprites;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.vy * dt;
        f.x +=
          (f.vx + Math.sin(elapsed * f.swaySpeed + f.phase) * f.swayAmp * 0.35) *
          dt;
        f.rotation += f.rotSpeed * dt;

        if (f.y - f.size > height) {
          flakes[i] = createFlake(false);
          continue;
        }
        if (f.x - f.size > width) {
          f.x = -f.size;
        } else if (f.x + f.size < 0) {
          f.x = width + f.size;
        }

        const sprite = sprites[f.variant];
        const half = f.size / 2;

        ctx.save();
        ctx.globalAlpha = f.opacity;
        ctx.translate(f.x, f.y);
        if (f.variant !== 3) {
          ctx.rotate(f.rotation);
        }
        ctx.drawImage(sprite, -half, -half, f.size, f.size);
        ctx.restore();
      }

      rafId = requestAnimationFrame(draw);
    };

    const start = () => {
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(draw);
      }
    };

    const stop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stop();
      } else {
        start();
      }
    };

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibilityChange);
    start();

    return () => {
      stop();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [maxFlakes]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[1500] pointer-events-none select-none"
    />
  );
}
