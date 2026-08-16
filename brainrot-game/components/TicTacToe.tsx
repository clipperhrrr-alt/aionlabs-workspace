import { useState, useEffect } from "react";
import type { ParticleHandle } from "./ParticleLayer";

interface TicTacToeProps {
  muted: boolean;
  onToggleMute: () => void;
  onQuit: () => void;
  particles: React.RefObject<ParticleHandle | null>;
}

type Cell = "X" | "O" | null;

const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // cols
  [0, 4, 8], [2, 4, 6],            // diagonals
];

function checkWinner(board: Cell[]): { winner: Cell; line: number[] } | null {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  return null;
}

function bestMove(board: Cell[]): number {
  // Simple AI: win if possible, block if needed, else pick center/corner
  for (let i = 0; i < 9; i++) {
    if (!board[i]) {
      const test = [...board];
      test[i] = "O";
      if (checkWinner(test)) return i;
    }
  }
  for (let i = 0; i < 9; i++) {
    if (!board[i]) {
      const test = [...board];
      test[i] = "X";
      if (checkWinner(test)) return i;
    }
  }
  if (!board[4]) return 4;
  const corners = [0, 2, 6, 8].filter((i) => !board[i]);
  if (corners.length) return corners[Math.floor(Math.random() * corners.length)];
  const empty = board.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0);
  return empty[Math.floor(Math.random() * empty.length)];
}

export default function TicTacToe({ muted, onToggleMute, onQuit, particles }: TicTacToeProps) {
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null));
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);
  const [scores, setScores] = useState({ wins: 0, losses: 0, draws: 0 });

  const winner = checkWinner(board);
  const isDraw = !winner && board.every((c) => c !== null);

  // AI turn
  useEffect(() => {
    if (!isPlayerTurn && !winner && !isDraw) {
      const timer = setTimeout(() => {
        const move = bestMove(board);
        if (move >= 0) {
          setBoard((b) => {
            const nb = [...b];
            nb[move] = "O";
            return nb;
          });
          setIsPlayerTurn(true);
        }
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [isPlayerTurn, board, winner, isDraw]);

  // Track game results
  useEffect(() => {
    if (winner) {
      if (winner.winner === "X") {
        setScores((s) => ({ ...s, wins: s.wins + 1 }));
        particles.current?.burst(window.innerWidth / 2, window.innerHeight / 2, 15, ["#4ecdc4", "#ffd700"]);
      } else {
        setScores((s) => ({ ...s, losses: s.losses + 1 }));
      }
    } else if (isDraw) {
      setScores((s) => ({ ...s, draws: s.draws + 1 }));
    }
  }, [winner, isDraw]);

  const handleClick = (i: number) => {
    if (board[i] || winner || !isPlayerTurn) return;
    setBoard((b) => {
      const nb = [...b];
      nb[i] = "X";
      return nb;
    });
    setIsPlayerTurn(false);
  };

  const reset = () => {
    setBoard(Array(9).fill(null));
    setIsPlayerTurn(true);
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
      <h1 style={{ fontSize: 28, fontWeight: 900, margin: 0 }}>❌⭕ TIC TAC TOE</h1>

      <div style={{ display: "flex", gap: 20, fontSize: 14, opacity: 0.7 }}>
        <span>Wins: {scores.wins}</span>
        <span>Losses: {scores.losses}</span>
        <span>Draws: {scores.draws}</span>
      </div>

      {/* Status */}
      <div style={{ height: 24, fontSize: 16, fontWeight: 600 }}>
        {winner
          ? winner.winner === "X"
            ? "🎉 You win!"
            : "🤖 AI wins!"
          : isDraw
          ? "🤝 Draw!"
          : isPlayerTurn
          ? "Your turn (X)"
          : "AI thinking..."}
      </div>

      {/* Board */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 80px)",
          gap: 8,
        }}
      >
        {board.map((cell, i) => (
          <button
            key={i}
            onClick={() => handleClick(i)}
            disabled={!!cell || !!winner || !isPlayerTurn}
            style={{
              width: 80,
              height: 80,
              fontSize: 36,
              border: "none",
              borderRadius: 12,
              background: winner?.line.includes(i)
                ? "rgba(78, 205, 196, 0.3)"
                : "rgba(255,255,255,0.08)",
              color: cell === "X" ? "#4ecdc4" : "#ff6b6b",
              cursor: cell || winner ? "default" : "pointer",
              fontWeight: 900,
              transition: "background 0.2s",
              fontFamily: "inherit",
            }}
          >
            {cell}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", gap: 10 }}>
        <button onClick={reset} style={actionBtn("#4ecdc4")}>🔄 New Round</button>
        <button onClick={onToggleMute} style={actionBtn("#2d3436")}>{muted ? "🔇" : "🔊"}</button>
        <button onClick={onQuit} style={actionBtn("#ff6b6b")}>🏠 Menu</button>
      </div>
    </div>
  );
}

function actionBtn(color: string): React.CSSProperties {
  return {
    padding: "10px 20px",
    fontSize: 14,
    fontWeight: 600,
    border: "none",
    borderRadius: 10,
    background: color,
    color: "#fff",
    cursor: "pointer",
  };
}
