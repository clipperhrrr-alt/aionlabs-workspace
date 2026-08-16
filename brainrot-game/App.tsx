import { useEffect, useRef, useState } from "react";
import { audio } from "./game/audio";
import type { RunStats } from "./game/engine";
import Background from "./components/Background";
import CareScreen from "./components/CareScreen";
import GameOverScreen from "./components/GameOverScreen";
import GameScreen from "./components/GameScreen";
import ParticleLayer from "./components/ParticleLayer";
import type { ParticleHandle } from "./components/ParticleLayer";
import RockPaperScissors from "./components/RockPaperScissors";
import StartScreen from "./components/StartScreen";
import TicTacToe from "./components/TicTacToe";

const HS_KEY = "brainrot-blitz-highscore";
const MUTE_KEY = "brainrot-blitz-muted";

function loadHighScore(): number {
  try {
    return Number(localStorage.getItem(HS_KEY)) || 0;
  } catch {
    return 0;
  }
}

function loadMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

type Screen = "menu" | "game" | "over" | "care" | "ttt" | "rps";

export default function App() {
  const [screen, setScreen] = useState<Screen>("menu");
  const [highScore, setHighScore] = useState<number>(loadHighScore);
  const [muted, setMuted] = useState<boolean>(loadMuted);
  const [stats, setStats] = useState<RunStats | null>(null);
  const [gameKey, setGameKey] = useState<number>(0);
  const particles = useRef<ParticleHandle | null>(null);

  useEffect(() => {
    audio.setMuted(muted);
    // only on mount — toggles go through toggleMute
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleMute = (): void => {
    const nm = !muted;
    setMuted(nm);
    audio.setMuted(nm);
    try {
      localStorage.setItem(MUTE_KEY, nm ? "1" : "0");
    } catch {
      /* ignore */
    }
    if (!nm) audio.ui();
  };

  const startGame = (): void => {
    audio.init();
    audio.resume();
    audio.start();
    setGameKey((k) => k + 1);
    setScreen("game");
  };

  const handleOver = (s: RunStats): void => {
    const isRecord = s.score > highScore;
    const hs = Math.max(highScore, s.score);
    setHighScore(hs);
    try {
      localStorage.setItem(HS_KEY, String(hs));
    } catch {
      /* ignore */
    }
    setStats({ ...s, isRecord });
    audio.stopMusic();
    setScreen("over");
  };

  const quitToMenu = (): void => {
    audio.stopMusic();
    audio.resume();
    setScreen("menu");
  };

  return (
    <div className="no-select">
      <Background />
      <ParticleLayer ref={particles} />
      {screen === "menu" && (
        <StartScreen
          highScore={highScore}
          muted={muted}
          onToggleMute={toggleMute}
          onPlay={startGame}
          onCare={() => {
            audio.init();
            audio.resume();
            audio.ui();
            setScreen("care");
          }}
          onTicTacToe={() => {
            audio.init();
            audio.resume();
            audio.ui();
            setScreen("ttt");
          }}
          onRps={() => {
            audio.init();
            audio.resume();
            audio.ui();
            setScreen("rps");
          }}
        />
      )}
      {screen === "care" && (
        <CareScreen
          muted={muted}
          onToggleMute={toggleMute}
          onQuit={quitToMenu}
          particles={particles}
        />
      )}
      {screen === "ttt" && (
        <TicTacToe
          muted={muted}
          onToggleMute={toggleMute}
          onQuit={quitToMenu}
          particles={particles}
        />
      )}
      {screen === "rps" && (
        <RockPaperScissors
          muted={muted}
          onToggleMute={toggleMute}
          onQuit={quitToMenu}
          particles={particles}
        />
      )}
      {screen === "game" && (
        <GameScreen
          key={gameKey}
          muted={muted}
          onToggleMute={toggleMute}
          onOver={handleOver}
          onQuit={quitToMenu}
          onRestart={() => setGameKey((k) => k + 1)}
          particles={particles}
        />
      )}
      {screen === "over" && stats && (
        <GameOverScreen
          stats={stats}
          highScore={highScore}
          particles={particles}
          onRetry={startGame}
          onMenu={quitToMenu}
        />
      )}
    </div>
  );
}
