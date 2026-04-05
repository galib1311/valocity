export interface Entity {
  x: number;
  y: number;
  z: number; // Height for jumping
  width: number;
  height: number;
  speed: number;
  jumpVelocity: number;
  color: string;
}

export interface GameState {
  score: number;
  distance: number;
  speed: number;
  isGameOver: boolean;
  isPaused: boolean;
  isJumping: boolean;
}

export type InputState = {
  left: boolean;
  right: boolean;
  jump: boolean;
};

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}
