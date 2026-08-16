import { useEffect, useRef, useState, useCallback } from "react";
import { audio } from "../game/audio";
import type { RunStats } from "../game/engine";
import {
  createPlayer,
  updatePlayer,
  jump as doJump,
  checkCollision,
  spawnObstacle,
  GAME_SPEED,
  GROUND_Y,
  PLAYER_X,
  type Player,
  type Obstacle,
} from "../game/engine";
import type { ParticleHandle } from "./ParticleLayer";

interface GameScreenProps {
  muted: boolean;
  onToggleMute: () => void;
  onOver: (stats: RunStats) => void;
  onQuit: () => void;
  onRestart: () => void;
  particles: React.RefObject<ParticleHandle | null>;
}

export default function GameScreen({
  muted,
  onToggleMute,
  onOver,
  onQuit,
  particles,
}: GameScreenProps) {
  const [player, setPlayer] = useState<Player>(createPlayer);
  const [obstacles, setObstacles] = useState<Obstacle[]>([]);
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [hits, setHits] = useState(0);
  const [paused, setPaused] = useState(false);
  const obstacleIdRef = useRef(0);
  const frameRef = useRef(0);
  const startTimeRef = useRef(Date.now());
  const rafRef = useRef(0);
  const gameOverRef = useRef(false); // FIX #2: Guard against double game-over trigger
  const scoreRef = useRef(0); // FIX #4: Track score without stale closure
  const coinsRef = useRef(0); // FIX #4: Track coins without stale closure
  const hitsRef = useRef(0); // FIX #4: Track hits without stale closure

  // Keep refs in sync with state
  useEffect(() => { scoreRef.current = score; }, [score]);
  useEffect(() => { coinsRef.current = coins; }, [coins]);
  useEffect(() => { hitsRef.current = hits; }, [hits]);

  const handleJump = useCallback(() => {
    if (gameOverRef.current) return;
    setPlayer((p) => {
      const np = doJump(p);
      if (np.velocityY < 0) {
        audio.jump();
      }
      return np;
    });
  }, []);

  // Input handlers
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        handleJump();
      }
      if (e.code === "Escape") {
        setPaused((p) => !p);
      }
    };
    const onTouch = (e: TouchEvent) => {
      e.preventDefault();
      handleJump();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onTouch, { passive: false });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onTouch);
    };
  }, [handleJump]);

  // Game loop
  useEffect(() => {
    if (paused || gameOverRef.current) return;

    const loop = () => {
      if (gameOverRef.current) return;
      frameRef.current++;

      // Update player
      setPlayer((p) => updatePlayer(p));

      // Move obstacles + remove off-screen
      setObstacles((obs) =>
        obs
          .map((o) => ({ ...o, x: o.x - GAME_SPEED }))
          .filter((o) => o.x + o.width > -50)
      );

      // Spawn new obstacles
      if (frameRef.current % 80 === 0) {
        setObstacles((obs) => {
          const newObs = spawnObstacle(obstacleIdRef.current++);
          const last = obs[obs.length - 1];
          if (last && last.x > 700) return obs;
          return [...obs, newObs];
        });
      }

      // Score over time
      if (frameRef.current % 6 === 0) {
        setScore((s) => s + 1);
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [paused]);

  // Collision detection — FIX #2: use gameOverRef guard, FIX #5: call onOver outside setObstacles
  useEffect(() => {
    if (paused || gameOverRef.current) return;

    let coinGained = 0;
    let hitTaken = false;
    let hitObstacleId = -1;

    for (const o of obstacles) {
      if (o.passed) continue;
      if (checkCollision(player, o)) {
        if (o.type === "coin") {
          coinGained++;
          audio.coin();
          particles.current?.burst(o.x, o.y, 8, ["#ffd700", "#ffa502"]);
        } else {
          hitTaken = true;
          hitObstacleId = o.id;
          audio.hit();
          particles.current?.burst(o.x, o.y, 10, ["#ff4757", "#e74c3c"]);
        }
      }
    }

    if (coinGained > 0) {
      setCoins((c) => c + coinGained);
      setScore((s) => s + coinGained * 5);
      // Mark coin obstacles as passed
      setObstacles((obs) =>
        obs.map((o) => (o.type === "coin" && checkCollision(player, o) ? { ...o, passed: true } : o))
      );
    }

    if (hitTaken && !gameOverRef.current) {
      gameOverRef.current = true;
      setObstacles((obs) =>
        obs.map((o) => (o.id === hitObstacleId ? { ...o, passed: true } : o))
      );
      const newHits = hitsRef.current + 1;
      // FIX #4: Use refs for accurate final score (no double counting)
      const finalScore = scoreRef.current;
      const timeAlive = Math.floor((Date.now() - startTimeRef.current) / 1000);

      cancelAnimationFrame(rafRef.current);
      audio.gameOver();
      audio.stopMusic();

      setTimeout(() => {
        onOver({
          score: finalScore,
          distance: Math.floor((frameRef.current * GAME_SPEED) / 10),
          coins: coinsRef.current,
          hits: newHits,
          timeAlive,
        });
      }, 300);
    }
  }, [player, obstacles, paused]);

  return (
    <div
      style={{
        position: "relative",
        width: "100vw",
        height: "100vh",
        overflow: "hidden",
        fontFamily: "'Segoe UI', sans-serif",
        cursor: "pointer",
      }}
      onClick={handleJump}
    >
      {/* HUD */}
      <div
        style={{
          position: "absolute",
          top: 16,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          gap: 24,
          zIndex: 10,
          color: "#fff",
          fontSize: 18,
          fontWeight: 700,
          textShadow: "0 2px 4px rgba(0,0,0,0.5)",
        }}
      >
        <span>Score: {score}</span>
        <span style={{ color: "#ffd700" }}>🪙 {coins}</span>
        <span style={{ color: "#ff6b6b" }}>💔 {hits}</span>
        <button onClick={(e) => { e.stopPropagation(); onToggleMute(); }} style={iconBtn}>
          {muted ? "🔇" : "🔊"}
        </button>
        <button onClick={(e) => { e.stopPropagation(); setPaused(p => !p); }} style={iconBtn}>
          {paused ? "▶️" : "⏸️"}
        </button>
        <button onClick={(e) => { e.stopPropagation(); onQuit(); }} style={iconBtn}>
          🏠
        </button>
      </div>

      {paused && (
        <div style={overlayStyle}>
          <h2 style={{ color: "#fff", fontSize: 36 }}>⏸ PAUSED</h2>
          <button onClick={() => setPaused(false)} style={resumeBtn}>Resume</button>
          <button onClick={onQuit} style={quitBtn}>Quit</button>
        </div>
      )}

      {/* Ground */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: `calc(100vh - ${GROUND_Y}px)`,
          minHeight: "60px",
          background: "linear-gradient(180deg, #2d3436 0%, #1a1a2e 100%)",
          borderTop: "3px solid #636e72",
        }}
      />

      {/* Player */}
      <div
        style={{
          position: "absolute",
          left: PLAYER_X,
          top: player.y,
          width: player.width,
          height: player.height,
          fontSize: 32,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          filter: player.jumping ? "brightness(1.2)" : "none",
        }}
      >
        🧠
      </div>

      {/* Obstacles */}
      {obstacles.map((o) => (
        <div
          key={o.id}
          style={{
            position: "absolute",
            left: o.x,
            top: o.y,
            width: o.width,
            height: o.height,
            fontSize: o.type === "coin" ? 24 : 28,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {o.type === "spike" ? "🔺" : o.type === "coin" ? "🪙" : "🟫"}
        </div>
      ))}

      {/* Tap hint */}
      {score === 0 && coins === 0 && (
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            color: "rgba(255,255,255,0.4)",
            fontSize: 18,
            pointerEvents: "none",
            textAlign: "center",
          }}
        >
          Tap or Space to jump<br />Double jump available!
        </div>
      )}
    </div>
  );
}

const overlayStyle: React.CSSProperties = {
  position: "absolute",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  background: "rgba(0,0,0,0.7)",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: 16,
  zIndex: 50,
};

const iconBtn: React.CSSProperties = {
  background: "rgba(255,255,255,0.15)",
  border: "none",
  borderRadius: "8px",
  padding: "6px 10px",
  fontSize: 18,
  cursor: "pointer",
  color: "#fff",
};

const resumeBtn: React.CSSProperties = {
  padding: "14px 40px",
  fontSize: 18,
  fontWeight: 700,
  border: "none",
  borderRadius: "10px",
  background: "#4ecdc4",
  color: "#fff",
  cursor: "pointer",
};

const quitBtn: React.CSSProperties = {
  padding: "10px 30px",
  fontSize: 14,
  border: "none",
  borderRadius: "10px",
  background: "#ff6b6b",
  color: "#fff",
  cursor: "pointer",
};
