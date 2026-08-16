import { useState } from "react";
import type { ParticleHandle } from "./ParticleLayer";

interface RPSProps {
  muted: boolean;
  onToggleMute: () => void;
  onQuit: () => void;
  particles: React.RefObject<ParticleHandle | null>;
}

type Choice = "rock" | "paper" | "scissors";
const CHOICES: Choice[] = ["rock", "paper", "scissors"];
const EMOJI: Record<Choice, string> = { rock: "✊", paper: "✋", scissors: "✌️" };

function getWinner(p: Choice, ai: Choice): "player" | "ai" | "draw" {
  if (p === ai) return "draw";
  if (
    (p === "rock" && ai === "scissors") ||
    (p === "paper" && ai === "rock") ||
    (p === "scissors" && ai === "paper")
  )
    return "player";
  return "ai";
}

export default function RockPaperScissors({
  muted,
  onToggleMute,
  onQuit,
  particles,
}: RPSProps) {
  const [playerChoice, setPlayerChoice] = useState<Choice | null>(null);
  const [aiChoice, setAiChoice] = useState<Choice | null>(null);
  const [result, setResult] = useState<"player" | "ai" | "draw" | null>(null);
  const [score, setScore] = useState({ wins: 0, losses: 0, draws: 0 });
  const [animating, setAnimating] = useState(false);

  const play = (choice: Choice) => {
    if (animating) return;
    setAnimating(true);
    setPlayerChoice(choice);
    setAiChoice(null);
    setResult(null);

    // Animate AI picking
    let count = 0;
    const interval = setInterval(() => {
      setAiChoice(CHOICES[Math.floor(Math.random() * 3)]);
      count++;
      if (count >= 6) {
        clearInterval(interval);
        const ai = CHOICES[Math.floor(Math.random() * 3)];
        setAiChoice(ai);
        const r = getWinner(choice, ai);
        setResult(r);
        if (r === "player") {
          setScore((s) => ({ ...s, wins: s.wins + 1 }));
          particles.current?.burst(window.innerWidth / 2, window.innerHeight / 2, 12, ["#4ecdc4", "#ffd700"]);
        } else if (r === "ai") {
          setScore((s) => ({ ...s, losses: s.losses + 1 }));
        } else {
          setScore((s) => ({ ...s, draws: s.draws + 1 }));
        }
        setAnimating(false);
      }
    }, 100);
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100vh",
        gap: 20,
        fontFamily: "'Segoe UI', sans-serif",
        color: "#fff",
      }}
    >
      <h1 style={{ fontSize: 28, fontWeight: 900, margin: 0 }}>✊✋✌️ ROCK PAPER SCISSORS</h1>

      <div style={{ display: "flex", gap: 24, fontSize: 14, opacity: 0.7 }}>
        <span style={{ color: "#4ecdc4" }}>Wins: {score.wins}</span>
        <span style={{ color: "#ff6b6b" }}>Losses: {score.losses}</span>
        <span style={{ color: "#ffd700" }}>Draws: {score.draws}</span>
      </div>

      {/* Battle area */}
      <div style={{ display: "flex", gap: 40, alignItems: "center", justifyContent: "center" }}>
        <div style={{ textAlign: "center" }}>
          <p style={{ fontSize: 14, opacity: 0.5, marginBottom: 8 }}>YOU</p>
          <div style={{ fontSize: 64, width: 100, height: 100, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {playerChoice ? EMOJI[playerChoice] : "❓"}
          </div>
        </div>

        <div style={{ fontSize: 28, fontWeight: 900, color: "#ffd700" }}>
          {result === "player" ? "WIN!" : result === "ai" ? "LOSE" : result === "draw" ? "DRAW" : "VS"}
        </div>

        <div style={{ textAlign: "center" }}>
          <p style={{ fontSize: 14, opacity: 0.5, marginBottom: 8 }}>AI</p>
          <div
            style={{
              fontSize: 64,
              width: 100,
              height: 100,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              animation: animating ? "shake 0.1s infinite" : "none",
            }}
          >
            {aiChoice ? EMOJI[aiChoice] : "❓"}
          </div>
        </div>
      </div>

      {/* Choices */}
      <div style={{ display: "flex", gap: 16 }}>
        {CHOICES.map((c) => (
          <button
            key={c}
            onClick={() => play(c)}
            disabled={animating}
            style={{
              fontSize: 36,
              width: 80,
              height: 80,
              border: "none",
              borderRadius: "50%",
              background: "rgba(255,255,255,0.1)",
              cursor: animating ? "not-allowed" : "pointer",
              transition: "all 0.2s",
              opacity: animating ? 0.5 : 1,
              fontFamily: "inherit",
            }}
            onMouseEnter={(e) => {
              if (!animating) e.currentTarget.style.background = "rgba(255,255,255,0.2)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(255,255,255,0.1)";
            }}
          >
            {EMOJI[c]}
          </button>
        ))}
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
        @keyframes shake {
          0% { transform: translateX(0); }
          50% { transform: translateX(5px); }
          100% { transform: translateX(0); }
        }
      `}</style>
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
