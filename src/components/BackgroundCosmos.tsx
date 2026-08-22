import React, { useEffect, useRef } from 'react';
import { ConnectionStatus, ThemeColor } from '../types';

interface BackgroundCosmosProps {
  status: ConnectionStatus;
  themeColor: ThemeColor;
  activeIntensity: number; // 0 to 1 based on audio/activity
}

export const BackgroundCosmos: React.FC<BackgroundCosmosProps> = ({
  status,
  themeColor,
  activeIntensity,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    // Particle Star & Dust Data
    const stars: {
      x: number;
      y: number;
      size: number;
      opacity: number;
      twinkleSpeed: number;
      twinklePhase: number;
      color: string;
      vx: number;
      vy: number;
    }[] = [];

    const starCount = Math.floor(Math.min(width, 1400) / 12);
    const starColors = ['#ffffff', '#3DA9FC', '#FF4FD8', '#8A5CFF', '#93c5fd'];

    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 1.8 + 0.5,
        opacity: Math.random() * 0.7 + 0.2,
        twinkleSpeed: Math.random() * 0.02 + 0.008,
        twinklePhase: Math.random() * Math.PI * 2,
        color: starColors[Math.floor(Math.random() * starColors.length)],
        vx: (Math.random() - 0.5) * 0.15,
        vy: (Math.random() - 0.5) * 0.15,
      });
    }

    // Constellation lines distance threshold
    const maxLinkDist = 110;

    let time = 0;
    const render = () => {
      time += 0.01 + activeIntensity * 0.02;
      ctx.clearRect(0, 0, width, height);

      // Deep space gradient
      const bgGrad = ctx.createRadialGradient(
        width / 2,
        height / 2,
        100,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.75
      );
      bgGrad.addColorStop(0, '#0a0f2c');
      bgGrad.addColorStop(0.5, '#050816');
      bgGrad.addColorStop(1, '#02040a');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle dynamic Aurora Blobs
      const auroraPulse = 1 + activeIntensity * 0.4;
      const pinkX = width * 0.3 + Math.sin(time * 0.7) * 100;
      const pinkY = height * 0.4 + Math.cos(time * 0.5) * 80;
      const pinkGrad = ctx.createRadialGradient(pinkX, pinkY, 0, pinkX, pinkY, 380 * auroraPulse);
      pinkGrad.addColorStop(0, 'rgba(255, 79, 216, 0.14)');
      pinkGrad.addColorStop(0.5, 'rgba(255, 79, 216, 0.04)');
      pinkGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = pinkGrad;
      ctx.fillRect(0, 0, width, height);

      const cyanX = width * 0.7 + Math.cos(time * 0.6) * 120;
      const cyanY = height * 0.55 + Math.sin(time * 0.8) * 90;
      const cyanGrad = ctx.createRadialGradient(cyanX, cyanY, 0, cyanX, cyanY, 420 * auroraPulse);
      cyanGrad.addColorStop(0, 'rgba(61, 169, 252, 0.14)');
      cyanGrad.addColorStop(0.5, 'rgba(61, 169, 252, 0.03)');
      cyanGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = cyanGrad;
      ctx.fillRect(0, 0, width, height);

      const purpleX = width * 0.5 + Math.sin(time * 0.4) * 60;
      const purpleY = height * 0.25 + Math.cos(time * 0.4) * 60;
      const purpleGrad = ctx.createRadialGradient(purpleX, purpleY, 0, purpleX, purpleY, 350 * auroraPulse);
      purpleGrad.addColorStop(0, 'rgba(138, 92, 255, 0.16)');
      purpleGrad.addColorStop(0.6, 'rgba(138, 92, 255, 0.04)');
      purpleGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = purpleGrad;
      ctx.fillRect(0, 0, width, height);

      // Render Constellation Link Lines (Subtle)
      ctx.lineWidth = 0.5;
      for (let i = 0; i < stars.length; i++) {
        for (let j = i + 1; j < stars.length; j++) {
          const dx = stars[i].x - stars[j].x;
          const dy = stars[i].y - stars[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < maxLinkDist) {
            const alpha = (1 - dist / maxLinkDist) * 0.15 * (1 + activeIntensity * 0.5);
            ctx.strokeStyle = `rgba(138, 92, 255, ${alpha})`;
            ctx.beginPath();
            ctx.moveTo(stars[i].x, stars[i].y);
            ctx.lineTo(stars[j].x, stars[j].y);
            ctx.stroke();
          }
        }
      }

      // Render Stars with Twinkle
      stars.forEach((star) => {
        star.x += star.vx * (1 + activeIntensity);
        star.y += star.vy * (1 + activeIntensity);

        // Wrap around borders
        if (star.x < 0) star.x = width;
        if (star.x > width) star.x = 0;
        if (star.y < 0) star.y = height;
        if (star.y > height) star.y = 0;

        star.twinklePhase += star.twinkleSpeed;
        const currentOpacity =
          star.opacity * (0.6 + 0.4 * Math.sin(star.twinklePhase)) * (1 + activeIntensity * 0.3);

        ctx.fillStyle = star.color;
        ctx.globalAlpha = Math.min(Math.max(currentOpacity, 0), 1);
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.globalAlpha = 1.0;

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [activeIntensity, themeColor]);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      <canvas ref={canvasRef} className="w-full h-full block" />
      {/* Subtle futuristic scanline/noise mesh */}
      <div className="absolute inset-0 bg-[radial-gradient(#3da9fc_0.6px,transparent_0.6px)] [background-size:32px_32px] opacity-15" />
    </div>
  );
};
