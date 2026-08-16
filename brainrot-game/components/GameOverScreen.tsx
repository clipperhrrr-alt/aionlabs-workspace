import { useEffect } from "react";
import type { RunStats } from "../game/engine";
import type { ParticleHandle } from "./ParticleLayer";

interface GameOverScreenProps {
  stats: RunStats;
  highScore: number;
  particles: React.RefObject<ParticleHandle | null>;
  onRetry: () => void;
  onMenu: () => void;
}

export default function GameOverScreen({
  stats,
  highScore,
  particles,
  onRetry,
  onMenu,
}: GameOverScreenProps) {
  // FIX #3: Move particle burst to useEffect — only fires once on mount
  useEffect(() => {
    if (stats.isRecord && particles.current) {
      particles.current.burst(window.innerWidth / 2, window.innerHeight / 2, 30, [
        "#ffd700",
        "#ff6b6b",
        "#4ecdc4",
        "#feca57",
      ]);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100vh",
        gap: 16,
        fontFamily: "'Segoe UI', sans-serif",
        color: "#fff",
      }}
    >
      <h1
        style={{
          fontSize: 40,
          fontWeight: 900,
          margin: 0,
          color: stats.isRecord ? "#ffd700" : "#ff6b6b",
          textShadow: stats.isRecord
            ? "0 0 30px rgba(255, 215, 0, 0.6)"
            : "0 0 20px rgba(255, 107, 107, 0.4)",
        }}
      >
        {stats.isRecord ? "🏆 NEW RECORD!" : "💀 GAME OVER"}
      </h1>

      <div
        style={{
          background: "rgba(255,255,255,0.08)",
          borderRadius: 16,
          padding: "24px 40px",
          display: "flex",
          flexDirection: "column",
          gap: 10,
          minWidth: 260,
        }}
      >
        <StatRow label="Score" value={stats.score} highlight={stats.isRecord} />
        <StatRow label="Coins" value={`🪙 ${stats.coins}`} />
        <StatRow label="Hits" value={`💔 ${stats.hits}`} />
        <StatRow label="Distance" value={`${stats.distance}m`} />
        <StatRow label="Time" value={`${stats.timeAlive}s`} />
        <div
          style={{
            borderTop: "1px solid rgba(255,255,255,0.1)",
            marginTop: 8,
            paddingTop: 12,
          }}
        >
          <StatRow label="High Score" value={highScore} highlight />
        </div>
      </div>

      <div style={{ display: "flex", gap: 12 }}>
        <button
          onClick={onRetry}
          style={{
            padding: "14px 40px",
            fontSize: 18,
            fontWeight: 700,
            border: "none",
            borderRadius: 12,
            background: "#4ecdc4",
            color: "#fff",
            cursor: "pointer",
            boxShadow: "0 4px 15px #4ecdc444",
          }}
        >
          🔄 RETRY
        </button>
        <button
          onClick={onMenu}
          style={{
            padding: "14px 40px",
            fontSize: 18,
            fontWeight: 700,
            border: "none",
            borderRadius: 12,
            background: "#2d3436",
            color: "#fff",
            cursor: "pointer",
          }}
        >
          🏠 MENU
        </button>
      </div>
    </div>
  );
}

function StatRow({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string | number;
  highlight?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        fontSize: 16,
      }}
    >
      <span style={{ opacity: 0.6 }}>{label}</span>
      <span
        style={{
          fontWeight: 700,
          color: highlight ? "#ffd700" : "#fff",
          fontSize: highlight ? 20 : 16,
        }}
      >
        {value}
      </span>
    </div>
  );
}
