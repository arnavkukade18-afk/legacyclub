import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Pause, Play, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react';
import { gameSound } from '../game/sound';

type GamePhase = 'ready' | 'playing' | 'paused' | 'gameover';

interface Pipe {
  x: number;
  gapY: number;
  gapH: number;
  passed: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FloatText {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
}

interface GameWorld {
  width: number;
  height: number;
  groundH: number;
  phase: GamePhase;
  botX: number;
  botY: number;
  botVy: number;
  botAngle: number;
  botR: number;
  wingKick: number;
  blinkTimer: number;
  blinking: boolean;
  pipes: Pipe[];
  particles: Particle[];
  floatTexts: FloatText[];
  score: number;
  best: number;
  isNewBest: boolean;
  spawnDist: number;
  scrollX: number;
  time: number;
  shake: number;
  flash: number;
  hitAt: number;
}

const BEST_SCORE_KEY = 'legacyclub_flappy_high_score';
const LOGICAL_H = 600;
const GROUND_H = 74;
const BOT_RADIUS = 20;
const PIPE_WIDTH = 68;
const GRAVITY = 1480;
const FLAP_VY = -435;
const MAX_FALL_VY = 680;
const BASE_SPEED = 220;
const MAX_SPEED = 320;
const BASE_GAP = 166;
const MIN_GAP = 128;
const PIPE_SPACING = 285;

function loadBestScore(): number {
  try {
    const raw = localStorage.getItem(BEST_SCORE_KEY);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(value: number) {
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(Math.floor(value)));
  } catch {
    // Ignore storage quota errors
  }
}

function getMedal(score: number): { label: string; color: string } | null {
  if (score >= 40) return { label: 'Legend', color: '#A3E635' };
  if (score >= 25) return { label: 'Gold', color: '#FACC15' };
  if (score >= 12) return { label: 'Silver', color: '#CBD5E1' };
  if (score >= 5) return { label: 'Bronze', color: '#D97706' };
  return null;
}

function createInitialWorld(width: number, best: number): GameWorld {
  const playH = LOGICAL_H - GROUND_H;
  return {
    width,
    height: LOGICAL_H,
    groundH: GROUND_H,
    phase: 'ready',
    botX: Math.round(Math.max(108, Math.min(200, width * 0.28))),
    botY: Math.round(playH * 0.46),
    botVy: 0,
    botAngle: 0,
    botR: BOT_RADIUS,
    wingKick: 0,
    blinkTimer: 2.2,
    blinking: false,
    pipes: [],
    particles: [],
    floatTexts: [],
    score: 0,
    best,
    isNewBest: false,
    spawnDist: 170,
    scrollX: 0,
    time: 0,
    shake: 0,
    flash: 0,
    hitAt: 0,
  };
}

export function GamePage() {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<GameWorld>(createInitialWorld(800, loadBestScore()));
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const [phase, setPhase] = useState<GamePhase>('ready');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => loadBestScore());
  const [isNewBest, setIsNewBest] = useState(false);
  const [muted, setMuted] = useState(gameSound.muted);

  const spawnFlapParticles = useCallback((w: GameWorld) => {
    for (let i = 0; i < 6; i++) {
      const spread = (Math.random() - 0.5) * 0.8;
      const speed = 70 + Math.random() * 90;
      w.particles.push({
        x: w.botX - w.botR * 0.65,
        y: w.botY + w.botR * 0.2 + (Math.random() - 0.5) * 8,
        vx: -speed * Math.cos(spread) - 45,
        vy: speed * 0.85 + Math.random() * 45,
        size: 3 + Math.random() * 3.5,
        life: 0,
        maxLife: 0.28 + Math.random() * 0.16,
        color: i % 2 === 0 ? '#A3E635' : '#CBD5E1',
      });
    }
  }, []);

