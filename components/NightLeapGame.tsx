"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { shortenAddress } from "@/lib/solana-wallet";

interface NightLeapGameProps {
  wallet: string;
  onClose?: () => void;
  fullPage?: boolean;
}

const POSTER_URL = "/game/pepekong-poster.jpg";
const CHARACTER_URL = "/game/pepekong-character.png";
const BG_URLS = [
  "/game/kong-bg-178.jpg",
  "/game/kong-bg-718.jpg",
  "/game/kong-bg-877.jpg",
  "/game/kong-bg-295.jpg",
  "/game/kong-bg-915.jpg",
  "/game/kong-bg-360.jpg",
];

const BASS = [45, 41, 48, 43];
const BASS_OFFSET = [0, 0, 0, 12, 0, 0, 7, 0];
const MELODY = [
  12, -1, 15, -1, 19, -1, 15, 12, 12, -1, 16, -1, 19, -1, 16, 12, 12, -1, 16,
  -1, 19, -1, 24, 19, 19, -1, 16, -1, 12, -1, 16, -1,
];
const ARP = [0, 7, 12, 7];

function midiToFreq(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12);
}

export function NightLeapGame({
  wallet,
  onClose,
  fullPage = false,
}: NightLeapGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [menuState, setMenuState] = useState<{
    visible: boolean;
    title: string;
    desc: string;
    buttonLabel: string;
    isNewBest: boolean;
  }>({
    visible: true,
    title: "NIGHT LEAP",
    desc: "Run across rooftops, collect coins, avoid flying drones and survive five increasingly difficult levels!",
    buttonLabel: "START GAME",
    isNewBest: false,
  });
  const [hud, setHud] = useState({ score: 0, level: 1, lives: 3 });
  const [bestScore, setBestScore] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const controlsRef = useRef<{
    startGame: () => void;
    toggleSound: () => void;
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const bestKey = `nightleap.best.${wallet || "gold"}`;
    const getStoredBest = () => {
      try {
        const val = Number(localStorage.getItem(bestKey));
        return Number.isFinite(val) && val > 0 ? val : 0;
      } catch {
        return 0;
      }
    };
    const saveStoredBest = (nextVal: number) => {
      try {
        localStorage.setItem(bestKey, String(nextVal));
      } catch {
        // ignore storage errors
      }
    };

    let best = getStoredBest();
    setBestScore(best);

    // --- Web Audio Synthesizer & Music ---
    let soundOn = true;
    let audioCtx: AudioContext | null = null;
    let masterGain: GainNode | null = null;
    let musicGain: GainNode | null = null;
    let noiseBuffer: AudioBuffer | null = null;

    const getAudioContext = (): AudioContext | null => {
      try {
        if (!audioCtx) {
          const AudioClass =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext })
              .webkitAudioContext;
          if (!AudioClass) return null;
          audioCtx = new AudioClass();
          masterGain = audioCtx.createGain();
          masterGain.gain.value = soundOn ? 1 : 0;
          masterGain.connect(audioCtx.destination);
          musicGain = audioCtx.createGain();
          musicGain.gain.value = 0.55;
          musicGain.connect(masterGain);
        }
        if (audioCtx.state === "suspended") {
          void audioCtx.resume();
        }
        return audioCtx;
      } catch {
        return null;
      }
    };

    const playTone = (
      ac: AudioContext,
      dest: AudioNode,
      freq: number,
      start: number,
      duration: number,
      type: OscillatorType,
      gainVal: number,
      freqEnd?: number
    ) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (freqEnd) {
        osc.frequency.exponentialRampToValueAtTime(freqEnd, start + duration);
      }
      gain.gain.setValueAtTime(gainVal, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain).connect(dest);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    };

    const playNoise = (
      ac: AudioContext,
      dest: AudioNode,
      start: number,
      duration: number,
      gainVal: number,
      filterFreq: number
    ) => {
      if (!noiseBuffer) {
        noiseBuffer = ac.createBuffer(
          1,
          Math.floor(ac.sampleRate * 0.4),
          ac.sampleRate
        );
        const channel = noiseBuffer.getChannelData(0);
        for (let i = 0; i < channel.length; i++) {
          channel[i] = Math.random() * 2 - 1;
        }
      }
      const src = ac.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = ac.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = filterFreq;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(gainVal, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      src.connect(filter).connect(gain).connect(dest);
      src.start(start);
      src.stop(start + duration);
    };

    const playKick = (ac: AudioContext, dest: AudioNode, start: number) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(150, start);
      osc.frequency.exponentialRampToValueAtTime(45, start + 0.12);
      gain.gain.setValueAtTime(0.4, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
      osc.connect(gain).connect(dest);
      osc.start(start);
      osc.stop(start + 0.2);
    };

    const playSfx = (
      freq: number,
      duration: number,
      type: OscillatorType = "square",
      gain = 0.08,
      freqEnd?: number
    ) => {
      const ac = getAudioContext();
      if (!ac || !masterGain) return;
      playTone(ac, masterGain, freq, ac.currentTime, duration, type, gain, freqEnd);
    };

    const SFX = {
      jump: () => playSfx(300, 0.15, "square", 0.06, 600),
      jump2: () => playSfx(450, 0.15, "square", 0.06, 900),
      coin: () => {
        playSfx(988, 0.08, "square", 0.05);
        window.setTimeout(() => playSfx(1319, 0.15, "square", 0.05), 70);
      },
      hit: () => playSfx(200, 0.35, "sawtooth", 0.1, 60),
      level: () =>
        [523, 659, 784, 1047].forEach((f, i) =>
          window.setTimeout(() => playSfx(f, 0.12, "triangle", 0.08), i * 90)
        ),
      over: () =>
        [392, 330, 262, 196].forEach((f, i) =>
          window.setTimeout(() => playSfx(f, 0.25, "triangle", 0.1), i * 180)
        ),
      win: () =>
        [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
          window.setTimeout(() => playSfx(f, 0.18, "triangle", 0.1), i * 120)
        ),
      start: () => playSfx(440, 0.2, "triangle", 0.08, 880),
    };

    const music = {
      playing: false,
      timer: null as number | null,
      step: 0,
      next: 0,
      level: 1,
      start() {
        const ac = getAudioContext();
        if (!ac || !musicGain || this.playing) return;
        this.playing = true;
        this.step = 0;
        this.next = ac.currentTime + 0.1;
        this.timer = window.setInterval(() => this.tick(), 25);
      },
      stop() {
        this.playing = false;
        if (this.timer !== null) {
          clearInterval(this.timer);
          this.timer = null;
        }
      },
      tick() {
        const ac = audioCtx;
        const dest = musicGain;
        if (!ac || !dest || !this.playing) return;
        if (ac.state !== "running") {
          this.next = ac.currentTime + 0.1;
          return;
        }
        const tempo = 60 / (126 + (this.level - 1) * 7) / 2;
        while (this.next < ac.currentTime + 0.25) {
          this.bar(ac, dest, this.step, this.next, tempo);
          this.step = (this.step + 1) % 32;
          this.next += tempo;
        }
      },
      bar(
        ac: AudioContext,
        dest: AudioNode,
        step: number,
        time: number,
        tempo: number
      ) {
        const root = (BASS[Math.floor(step / 8)] ?? 45) + (this.level - 1);
        const beat = step % 8;
        if (beat === 0 || beat === 4) playKick(ac, dest, time);
        if (beat === 4) playNoise(ac, dest, time, 0.12, 0.14, 1200);
        if (beat % 2 === 1) playNoise(ac, dest, time, 0.05, 0.07, 6000);
        playTone(
          ac,
          dest,
          midiToFreq(root + (BASS_OFFSET[beat] ?? 0)),
          time,
          tempo * 0.9,
          "square",
          0.13
        );
        const mel = MELODY[step] ?? -1;
        if (mel >= 0) {
          playTone(
            ac,
            dest,
            midiToFreq(root + 24 + mel),
            time,
            tempo * 0.8,
            "triangle",
            0.15
          );
        }
        playTone(
          ac,
          dest,
          midiToFreq(root + 36 + (ARP[beat % 4] ?? 0)),
          time,
          tempo * 0.35,
          "sine",
          0.05
        );
      },
    };

    // --- Game Images ---
    const characterImg = new window.Image();
    characterImg.src = CHARACTER_URL;

    const bgImages = BG_URLS.map((url) => {
      const img = new window.Image();
      img.src = url;
      return img;
    });

    // --- Game State ---
    const BG_CYCLE_INTERVAL = 2000;
    const BG_FADE_DURATION = 500;

    let currentBgIdx = 0;
    let prevBgIdx = -1;
    let bgSwitchTime = performance.now();

    let W = 0;
    let H = 0;
    let score = 0;
    let level = 1;
    let lives = 3;
    let speed = 3;
    let isPlaying = false;
    let isNewBest = false;

    let player = { x: 0, y: 0, w: 35, h: 45, vy: 0, jumps: 0, invincible: 0 };
    let obstacles: Array<{
      x: number;
      y: number;
      w: number;
      h: number;
      type: "drone" | "pillar";
      passed: boolean;
    }> = [];
    let coins: Array<{
      x: number;
      y: number;
      radius: number;
      collected: boolean;
    }> = [];
    let stars: Array<{ x: number; y: number; size: number }> = [];
    let obstacleTimer = 0;
    let coinTimer = 0;
    let lastAnimTime = 0;
    let animFrameId = 0;

    const checkOverlap = (
      a: { x: number; y: number; w: number; h: number },
      b: { x: number; y: number; w: number; h: number }
    ) =>
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y;

    const syncHud = () => {
      setHud({ score, level, lives });
    };

    const showMenu = (title: string, desc: string) => {
      isPlaying = false;
      setMenuState({
        visible: true,
        title,
        desc,
        buttonLabel: title === "NIGHT LEAP" ? "START GAME" : "PLAY AGAIN",
        isNewBest: isNewBest && title !== "NIGHT LEAP",
      });
    };

    const recordScore = (finalScore: number) => {
      if (finalScore > best) {
        best = finalScore;
        isNewBest = true;
        saveStoredBest(best);
        setBestScore(best);
      }
    };

    const jump = () => {
      if (isPlaying && player.jumps < 2) {
        player.vy = player.jumps === 0 ? -11 : -9;
        if (player.jumps === 0) SFX.jump();
        else SFX.jump2();
        player.jumps++;
      }
    };

    const drawBackgroundCover = (img: HTMLImageElement, alpha: number) => {
      if (!(img.complete && img.naturalWidth > 0) || alpha <= 0) return;
      const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
      ctx.globalAlpha = 1;
    };

    const render = () => {
      const now = performance.now();
      if (now - bgSwitchTime >= BG_CYCLE_INTERVAL) {
        prevBgIdx = currentBgIdx;
        currentBgIdx = (currentBgIdx + 1) % bgImages.length;
        bgSwitchTime = now;
      }

      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, "#04140a");
      grad.addColorStop(1, "#0f3d1c");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      const fade =
        prevBgIdx >= 0
          ? Math.min(1, (now - bgSwitchTime) / BG_FADE_DURATION)
          : 1;
      if (prevBgIdx >= 0 && fade < 1) {
        drawBackgroundCover(bgImages[prevBgIdx], 0.3 * (1 - fade));
      }
      drawBackgroundCover(bgImages[currentBgIdx], 0.3 * fade);

      ctx.fillStyle = "rgba(4, 20, 10, 0.35)";
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = "#ffffff";
      stars.forEach((s) => ctx.fillRect(s.x, s.y, s.size, s.size));

      ctx.fillStyle = "#b7f36b";
      ctx.shadowColor = "#7dff4a";
      ctx.shadowBlur = 40;
      ctx.beginPath();
      ctx.arc(W * 0.8, H * 0.22, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      const bldgW = W / 7;
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = i % 2 ? "#0a2412" : "#163a20";
        ctx.fillRect(i * bldgW, H * 0.72 - (i % 3) * 45, bldgW, H);
      }

      ctx.fillStyle = "#3d5a45";
      ctx.fillRect(0, H * 0.78, W, H);

      ctx.fillStyle = "#ffdc62";
      coins.forEach((c) => {
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
        ctx.fill();
      });

      obstacles.forEach((o) => {
        if (o.type === "drone") {
          ctx.fillStyle = "#df343d";
          ctx.beginPath();
          ctx.ellipse(o.x + 19, o.y + 12, 20, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#171a28";
          ctx.beginPath();
          ctx.arc(o.x + 19, o.y + 3, 7, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = "#7f8f86";
          ctx.fillRect(o.x, o.y, o.w, o.h);
        }
      });

      if (isPlaying) {
        ctx.globalAlpha =
          player.invincible > 0 && Math.floor(player.invincible / 5) % 2 === 0
            ? 0.3
            : 1;
        const { x, y } = player;
        if (characterImg.complete && characterImg.naturalWidth > 0) {
          ctx.drawImage(characterImg, x - 10, y - 8, 55, 56);
        } else {
          ctx.fillStyle = "#3fae5a";
          ctx.beginPath();
          ctx.arc(x + 17, y + 22, 16, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    };

    const update = (dt: number) => {
      speed = 3 + level * 0.7;
      player.vy += 0.55 * dt;
      player.y += player.vy * dt;
      const groundY = H * 0.78 - player.h;
      if (player.y >= groundY) {
        player.y = groundY;
        player.vy = 0;
        player.jumps = 0;
      }
      if (player.invincible > 0) player.invincible -= dt;
      obstacleTimer -= dt;
      coinTimer -= dt;

      if (obstacleTimer <= 0) {
        const isDrone = Math.random() < 0.5;
        const obsH = isDrone ? 25 : 45;
        obstacles.push({
          x: W + 30,
          y: H * 0.78 - obsH,
          w: 38,
          h: obsH,
          type: isDrone ? "drone" : "pillar",
          passed: false,
        });
        obstacleTimer = Math.max(25, 80 - level * 9);
      }

      if (coinTimer <= 0) {
        coins.push({
          x: W + 20,
          y: H * 0.45 + Math.random() * H * 0.2,
          radius: 10,
          collected: false,
        });
        coinTimer = 60;
      }

      const playerHitbox = {
        x: player.x + 5,
        y: player.y + 5,
        w: player.w - 10,
        h: player.h - 10,
      };

      for (const obs of obstacles) {
        obs.x -= speed * dt;
        if (
          !obs.passed &&
          player.invincible <= 0 &&
          checkOverlap(playerHitbox, obs)
        ) {
          obs.passed = true;
          lives--;
          player.invincible = 75;
          syncHud();
          if (lives > 0) SFX.hit();
          if (lives <= 0) {
            music.stop();
            recordScore(score);
            SFX.over();
            showMenu("GAME OVER", `Your score: ${score}`);
            return;
          }
        }
      }
      obstacles = obstacles.filter((o) => o.x > -60);

      for (const coin of coins) {
        coin.x -= speed * dt;
        if (
          !coin.collected &&
          Math.hypot(player.x + 17 - coin.x, player.y + 20 - coin.y) < 27
        ) {
          coin.collected = true;
          score += 20;
          const newLevel = Math.min(5, 1 + Math.floor(score / 200));
          if (score >= 1000) {
            syncHud();
            music.stop();
            recordScore(score);
            SFX.win();
            showMenu("YOU WIN!", "You conquered all five levels!");
            return;
          }
          if (newLevel > level) {
            SFX.level();
            music.level = newLevel;
          } else {
            SFX.coin();
          }
          level = newLevel;
          syncHud();
        }
      }
      coins = coins.filter((c) => c.x > -20 && !c.collected);
    };

    const loop = (timestamp: number) => {
      if (!isPlaying) return;
      const dt = Math.min((timestamp - lastAnimTime) / 16.67 || 1, 2);
      lastAnimTime = timestamp;
      update(dt);
      render();
      if (isPlaying) {
        animFrameId = requestAnimationFrame(loop);
      }
    };

    const startGame = () => {
      score = 0;
      lives = 3;
      level = 1;
      obstacles = [];
      coins = [];
      obstacleTimer = 0;
      coinTimer = 0;
      lastAnimTime = performance.now();
      player = {
        x: W * 0.2,
        y: H * 0.65,
        w: 35,
        h: 45,
        vy: 0,
        jumps: 0,
        invincible: 0,
      };
      isPlaying = true;
      isNewBest = false;
      setMenuState((prev) => ({ ...prev, visible: false }));
      syncHud();
      SFX.start();
      music.level = 1;
      music.start();
      cancelAnimationFrame(animFrameId);
      animFrameId = requestAnimationFrame(loop);
    };

    const toggleSound = () => {
      soundOn = !soundOn;
      setSoundEnabled(soundOn);
      if (audioCtx && masterGain) {
        masterGain.gain.setTargetAtTime(soundOn ? 1 : 0, audioCtx.currentTime, 0.02);
      }
    };

    controlsRef.current = { startGame, toggleSound };

    const resize = () => {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
      stars = Array.from({ length: 80 }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        size: Math.random() * 2,
      }));
      render();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        if (isPlaying) {
          jump();
        } else {
          startGame();
        }
      } else if (e.code === "Escape" && onClose) {
        onClose();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      e.preventDefault();
      jump();
    };

    window.addEventListener("resize", resize);
    document.addEventListener("keydown", onKeyDown);
    canvas.addEventListener("pointerdown", onPointerDown);
    resize();

    return () => {
      isPlaying = false;
      music.stop();
      cancelAnimationFrame(animFrameId);
      window.removeEventListener("resize", resize);
      document.removeEventListener("keydown", onKeyDown);
      canvas.removeEventListener("pointerdown", onPointerDown);
      if (audioCtx) {
        void audioCtx.close().catch(() => {});
      }
    };
  }, [wallet, onClose]);

  return (
    <div
      role="dialog"
      aria-label="Night Leap — PepeKong Rooftop Rush"
      className="fixed inset-0 z-[100] overflow-hidden bg-[#04140a] text-white select-none"
    >
      <canvas
        ref={canvasRef}
        className="block h-[100dvh] w-[100vw] touch-none"
      />

      {/* Top HUD Bar */}
      <div className="pointer-events-none absolute top-3 right-3 left-3 z-20 flex items-center justify-between gap-2 sm:top-4 sm:right-5 sm:left-5">
        <div className="flex flex-col gap-1">
          <div className="tabular-mono text-lg font-bold tracking-wider text-[#EEF7F0] drop-shadow sm:text-2xl">
            {hud.score} / 1000
          </div>
          <div className="text-xl leading-none tracking-widest text-[#FF5A47] drop-shadow sm:text-2xl">
            {"♥ ".repeat(Math.max(0, hud.lives))}
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <span className="tabular-mono hidden rounded-[4px] border border-[#FFC933]/45 bg-[#060B07]/85 px-2.5 py-1 text-[11px] font-bold tracking-wider text-[#FFC933] backdrop-blur-sm sm:inline-flex sm:items-center sm:gap-1.5">
            ★ GOLD · {shortenAddress(wallet)}
          </span>
          <span className="tabular-mono rounded-[4px] border border-[#39FF14]/40 bg-[#060B07]/85 px-2.5 py-1 text-xs font-bold tracking-wider text-[#7CFF6B] backdrop-blur-sm sm:text-sm">
            LVL {hud.level} / 5
          </span>

          {!menuState.visible && (
            <button
              type="button"
              onClick={() => controlsRef.current?.toggleSound()}
              aria-label={soundEnabled ? "Turn sound off" : "Turn sound on"}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#39FF14]/60 bg-[#0B130D]/90 text-base text-[#39FF14] transition hover:bg-[#39FF14] hover:text-[#041106]"
            >
              {soundEnabled ? "🔊" : "🔇"}
            </button>
          )}

          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="tabular-mono cursor-pointer rounded-[4px] border border-[#EEF7F0]/25 bg-[#060B07]/90 px-3 py-1.5 text-xs font-bold tracking-wider text-[#EEF7F0] uppercase transition hover:border-[#FF5A47] hover:text-[#FF5A47]"
            >
              Exit
            </button>
          ) : fullPage ? (
            <Link
              href="/#gold-member"
              className="tabular-mono rounded-[4px] border border-[#EEF7F0]/25 bg-[#060B07]/90 px-3 py-1.5 text-xs font-bold tracking-wider text-[#EEF7F0] uppercase transition hover:border-[#39FF14] hover:text-[#39FF14]"
            >
              ← Site
            </Link>
          ) : null}
        </div>
      </div>

      {/* Menu Overlay */}
      {menuState.visible && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#041108]/85 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-[390px] rounded-[12px] border border-[#39FF14]/70 bg-[#0B1D11]/95 p-5 text-center shadow-[0_0_50px_rgba(57,255,20,0.28)] sm:p-6">
            <div className="relative mx-auto mb-4 aspect-[16/10] w-full overflow-hidden rounded-[8px] border border-[#FFC933]/40">
              <Image
                src={POSTER_URL}
                alt="PepeKong Night Leap poster"
                fill
                sizes="360px"
                className="object-cover"
              />
            </div>

            <div className="tabular-mono mb-1 inline-flex items-center gap-1.5 rounded-[4px] border border-[#FFC933]/40 bg-[#FFC933]/10 px-2.5 py-0.5 text-[10px] font-bold tracking-[0.16em] text-[#FFC933] uppercase">
              ★ GOLD MEMBER EARLY ACCESS
            </div>

            <h2 className="mt-1 text-3xl font-black tracking-tight text-[#39FF14]">
              {menuState.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#CDE5D3]">
              {menuState.desc}
            </p>
            <p className="tabular-mono mt-3 text-base font-bold tracking-wider text-[#FFC933]">
              {menuState.isNewBest
                ? `NEW BEST SCORE: ${bestScore}!`
                : `BEST SCORE: ${bestScore}`}
            </p>

            <p className="tabular-mono mt-1 text-[11px] text-[#7DA086]">
              TAP SCREEN OR PRESS SPACE / ↑ TO DOUBLE-JUMP
            </p>

            <button
              type="button"
              onClick={() => controlsRef.current?.startGame()}
              className="btn-neon mt-5 w-full cursor-pointer rounded-full px-7 py-3.5 text-base font-bold tracking-[0.08em] uppercase"
            >
              {menuState.buttonLabel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
