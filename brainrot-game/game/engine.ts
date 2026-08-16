// Game engine types and core logic

export interface RunStats {
  score: number;
  distance: number;
  coins: number;
  hits: number;
  timeAlive: number;
  isRecord?: boolean;
}

export interface Obstacle {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  type: "block" | "spike" | "coin";
  passed?: boolean;
}

export interface Player {
  x: number;
  y: number;
  velocityY: number;
  width: number;
  height: number;
  jumping: boolean;
  doubleJumpAvailable: boolean;
}

export const GRAVITY = 0.6;
export const JUMP_FORCE = -12;
export const DOUBLE_JUMP_FORCE = -10;
export const GAME_SPEED = 5;
export const GROUND_Y = 300;
export const PLAYER_X = 80;

export function createPlayer(): Player {
  return {
    x: PLAYER_X,
    y: GROUND_Y - 40,
    velocityY: 0,
    width: 32,
    height: 40,
    jumping: false,
    doubleJumpAvailable: true,
  };
}

export function updatePlayer(player: Player): Player {
  const newVelocity = player.velocityY + GRAVITY;
  const newY = player.y + newVelocity;

  const onGround = newY >= GROUND_Y - player.height;

  return {
    ...player,
    velocityY: onGround ? 0 : newVelocity,
    y: onGround ? GROUND_Y - player.height : newY,
    jumping: !onGround,
    doubleJumpAvailable: onGround ? true : player.doubleJumpAvailable,
  };
}

export function jump(player: Player): Player {
  if (!player.jumping) {
    return {
      ...player,
      velocityY: JUMP_FORCE,
      jumping: true,
      doubleJumpAvailable: true,
    };
  }
  if (player.doubleJumpAvailable) {
    return {
      ...player,
      velocityY: DOUBLE_JUMP_FORCE,
      doubleJumpAvailable: false,
    };
  }
  return player;
}

export function checkCollision(
  player: Player,
  obstacle: Obstacle
): boolean {
  return (
    player.x < obstacle.x + obstacle.width &&
    player.x + player.width > obstacle.x &&
    player.y < obstacle.y + obstacle.height &&
    player.y + player.height > obstacle.y
  );
}

export function spawnObstacle(id: number): Obstacle {
  const types: ("block" | "spike" | "coin")[] = ["block", "spike", "coin"];
  const type = types[Math.floor(Math.random() * types.length)];
  const heights = type === "spike" ? 30 : type === "coin" ? 24 : 40;
  const y =
    type === "coin"
      ? GROUND_Y - 60 - Math.random() * 40
      : GROUND_Y - heights;

  return {
    id,
    x: 900,
    y,
    width: type === "spike" ? 30 : 28,
    height: heights,
    type,
  };
}