  const spawnScoreParticles = useCallback((w: GameWorld, x: number, y: number) => {
    for (let i = 0; i < 10; i++) {
      const ang = (Math.PI * 2 * i) / 10 + (Math.random() - 0.5) * 0.3;
      const spd = 65 + Math.random() * 95;
      w.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2.5 + Math.random() * 3,
        life: 0,
        maxLife: 0.38 + Math.random() * 0.18,
        color: i % 3 === 0 ? '#FFFFFF' : '#A3E635',
      });
    }
  }, []);

  const spawnCrashParticles = useCallback((w: GameWorld) => {
    for (let i = 0; i < 16; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 190;
      w.particles.push({
        x: w.botX,
        y: w.botY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: 3 + Math.random() * 4.5,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.28,
        color: i % 3 === 0 ? '#F87171' : i % 2 === 0 ? '#A3E635' : '#94A3B8',
      });
    }
  }, []);

  const triggerGameOver = useCallback(
    (w: GameWorld) => {
      if (w.phase === 'gameover') return;
      w.phase = 'gameover';
      w.hitAt = performance.now();
      w.shake = 12;
      w.flash = 0.55;
      spawnCrashParticles(w);
      gameSound.playHit();
      window.setTimeout(() => gameSound.playGameOver(), 120);

      if (w.score > w.best) {
        w.best = w.score;
        w.isNewBest = true;
        saveBestScore(w.best);
        setBest(w.best);
        setIsNewBest(true);
      } else {
        setIsNewBest(false);
      }
      setScore(w.score);
      setPhase('gameover');
    },
    [spawnCrashParticles]
  );

  const resetGame = useCallback((autoStart = false) => {
    gameSound.unlock();
    const w = worldRef.current;
    const fresh = createInitialWorld(w.width, w.best);
    if (autoStart) {
      fresh.phase = 'playing';
      fresh.botVy = FLAP_VY;
      fresh.wingKick = 1;
      spawnFlapParticles(fresh);
      gameSound.playJump();
    }
    worldRef.current = fresh;
    setScore(0);
    setIsNewBest(false);
    setPhase(fresh.phase);
  }, [spawnFlapParticles]);

  const handleFlap = useCallback(() => {
    gameSound.unlock();
    const w = worldRef.current;
    if (w.phase === 'paused') return;

    if (w.phase === 'gameover') {
      // Short cooldown prevents an accidental tap during a crash from skipping the summary
      if (performance.now() - w.hitAt < 380) return;
      resetGame(true);
      return;
    }

    if (w.phase === 'ready') {
      w.phase = 'playing';
      setPhase('playing');
    }

    w.botVy = FLAP_VY;
    w.wingKick = 1;
    spawnFlapParticles(w);
    gameSound.playJump();
  }, [resetGame, spawnFlapParticles]);

  const togglePause = useCallback(() => {
    const w = worldRef.current;
    if (w.phase === 'playing') {
      w.phase = 'paused';
      setPhase('paused');
    } else if (w.phase === 'paused') {
      w.phase = 'playing';
      lastTimeRef.current = performance.now();
      setPhase('playing');
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    gameSound.unlock();
    setMuted(gameSound.toggleMute());
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (!e.repeat) handleFlap();
      } else if (e.code === 'KeyP') {
        e.preventDefault();
        togglePause();
      } else if (e.code === 'KeyM') {
        e.preventDefault();
        handleToggleMute();
      } else if (e.code === 'Enter') {
        const w = worldRef.current;
        if (w.phase === 'ready' || w.phase === 'gameover') {
          e.preventDefault();
          handleFlap();
        } else if (w.phase === 'paused') {
          e.preventDefault();
          togglePause();
        }
      }
    };

    const onVisibility = () => {
      if (document.hidden && worldRef.current.phase === 'playing') {
        worldRef.current.phase = 'paused';
        setPhase('paused');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [handleFlap, handleToggleMute, togglePause]);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = wrapper.getBoundingClientRect();
      const cssW = Math.max(320, rect.width);
      const cssH = Math.max(360, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);

      const logicalW = (cssW / cssH) * LOGICAL_H;
      const w = worldRef.current;
      w.width = logicalW;
      w.height = LOGICAL_H;
      w.botX = Math.round(Math.max(94, Math.min(220, logicalW * 0.27)));
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrapper);

    const drawSkyAndParallax = (w: GameWorld) => {
      const playH = w.height - w.groundH;

      // Calm obsidian sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, playH);
      sky.addColorStop(0, '#070A0F');
      sky.addColorStop(0.58, '#0B1017');
      sky.addColorStop(1, '#111824');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w.width, playH);

      // Subtle architectural grid
      const gridSize = 48;
      const gridOffsetX = -(w.scrollX * 0.16) % gridSize;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.045)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = gridOffsetX; x < w.width + gridSize; x += gridSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, playH);
      }
      for (let y = 0; y < playH; y += gridSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(w.width, y);
      }
      ctx.stroke();

      // Distant skyline silhouettes (far layer)
      const farStep = 96;
      const farShift = -(w.scrollX * 0.12) % farStep;
      ctx.fillStyle = '#0D131C';
      for (let i = -1; i * farStep + farShift < w.width + farStep; i++) {
        const idx = Math.floor((w.scrollX * 0.12) / farStep) + i;
        const hash = Math.abs(Math.sin(idx * 12.9898) * 43758.5453) % 1;
        const bh = 68 + hash * 125;
        const bx = i * farStep + farShift;
        ctx.fillRect(bx, playH - bh, farStep - 10, bh);
      }

      // Near skyline silhouettes (mid layer)
      const nearStep = 74;
      const nearShift = -(w.scrollX * 0.25) % nearStep;
      ctx.fillStyle = '#111925';
      for (let i = -1; i * nearStep + nearShift < w.width + nearStep; i++) {
        const idx = Math.floor((w.scrollX * 0.25) / nearStep) + i;
        const hash = Math.abs(Math.sin(idx * 78.233) * 19283.12) % 1;
        const bh = 40 + hash * 86;
        const bx = i * nearStep + nearShift;
        ctx.fillRect(bx, playH - bh, nearStep - 12, bh);

        // Occasional subtle lit window dots
        if (hash > 0.55) {
          ctx.fillStyle = 'rgba(163, 230, 53, 0.14)';
          ctx.fillRect(bx + 12, playH - bh + 16, 4, 4);
          ctx.fillRect(bx + 26, playH - bh + 16, 4, 4);
          if (bh > 80) {
            ctx.fillRect(bx + 12, playH - bh + 30, 4, 4);
          }
          ctx.fillStyle = '#111925';
        }
      }

      // Soft horizon line
      const glow = ctx.createLinearGradient(0, playH - 36, 0, playH);
      glow.addColorStop(0, 'rgba(163, 230, 53, 0)');
      glow.addColorStop(1, 'rgba(163, 230, 53, 0.055)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, playH - 36, w.width, 36);
    };

    const drawPipes = (w: GameWorld) => {
      const playH = w.height - w.groundH;
      const capH = 22;
      const capOver = 5;

      for (const p of w.pipes) {
        const topBottom = p.gapY - p.gapH / 2;
        const botTop = p.gapY + p.gapH / 2;

        // Top pipe shaft
        if (topBottom > 0) {
          const gradTop = ctx.createLinearGradient(p.x, 0, p.x + PIPE_WIDTH, 0);
          gradTop.addColorStop(0, '#18212E');
          gradTop.addColorStop(0.28, '#233041');
          gradTop.addColorStop(0.75, '#17202C');
          gradTop.addColorStop(1, '#101721');
          ctx.fillStyle = gradTop;
          ctx.fillRect(p.x, 0, PIPE_WIDTH, topBottom);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(p.x, -2, PIPE_WIDTH, topBottom + 2);

          // Top pipe cap with lime rim
          const capY = topBottom - capH;
          ctx.fillStyle = '#1D2735';
          ctx.fillRect(p.x - capOver, capY, PIPE_WIDTH + capOver * 2, capH);
          ctx.strokeStyle = 'rgba(163, 230, 53, 0.65)';
          ctx.lineWidth = 2;
          ctx.strokeRect(p.x - capOver, capY, PIPE_WIDTH + capOver * 2, capH);

          // Crisp lime bottom accent strip
          ctx.fillStyle = '#A3E635';
          ctx.fillRect(p.x - capOver + 2, topBottom - 4, PIPE_WIDTH + capOver * 2 - 4, 3);
        }

        // Bottom pipe shaft
        const botH = playH - botTop;
        if (botH > 0) {
          const gradBot = ctx.createLinearGradient(p.x, 0, p.x + PIPE_WIDTH, 0);
          gradBot.addColorStop(0, '#18212E');
          gradBot.addColorStop(0.28, '#233041');
          gradBot.addColorStop(0.75, '#17202C');
          gradBot.addColorStop(1, '#101721');
          ctx.fillStyle = gradBot;
          ctx.fillRect(p.x, botTop, PIPE_WIDTH, botH);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(p.x, botTop, PIPE_WIDTH, botH + 2);

          // Bottom pipe cap with lime rim
          ctx.fillStyle = '#1D2735';
          ctx.fillRect(p.x - capOver, botTop, PIPE_WIDTH + capOver * 2, capH);
          ctx.strokeStyle = 'rgba(163, 230, 53, 0.65)';
          ctx.lineWidth = 2;
          ctx.strokeRect(p.x - capOver, botTop, PIPE_WIDTH + capOver * 2, capH);

          // Crisp lime top accent strip
          ctx.fillStyle = '#A3E635';
          ctx.fillRect(p.x - capOver + 2, botTop + 1, PIPE_WIDTH + capOver * 2 - 4, 3);
        }

        // Subtle center guide marker before passing
        if (!p.passed) {
          ctx.fillStyle = 'rgba(163, 230, 53, 0.22)';
          ctx.beginPath();
          ctx.arc(p.x + PIPE_WIDTH / 2, p.gapY, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const drawGround = (w: GameWorld) => {
      const y = w.height - w.groundH;
      ctx.fillStyle = '#0B0F15';
      ctx.fillRect(0, y, w.width, w.groundH);

      // Subtle chevron strip
      const stripeW = 36;
      const offset = -(w.scrollX % stripeW);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
      for (let x = offset - stripeW; x < w.width + stripeW; x += stripeW) {
        ctx.beginPath();
        ctx.moveTo(x, y + 6);
        ctx.lineTo(x + 14, y + 6);
        ctx.lineTo(x + 4, y + 18);
        ctx.lineTo(x - 10, y + 18);
        ctx.closePath();
        ctx.fill();
      }

      // Ground lime top edge
      ctx.fillStyle = '#A3E635';
      ctx.fillRect(0, y, w.width, 2.5);
      ctx.fillStyle = 'rgba(163, 230, 53, 0.14)';
      ctx.fillRect(0, y + 2.5, w.width, 4);
    };

    const drawParticles = (w: GameWorld) => {
      for (const p of w.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const drawMascot = (w: GameWorld) => {
      ctx.save();
      ctx.translate(w.botX, w.botY);
      ctx.rotate(w.botAngle);

      const r = w.botR;

      // Soft outer glow
      const halo = ctx.createRadialGradient(0, 0, r * 0.65, 0, 0, r * 1.65);
      halo.addColorStop(0, w.phase === 'gameover' ? 'rgba(248,113,113,0.22)' : 'rgba(163,230,53,0.22)');
      halo.addColorStop(1, 'rgba(163,230,53,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.65, 0, Math.PI * 2);
      ctx.fill();

      // Tiny antenna on top
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -r + 1);
      ctx.lineTo(-2, -r - 7);
      ctx.stroke();
      ctx.fillStyle = w.phase === 'gameover' ? '#F87171' : '#A3E635';
      ctx.beginPath();
      ctx.arc(-2, -r - 8, 3, 0, Math.PI * 2);
      ctx.fill();

      // Side flap wing / thruster fin
      const wingAngle = -0.3 + w.wingKick * 0.9;
      ctx.save();
      ctx.translate(-r * 0.55, 2);
      ctx.rotate(wingAngle);
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = '#A3E635';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-10, -4, 13, 8, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Circular obsidian mascot body
      const bodyGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r);
      bodyGrad.addColorStop(0, '#222D3D');
      bodyGrad.addColorStop(0.7, '#11161F');
      bodyGrad.addColorStop(1, '#090D12');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Lime ring border
      ctx.strokeStyle = w.phase === 'gameover' ? '#F87171' : '#A3E635';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Dark glass eye visor
      ctx.fillStyle = '#06080B';
      ctx.beginPath();
      ctx.roundRect(-7, -8, 22, 14, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Eyes
      if (w.phase === 'gameover') {
        // X eyes when crashed
        ctx.strokeStyle = '#F87171';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        const drawX = (cx: number, cy: number) => {
          ctx.beginPath();
          ctx.moveTo(cx - 2.6, cy - 2.6);
          ctx.lineTo(cx + 2.6, cy + 2.6);
          ctx.moveTo(cx + 2.6, cy - 2.6);
          ctx.lineTo(cx - 2.6, cy + 2.6);
          ctx.stroke();
        };
        drawX(-0.5, -1);
        drawX(9.5, -1);
      } else if (w.blinking) {
        // Blink line eyes
        ctx.strokeStyle = '#A3E635';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-3.5, -1);
        ctx.lineTo(2.5, -1);
        ctx.moveTo(6.5, -1);
        ctx.lineTo(12.5, -1);
        ctx.stroke();
      } else {
        // Expressive animated lime eyes
        const eyeH = w.botVy < -140 ? 7.4 : w.botVy > 320 ? 4.8 : 6.2;
        const eyeY = w.botVy < -140 ? -1.8 : w.botVy > 320 ? 0.2 : -1;
        ctx.fillStyle = '#A3E635';
        ctx.beginPath();
        ctx.ellipse(-0.5, eyeY, 2.8, eyeH / 2, 0, 0, Math.PI * 2);
        ctx.ellipse(9.5, eyeY, 2.8, eyeH / 2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Crisp white specular glint
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.arc(0.3, eyeY - 1.2, 1, 0, Math.PI * 2);
        ctx.arc(10.3, eyeY - 1.2, 1, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    const drawFloatTexts = (w: GameWorld) => {
      for (const ft of w.floatTexts) {
        const alpha = Math.max(0, 1 - ft.life / ft.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '700 20px "Space Grotesk", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }
    };

    const drawScoreOverlay = (w: GameWorld) => {
      if (w.phase !== 'playing' && w.phase !== 'paused') return;
      ctx.save();
      ctx.font = '700 48px "Space Grotesk", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillText(String(w.score), w.width / 2 + 2, 74);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(String(w.score), w.width / 2, 72);
      ctx.restore();
    };

    const step = (now: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = now;
      const dt = Math.min(0.05, Math.max(0, (now - lastTimeRef.current) / 1000));
      lastTimeRef.current = now;

      const w = worldRef.current;
      const playH = w.height - w.groundH;

      // Update blinking in non-paused states
      if (w.phase !== 'paused' && w.phase !== 'gameover') {
        w.blinkTimer -= dt;
        if (w.blinkTimer <= 0) {
          if (w.blinking) {
            w.blinking = false;
            w.blinkTimer = 2.0 + Math.random() * 2.4;
          } else {
            w.blinking = true;
            w.blinkTimer = 0.13;
          }
        }
      }

      if (w.phase === 'ready') {
        w.time += dt;
        w.scrollX += 82 * dt;
        w.botY = playH * 0.45 + Math.sin(w.time * 3.1) * 11;
        w.botAngle = Math.sin(w.time * 3.1) * 0.08;
        w.wingKick = Math.max(0, w.wingKick - dt * 4);
      } else if (w.phase === 'playing') {
        w.time += dt;
        const speed = Math.min(MAX_SPEED, BASE_SPEED + Math.floor(w.score / 5) * 10);
        const gapH = Math.max(MIN_GAP, BASE_GAP - Math.floor(w.score / 4) * 4);

        w.scrollX += speed * dt;
        w.botVy = Math.min(MAX_FALL_VY, w.botVy + GRAVITY * dt);
        w.botY += w.botVy * dt;
        w.wingKick = Math.max(0, w.wingKick - dt * 6);

        const targetAngle = Math.max(-0.46, Math.min(1.08, w.botVy / 430));
        w.botAngle += (targetAngle - w.botAngle) * Math.min(1, dt * 12);

        // Spawn pipes
        w.spawnDist -= speed * dt;
        if (w.spawnDist <= 0) {
          const margin = 84;
          const minY = margin + gapH / 2;
          const maxY = playH - margin - gapH / 2;
          const gapY = minY + Math.random() * Math.max(12, maxY - minY);
          w.pipes.push({
            x: w.width + 24,
            gapY,
            gapH,
            passed: false,
          });
          w.spawnDist = PIPE_SPACING;
        }

        // Move pipes & check score / collision
        const hitR = w.botR * 0.78;
        for (const p of w.pipes) {
          p.x -= speed * dt;

          if (!p.passed && p.x + PIPE_WIDTH < w.botX) {
            p.passed = true;
            w.score += 1;
            setScore(w.score);
            spawnScoreParticles(w, w.botX + 18, w.botY - 6);
            w.floatTexts.push({
              x: w.botX + 10,
              y: w.botY - 30,
              vy: -55,
              life: 0,
              maxLife: 0.65,
              text: '+1',
              color: '#A3E635',
            });
            if (w.score % 10 === 0) {
              gameSound.playLevelUp();
            } else {
              gameSound.playGem(w.score % 8);
            }
          }

          // Circle vs pipe AABB collision
          const inPipeX = w.botX + hitR > p.x && w.botX - hitR < p.x + PIPE_WIDTH;
          if (inPipeX) {
            const topBottom = p.gapY - p.gapH / 2;
            const botTop = p.gapY + p.gapH / 2;
            if (w.botY - hitR < topBottom || w.botY + hitR > botTop) {
              triggerGameOver(w);
              break;
            }
          }
        }
        w.pipes = w.pipes.filter((p) => p.x + PIPE_WIDTH > -40);

        // Ceiling clamp / floor crash
        if (w.botY - hitR < 0) {
          w.botY = hitR;
          if (w.botVy < 0) w.botVy = 0;
        }
        if (w.botY + w.botR >= playH) {
          w.botY = playH - w.botR;
          triggerGameOver(w);
        }
      } else if (w.phase === 'gameover') {
        if (w.botY + w.botR < playH) {
          w.botVy = Math.min(MAX_FALL_VY, w.botVy + GRAVITY * 0.9 * dt);
          w.botY = Math.min(playH - w.botR, w.botY + w.botVy * dt);
          w.botAngle = Math.min(1.28, w.botAngle + dt * 4.5);
        }
      }

      // Particles & float text update (skip while paused)
      if (w.phase !== 'paused') {
        for (const p of w.particles) {
          p.life += dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 260 * dt;
        }
        w.particles = w.particles.filter((p) => p.life < p.maxLife);

        for (const ft of w.floatTexts) {
          ft.life += dt;
          ft.y += ft.vy * dt;
        }
        w.floatTexts = w.floatTexts.filter((ft) => ft.life < ft.maxLife);

        w.shake = Math.max(0, w.shake - dt * 32);
        w.flash = Math.max(0, w.flash - dt * 2.2);
      }

      // Render scaled cleanly to DPR canvas
      const scaleX = canvas.width / w.width;
      const scaleY = canvas.height / w.height;
      ctx.save();
      ctx.scale(scaleX, scaleY);

      if (w.shake > 0.1) {
        const sx = (Math.random() - 0.5) * w.shake;
        const sy = (Math.random() - 0.5) * w.shake;
        ctx.translate(sx, sy);
      }

      drawSkyAndParallax(w);
      drawPipes(w);
      drawGround(w);
      drawParticles(w);
      drawMascot(w);
      drawFloatTexts(w);
      drawScoreOverlay(w);

      if (w.flash > 0.01) {
        ctx.fillStyle = `rgba(255,255,255,${w.flash * 0.45})`;
        ctx.fillRect(0, 0, w.width, w.height);
      }

      ctx.restore();
      rafRef.current = requestAnimationFrame(step);
    };

    lastTimeRef.current = performance.now();
    rafRef.current = requestAnimationFrame(step);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      ro.disconnect();
    };
  }, [spawnScoreParticles, triggerGameOver]);

  const medal = getMedal(score);

  return (
    <div className="min-h-screen bg-[#070A0F] text-slate-100 flex flex-col select-none">
      {/* Slim minimalist game bar */}
      <header className="h-14 border-b border-white/[0.08] bg-[#0B0F16]/90 backdrop-blur px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Home</span>
        </Link>

        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#A3E635]" />
          <span className="font-display font-semibold tracking-wide text-sm sm:text-base text-white">
            FLAPPY BOT
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-white/[0.08] bg-white/[0.03] text-xs font-medium text-slate-300">
            <Trophy className="w-3.5 h-3.5 text-[#A3E635]" />
            <span>{best}</span>
          </div>

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            className="w-8 h-8 rounded-md border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] flex items-center justify-center text-slate-300 hover:text-white transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {(phase === 'playing' || phase === 'paused') && (
            <button
              type="button"
              onClick={togglePause}
              aria-label={phase === 'paused' ? 'Resume game' : 'Pause game'}
              className="w-8 h-8 rounded-md border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] flex items-center justify-center text-slate-300 hover:text-white transition-colors"
            >
              {phase === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
          )}
        </div>
      </header>

      {/* Full-height 2D Canvas Stage */}
      <main className="flex-1 flex flex-col items-center justify-center p-3 sm:p-6">
        <div
          ref={wrapperRef}
          className="relative w-full max-w-4xl h-[calc(100vh-112px)] min-h-[420px] max-h-[680px] rounded-xl overflow-hidden border border-white/[0.1] bg-[#070A0F] shadow-2xl"
        >
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              e.preventDefault();
              handleFlap();
            }}
            className="w-full h-full block touch-none cursor-pointer"
          />

          {/* Ready Overlay */}
          {phase === 'ready' && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between py-12 px-6 text-center">
              <div>
                <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white">
                  Flappy <span className="text-[#A3E635]">Bot</span>
                </h1>
                <p className="mt-2 text-sm text-slate-400">
                  Tap, click, or press Space to fly through the gates
                </p>
              </div>

              <div className="pointer-events-auto flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleFlap()}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#A3E635] hover:bg-[#b5ee52] text-[#070A0F] font-semibold px-7 py-3 text-sm transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Play Game
                </button>
                <span className="text-xs text-slate-500">
                  Space / ↑ / W to flap · P to pause · M to mute
                </span>
              </div>
            </div>
          )}

          {/* Paused Overlay */}
          {phase === 'paused' && (
            <div className="absolute inset-0 bg-[#070A0F]/70 backdrop-blur-xs flex items-center justify-center p-6">
              <div className="w-full max-w-xs rounded-xl border border-white/[0.12] bg-[#0E131B] p-6 text-center">
                <h2 className="font-display text-2xl font-bold text-white">Paused</h2>
                <p className="mt-1 text-sm text-slate-400">Score: {score}</p>
                <div className="mt-6 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={togglePause}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] hover:bg-[#b5ee52] text-[#070A0F] font-semibold py-2.5 text-sm transition-colors cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Resume
                  </button>
                  <button
                    type="button"
                    onClick={() => resetGame(true)}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 font-medium py-2.5 text-sm transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Restart
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Game Over Overlay */}
          {phase === 'gameover' && (
            <div className="absolute inset-0 bg-[#070A0F]/65 backdrop-blur-xs flex items-center justify-center p-6">
              <div className="w-full max-w-sm rounded-xl border border-white/[0.12] bg-[#0E131B] p-6 text-center shadow-2xl">
                <div className="flex items-center justify-center gap-2">
                  <h2 className="font-display text-2xl font-bold text-white">Game Over</h2>
                  {isNewBest && (
                    <span className="px-2 py-0.5 rounded bg-[#A3E635]/15 border border-[#A3E635]/40 text-[11px] font-semibold text-[#A3E635]">
                      NEW BEST
                    </span>
                  )}
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-white/[0.08] bg-[#090D13] p-3.5">
                    <div className="text-[11px] uppercase tracking-wider text-slate-400">Score</div>
                    <div className="mt-1 font-display text-3xl font-bold text-white">{score}</div>
                  </div>
                  <div className="rounded-lg border border-white/[0.08] bg-[#090D13] p-3.5">
                    <div className="text-[11px] uppercase tracking-wider text-slate-400">Best</div>
                    <div className="mt-1 font-display text-3xl font-bold text-[#A3E635]">{best}</div>
                  </div>
                </div>

                {medal && (
                  <div className="mt-3 text-xs text-slate-300">
                    Rank:{' '}
                    <span className="font-semibold" style={{ color: medal.color }}>
                      {medal.label}
                    </span>
                  </div>
                )}

                <div className="mt-6 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => resetGame(true)}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] hover:bg-[#b5ee52] text-[#070A0F] font-semibold py-2.5 text-sm transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Play Again
                  </button>
                  <Link
                    to="/"
                    className="w-full inline-flex items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.07] text-slate-300 hover:text-white font-medium py-2.5 text-sm transition-colors"
                  >
                    Back to Legacy Club
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
export default GamePage;
