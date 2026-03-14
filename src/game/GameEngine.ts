import { 
  GAME_WIDTH, 
  GAME_HEIGHT, 
  LANE_WIDTH, 
  PLAYER_WIDTH, 
  PLAYER_HEIGHT, 
  ENEMY_WIDTH, 
  ENEMY_HEIGHT,
  INITIAL_SPEED,
  SPEED_INCREMENT,
  MAX_SPEED,
  COLORS
} from './constants';
import { Entity, GameState, InputState } from './types';

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private player: Entity;
  private enemies: Entity[] = [];
  private state: GameState;
  private input: InputState = { left: false, right: false, jump: false };
  private lastTime: number = 0;
  private roadOffset: number = 0;
  private onStateChange: (state: GameState) => void;

  constructor(canvas: HTMLCanvasElement, onStateChange: (state: GameState) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not get canvas context');
    this.ctx = context;
    this.onStateChange = onStateChange;

    this.player = {
      x: (GAME_WIDTH - PLAYER_WIDTH) / 2,
      y: GAME_HEIGHT - PLAYER_HEIGHT - 20,
      z: 0,
      width: PLAYER_WIDTH,
      height: PLAYER_HEIGHT,
      speed: 0,
      jumpVelocity: 0,
      color: COLORS.PLAYER,
    };

    this.state = {
      score: 0,
      distance: 0,
      speed: INITIAL_SPEED,
      isGameOver: false,
      isPaused: false,
      isJumping: false,
    };
  }

  public start() {
    this.lastTime = performance.now();
    requestAnimationFrame(this.loop);
  }

  public setInput(input: InputState) {
    this.input = input;
  }

  public setPlayerColor(color: string) {
    this.player.color = color;
  }

  public restart() {
    this.player.x = (GAME_WIDTH - PLAYER_WIDTH) / 2;
    this.player.z = 0;
    this.player.jumpVelocity = 0;
    this.enemies = [];
    this.state = {
      score: 0,
      distance: 0,
      speed: INITIAL_SPEED,
      isGameOver: false,
      isPaused: false,
      isJumping: false,
    };
    this.roadOffset = 0;
    this.onStateChange(this.state);
  }

  private loop = (time: number) => {
    if (this.state.isGameOver || this.state.isPaused) return;

    const deltaTime = time - this.lastTime;
    this.lastTime = time;

    this.update(deltaTime);
    this.draw();

    requestAnimationFrame(this.loop);
  };

  private update(deltaTime: number) {
    // Update speed
    if (this.state.speed < MAX_SPEED) {
      this.state.speed += SPEED_INCREMENT * deltaTime;
    }

    // Update distance and score
    this.state.distance += this.state.speed * (deltaTime / 16);
    this.state.score = Math.floor(this.state.distance / 10);

    // Road scrolling
    this.roadOffset = (this.roadOffset + this.state.speed) % 100;

    // Player movement
    const moveSpeed = 7;
    if (this.input.left && this.player.x > 0) {
      this.player.x -= moveSpeed;
    }
    if (this.input.right && this.player.x < GAME_WIDTH - PLAYER_WIDTH) {
      this.player.x += moveSpeed;
    }

    // Jump Logic
    const gravity = 0.8;
    const jumpPower = 15;

    if (this.input.jump && this.player.z === 0) {
      this.player.jumpVelocity = jumpPower;
      this.state.isJumping = true;
    }

    if (this.player.z > 0 || this.player.jumpVelocity > 0) {
      this.player.z += this.player.jumpVelocity;
      this.player.jumpVelocity -= gravity;

      if (this.player.z <= 0) {
        this.player.z = 0;
        this.player.jumpVelocity = 0;
        this.state.isJumping = false;
      }
    }

    // Enemy spawning
    if (Math.random() < 0.02) {
      this.spawnEnemy();
    }

    // Enemy movement and cleanup
    this.enemies.forEach((enemy, index) => {
      enemy.y += this.state.speed;
      
      // Collision detection - Only if player is not high in the air
      const isPlayerHighEnough = this.player.z > 20;
      if (!isPlayerHighEnough && this.checkCollision(this.player, enemy)) {
        this.state.isGameOver = true;
        this.onStateChange({ ...this.state });
      }

      if (enemy.y > GAME_HEIGHT) {
        this.enemies.splice(index, 1);
      }
    });

    this.onStateChange({ ...this.state });
  }

  private spawnEnemy() {
    const lane = Math.floor(Math.random() * 3);
    const x = lane * LANE_WIDTH + (LANE_WIDTH - ENEMY_WIDTH) / 2;
    
    // Check if lane is clear
    const tooClose = this.enemies.some(e => e.y < 150 && Math.abs(e.x - x) < 10);
    if (tooClose) return;

    this.enemies.push({
      x,
      y: -ENEMY_HEIGHT,
      z: 0,
      width: ENEMY_WIDTH,
      height: ENEMY_HEIGHT,
      speed: 0,
      jumpVelocity: 0,
      color: COLORS.ENEMY,
    });
  }

  private checkCollision(a: Entity, b: Entity) {
    // Shrink hitboxes slightly for better feel
    const padding = 5;
    return (
      a.x + padding < b.x + b.width - padding &&
      a.x + a.width - padding > b.x + padding &&
      a.y + padding < b.y + b.height - padding &&
      a.y + a.height - padding > b.y + padding
    );
  }

  private draw() {
    this.ctx.fillStyle = COLORS.ROAD;
    this.ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Draw lane markers
    this.ctx.strokeStyle = COLORS.LANE_MARKER;
    this.ctx.setLineDash([40, 60]);
    this.ctx.lineDashOffset = -this.roadOffset;
    this.ctx.lineWidth = 4;

    for (let i = 1; i < 3; i++) {
      this.ctx.beginPath();
      this.ctx.moveTo(i * LANE_WIDTH, 0);
      this.ctx.lineTo(i * LANE_WIDTH, GAME_HEIGHT);
      this.ctx.stroke();
    }

    // Draw enemies first (so player is on top)
    this.enemies.forEach(enemy => {
      this.drawCar(enemy.x, enemy.y, 0, enemy.color, false);
    });

    // Draw player
    this.drawCar(this.player.x, this.player.y, this.player.z, this.player.color, true);
  }

  private drawCar(x: number, y: number, z: number, color: string, isPlayer: boolean) {
    const w = PLAYER_WIDTH;
    const h = PLAYER_HEIGHT;

    // Scale based on height (z)
    const scale = 1 + (z / 200);
    const offsetX = (w * scale - w) / 2;
    const offsetY = (h * scale - h) / 2;

    this.ctx.save();
    this.ctx.translate(x - offsetX, y - offsetY - z);
    this.ctx.scale(scale, scale);

    // Draw Shadow if jumping
    if (z > 0) {
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      this.ctx.beginPath();
      this.ctx.ellipse(w / 2, h / 2 + z/scale, w / 2, h / 4, 0, 0, Math.PI * 2);
      this.ctx.fill();
    }

    // 1. Wheels with Rims
    const wheelW = 8;
    const wheelH = 15;
    const drawWheel = (wx: number, wy: number) => {
      // Tire
      this.ctx.fillStyle = '#111';
      this.ctx.fillRect(wx, wy, wheelW, wheelH);
      // Rim
      this.ctx.fillStyle = '#444';
      this.ctx.fillRect(wx + 2, wy + 2, wheelW - 4, wheelH - 4);
      this.ctx.fillStyle = '#888';
      this.ctx.fillRect(wx + 3, wy + 5, wheelW - 6, 2);
    };

    drawWheel(-2, 10); // Top Left
    drawWheel(w - wheelW + 2, 10); // Top Right
    drawWheel(-2, h - 25); // Bottom Left
    drawWheel(w - wheelW + 2, h - 25); // Bottom Right

    // 2. Main Body with Metallic Gradient
    const bodyGrad = this.ctx.createLinearGradient(0, 0, w, 0);
    bodyGrad.addColorStop(0, color);
    bodyGrad.addColorStop(0.5, this.lightenColor(color, 20));
    bodyGrad.addColorStop(1, color);
    
    this.ctx.fillStyle = bodyGrad;
    this.ctx.beginPath();
    this.ctx.roundRect(0, 0, w, h, 10);
    this.ctx.fill();

    // Subtle border for visibility
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    this.ctx.lineWidth = 1;
    this.ctx.stroke();

    // 3. Side Mirrors
    this.ctx.fillStyle = color;
    this.ctx.fillRect(-4, 25, 4, 8); // Left
    this.ctx.fillRect(w, 25, 4, 8); // Right

    // 4. Roof / Cabin
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    this.ctx.beginPath();
    this.ctx.roundRect(4, 15, w - 8, h - 35, 6);
    this.ctx.fill();

    // 5. Windows with Reflections
    // Front Windshield
    const glassGrad = this.ctx.createLinearGradient(0, 20, 0, 40);
    glassGrad.addColorStop(0, 'rgba(135, 206, 235, 0.9)');
    glassGrad.addColorStop(1, 'rgba(70, 130, 180, 0.9)');
    
    this.ctx.fillStyle = glassGrad;
    this.ctx.beginPath();
    this.ctx.moveTo(6, 20);
    this.ctx.lineTo(w - 6, 20);
    this.ctx.lineTo(w - 9, 38);
    this.ctx.lineTo(9, 38);
    this.ctx.closePath();
    this.ctx.fill();

    // Window Shine
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(12, 22);
    this.ctx.lineTo(25, 35);
    this.ctx.stroke();

    // Rear Window
    this.ctx.beginPath();
    this.ctx.moveTo(9, h - 28);
    this.ctx.lineTo(w - 9, h - 28);
    this.ctx.lineTo(w - 6, h - 15);
    this.ctx.lineTo(6, h - 15);
    this.ctx.closePath();
    this.ctx.fill();

    // 6. Spoiler
    this.ctx.fillStyle = this.darkenColor(color, 20);
    this.ctx.fillRect(2, h - 8, w - 4, 6); // Spoiler plate
    this.ctx.fillRect(5, h - 12, 3, 4); // Left support
    this.ctx.fillRect(w - 8, h - 12, 3, 4); // Right support

    // 7. Lights & Beams
    if (isPlayer) {
      // Headlight Beams (Subtle)
      const beamGrad = this.ctx.createRadialGradient(w/2, 0, 0, w/2, 0, 100);
      beamGrad.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
      beamGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      this.ctx.fillStyle = beamGrad;
      this.ctx.beginPath();
      this.ctx.moveTo(5, 5);
      this.ctx.lineTo(-20, -80);
      this.ctx.lineTo(w + 20, -80);
      this.ctx.lineTo(w - 5, 5);
      this.ctx.fill();

      // Headlights (Glowing)
      this.ctx.shadowBlur = 20;
      this.ctx.shadowColor = '#fff';
      this.ctx.fillStyle = '#fff';
      this.ctx.beginPath();
      this.ctx.roundRect(4, 2, 12, 6, 2);
      this.ctx.roundRect(w - 16, 2, 12, 6, 2);
      this.ctx.fill();
      this.ctx.shadowBlur = 0;
    } else {
      // Taillights
      this.ctx.shadowBlur = 10;
      this.ctx.shadowColor = '#f00';
      this.ctx.fillStyle = '#f00';
      this.ctx.fillRect(4, h - 6, 12, 4);
      this.ctx.fillRect(w - 16, h - 6, 12, 4);
      this.ctx.shadowBlur = 0;
    }

    // 8. Body Shine (Premium Reflection)
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    this.ctx.fillRect(w * 0.2, 5, 2, h - 10);

    this.ctx.restore();
  }

  // Helper to lighten color
  private lightenColor(col: string, amt: number) {
    let usePound = false;
    if (col[0] === "#") {
      col = col.slice(1);
      usePound = true;
    }
    const num = parseInt(col, 16);
    let r = (num >> 16) + amt;
    if (r > 255) r = 255;
    else if (r < 0) r = 0;
    let b = ((num >> 8) & 0x00FF) + amt;
    if (b > 255) b = 255;
    else if (b < 0) b = 0;
    let g = (num & 0x0000FF) + amt;
    if (g > 255) g = 255;
    else if (g < 0) g = 0;
    return (usePound ? "#" : "") + (g | (b << 8) | (r << 16)).toString(16).padStart(6, '0');
  }

  // Helper to darken color
  private darkenColor(col: string, amt: number) {
    return this.lightenColor(col, -amt);
  }
}
