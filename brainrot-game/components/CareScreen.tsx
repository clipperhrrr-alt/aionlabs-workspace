import { useState, useEffect } from "react";
import type { ParticleHandle } from "./ParticleLayer";

interface CareScreenProps {
  muted: boolean;
  onToggleMute: () => void;
  onQuit: () => void;
  particles: React.RefObject<ParticleHandle | null>;
}

const MOODS = ["😴", "😐", "🙂", "😊", "🥰"];
const MOOD_LABELS = ["Sleeping", "Bored", "Okay", "Happy", "Loved"];

export default function CareScreen({
  muted,
  onToggleMute,
  onQuit,
  particles,
}: CareScreenProps) {
  const [hunger, setHunger] = useState(70);
  const [happiness, setHappiness] = useState(60);
  const [energy, setEnergy] = useState(80);
  const [cleanliness, setCleanliness] = useState(90);

  // Overall mood from stats
  const avg = (hunger + happiness + energy + cleanliness) / 4;
  const moodIdx = Math.min(4, Math.floor(avg / 20));
  const mood = MOODS[moodIdx];
  const moodLabel = MOOD_LABELS[moodIdx];

  const feed = () => {
    setHunger((h) => Math.min(100, h + 20));
    particles.current?.burst(window.innerWidth / 2, window.innerHeight / 2 + 50, 8, ["#ffa502", "#ffdd59"]);
  };

  const play = () => {
    setHappiness((h) => Math.min(100, h + 15));
    setEnergy((e) => Math.max(0, e - 10));
    particles.current?.burst(window.innerWidth / 2, window.innerHeight / 2, 10, ["#4ecdc4", "#48dbfb"]);
  };

  const sleep = () => {
    setEnergy((e) => Math.min(100, e + 30));
    setHunger((h) => Math.max(0, h - 5));
  };

  const clean = () => {
    setCleanliness((c) => Math.min(100, c + 25));
    particles.current?.burst(window.innerWidth / 2, window.innerHeight / 2, 8, ["#48dbfb", "#a29bfe"]);
  };

  // FIX #1: Use useEffect instead of useState for interval — proper cleanup
  useEffect(() => {
    const interval = setInterval(() => {
      setHunger((h) => Math.max(0, h - 1));
      setHappiness((h) => Math.max(0, h - 1));
      setEnergy((e) => Math.max(0, e - 1));
      setCleanliness((c) => Math.max(0, c - 1));
    }, 3000);
    return () => clearInterval(interval);
  }, []);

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
      <h1 style={{ fontSize: 28, fontWeight: 900, margin: 0 }}>🐾 CARE MODE</h1>

      {/* Pet display */}
      <div
        style={{
          fontSize: 80,
          filter: `drop-shadow(0 0 20px rgba(78, 205, 196, 0.3))`,
          animation: "bounce 2s ease-in-out infinite",
        }}
      >
        {mood}
      </div>
      <p style={{ margin: 0, opacity: 0.6, fontSize: 16 }}>{moodLabel}</p>

      {/* Stat bars */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 280 }}>
        <Bar label="🍔 Hunger" value={hunger} color="#ffa502" />
        <Bar label="😊 Happiness" value={happiness} color="#4ecdc4" />
        <Bar label="⚡ Energy" value={energy} color="#feca57" />
        <Bar label="🧼 Cleanliness" value={cleanliness} color="#a29bfe" />
      </div>

      {/* Actions */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
        <ActionBtn label="🍔 Feed" onClick={feed} color="#ffa502" />
        <ActionBtn label="🎾 Play" onClick={play} color="#4ecdc4" />
        <ActionBtn label="😴 Sleep" onClick={sleep} color="#feca57" />
        <ActionBtn label="🧼 Clean" onClick={clean} color="#a29bfe" />
      </div>

      <div style={{ display: "flex", gap: 10 }}>
        <button onClick={onToggleMute} style={smallBtn}>
          {muted ? "🔇" : "🔊"}
        </button>
        <button onClick={onQuit} style={{ ...smallBtn, background: "#ff6b6b" }}>
          🏠 Menu
        </button>
      </div>

      <style>{`
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
      `}</style>
    </div>
  );
}

function Bar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
        <span>{label}</span>
        <span>{Math.round(value)}%</span>
      </div>
      <div
        style={{
          height: 8,
          background: "rgba(255,255,255,0.1)",
          borderRadius: 4,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${value}%`,
            height: "100%",
            background: color,
            borderRadius: 4,
            transition: "width 0.3s",
          }}
        />
      </div>
    </div>
  );
}

const smallBtn: React.CSSProperties = {
  padding: "8px 16px",
  fontSize: 14,
  border: "none",
  borderRadius: 8,
  background: "rgba(255,255,255,0.15)",
  color: "#fff",
  cursor: "pointer",
};

function ActionBtn({ label, onClick, color }: { label: string; onClick: () => void; color: string }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: "10px 20px",
        fontSize: 15,
        fontWeight: 600,
        border: "none",
        borderRadius: 10,
        background: color,
        color: "#fff",
        cursor: "pointer",
        boxShadow: `0 3px 10px ${color}44`,
      }}
    >
      {label}
    </button>
  );
}
