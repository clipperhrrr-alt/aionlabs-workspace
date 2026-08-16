interface StartScreenProps {
  highScore: number;
  muted: boolean;
  onToggleMute: () => void;
  onPlay: () => void;
  onCare: () => void;
  onTicTacToe: () => void;
  onRps: () => void;
}

export default function StartScreen({
  highScore,
  muted,
  onToggleMute,
  onPlay,
  onCare,
  onTicTacToe,
  onRps,
}: StartScreenProps) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100vh",
        gap: "16px",
        fontFamily: "'Segoe UI', sans-serif",
        color: "#fff",
      }}
    >
      <h1
        style={{
          fontSize: "48px",
          fontWeight: 900,
          textShadow: "0 0 30px rgba(255, 107, 107, 0.6)",
          margin: 0,
          letterSpacing: "2px",
        }}
      >
        🧠 BRAINROT BLITZ
      </h1>
      <p style={{ fontSize: "16px", opacity: 0.6, margin: "4px 0" }}>
        High Score: <strong style={{ color: "#ffd700" }}>{highScore}</strong>
      </p>

      <button
        onClick={onPlay}
        style={btnStyle("#ff6b6b")}
        onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.05)")}
        onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
      >
        ▶ PLAY
      </button>

      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", justifyContent: "center" }}>
        <button onClick={onTicTacToe} style={btnStyle("#4ecdc4", "small")}>
          ❌⭕ Tic Tac Toe
        </button>
        <button onClick={onRps} style={btnStyle("#45b7d1", "small")}>
          ✊✋✌️ Rock Paper Scissors
        </button>
        <button onClick={onCare} style={btnStyle("#feca57", "small")}>
          🐾 Care Mode
        </button>
      </div>

      <button
        onClick={onToggleMute}
        style={{
          ...btnStyle("#2d3436", "small"),
          maxWidth: "120px",
        }}
      >
        {muted ? "🔇 Unmute" : "🔊 Mute"}
      </button>
    </div>
  );
}

function btnStyle(color: string, size: "normal" | "small" = "normal") {
  const small = size === "small";
  return {
    padding: small ? "10px 20px" : "16px 48px",
    fontSize: small ? "14px" : "20px",
    fontWeight: 700,
    border: "none",
    borderRadius: small ? "8px" : "12px",
    background: color,
    color: "#fff",
    cursor: "pointer",
    transition: "all 0.2s",
    boxShadow: `0 4px 15px ${color}44`,
    fontFamily: "inherit",
  } as React.CSSProperties;
}
