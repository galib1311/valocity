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
import { Entity, GameState, InputState, Particle } from './types';

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private player: Entity;
  private enemies: Entity[] = [];
  private particles: Particle[] = [];
  private state: GameState;
  private input: InputState = { left: false, right: false, jump: false };
  private lastTime: number = 0;
  private roadOffset: number = 0;
  private onStateChange: (state: GameState) => void;
  private explosionTriggered: boolean = false;
  private collidedEnemy: Entity | null = null;

  constructor(canvas: HTMLCanvasElement, onStateChange: (state: GameState) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context not supported');
    this.ctx = ctx;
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

  public setInput(input: InputState) { this.input = input; }
  public setPlayerColor(color: string) { this.player.color = color; }
  public setPaused(paused: boolean) { 
    this.state.isPaused = paused; 
    if (!paused) {
      this.lastTime = performance.now();
      requestAnimationFrame(this.loop);
    }
  }

  public restart() {
    this.player.x = (GAME_WIDTH - PLAYER_WIDTH) / 2;
    this.player.z = 0;
    this.player.jumpVelocity = 0;
    this.enemies = [];
    this.particles = [];
    this.explosionTriggered = false;
    this.collidedEnemy = null;
    this.state = { score: 0, distance: 0, speed: INITIAL_SPEED, isGameOver: false, isPaused: false, isJumping: false };
    this.roadOffset = 0;
    this.onStateChange(this.state);
  }

  private loop = (time: number) => {
    if (this.state.isPaused) return;
    const deltaTime = time - this.lastTime;
    this.lastTime = time;
    this.update(deltaTime);
    this.draw();
    if (!this.state.isGameOver || this.particles.length > 0) {
      requestAnimationFrame(this.loop);
    }
  };

  private createExplosion(x: number, y: number, color: string, isContinuous: boolean = false) {
    // 1. Bright Flash/Core particles (only on initial blast)
    if (!isContinuous) {
      for (let i = 0; i < 20; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 12 + 4;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1.0,
          color: '#ffffff',
          size: Math.random() * 8 + 4
        });
      }
    }

    // 2. Fire particles (Orange/Red)
    const fireCount = isContinuous ? 5 : 40;
    for (let i = 0; i < fireCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * (isContinuous ? 4 : 10) + 2;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (isContinuous ? 2 : 0), // Fire goes up slightly if continuous
        life: 1.0,
        color: Math.random() > 0.5 ? '#ffaa00' : '#ff4400',
        size: Math.random() * (isContinuous ? 8 : 12) + 4
      });
    }

    // 3. Smoke particles (Gray/Black)
    const smokeCount = isContinuous ? 2 : 30;
    for (let i = 0; i < smokeCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 4 + 1;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1,
        life: 1.5,
        color: '#333333',
        size: Math.random() * 15 + 10
      });
    }

    // 4. Sparks (only on initial blast)
    if (!isContinuous) {
      for (let i = 0; i < 20; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 15 + 10;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.8,
          color: '#ffff00',
          size: Math.random() * 3 + 1
        });
      }
    }
  }

  private update(deltaTime: number) {
    if (this.state.isGameOver) {
      // Update particles with physics
      this.particles = this.particles.filter(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.life -= 0.025;
        if (p.color === '#333333') {
          p.size += 0.2;
        } else {
          p.size *= 0.95;
        }
        return p.life > 0 && p.size > 0.1;
      });
      return;
    }

    if (this.explosionTriggered) {
      // Keep spawning fire at collision point
      const centerX = (this.player.x + PLAYER_WIDTH/2 + this.collidedEnemy!.x + ENEMY_WIDTH/2) / 2;
      const centerY = (this.player.y + PLAYER_HEIGHT/2 + this.collidedEnemy!.y + ENEMY_HEIGHT/2) / 2;
      this.createExplosion(centerX, centerY, '#ff0000', true);
      
      // Update particles
      this.particles = this.particles.filter(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.life -= 0.025;
        if (p.color === '#333333') p.size += 0.2;
        else p.size *= 0.95;
        return p.life > 0 && p.size > 0.1;
      });
      
      // Stop movement
      this.state.speed *= 0.9;
      return;
    }

    if (this.state.speed < MAX_SPEED) this.state.speed += SPEED_INCREMENT * deltaTime;
    this.state.distance += this.state.speed * (deltaTime / 16);
    this.state.score = Math.floor(this.state.distance / 10);
    this.roadOffset = (this.roadOffset + this.state.speed) % 200;

    const moveSpeed = 7;
    if (this.input.left && this.player.x > 0) this.player.x -= moveSpeed;
    if (this.input.right && this.player.x < GAME_WIDTH - PLAYER_WIDTH) this.player.x += moveSpeed;

    if (this.input.jump && this.player.z === 0) {
      this.player.jumpVelocity = 15;
      this.state.isJumping = true;
    }

    if (this.player.z > 0 || this.player.jumpVelocity > 0) {
      this.player.z += this.player.jumpVelocity;
      this.player.jumpVelocity -= 0.8;
      if (this.player.z <= 0) {
        this.player.z = 0;
        this.player.jumpVelocity = 0;
        this.state.isJumping = false;
      }
    }

    if (Math.random() < 0.02) this.spawnEnemy();

    this.enemies.forEach((enemy, index) => {
      enemy.y += this.state.speed;
      if (this.player.z < 20 && this.checkCollision(this.player, enemy)) {
        if (!this.explosionTriggered) {
          this.collidedEnemy = enemy;
          const centerX = (this.player.x + PLAYER_WIDTH/2 + enemy.x + ENEMY_WIDTH/2) / 2;
          const centerY = (this.player.y + PLAYER_HEIGHT/2 + enemy.y + ENEMY_HEIGHT/2) / 2;
          this.createExplosion(centerX, centerY, '#ff0000');
          this.explosionTriggered = true;
          // Small delay before showing game over UI
          setTimeout(() => {
            this.state.isGameOver = true;
            this.onStateChange({ ...this.state });
          }, 800);
        }
      }
      if (enemy.y > GAME_HEIGHT + 100) this.enemies.splice(index, 1);
    });

    this.onStateChange({ ...this.state });
  }

  private spawnEnemy() {
    const lane = Math.floor(Math.random() * 3);
    const x = lane * LANE_WIDTH + (LANE_WIDTH - ENEMY_WIDTH) / 2;
    if (this.enemies.some(e => e.y < 150 && Math.abs(e.x - x) < 10)) return;
    this.enemies.push({ x, y: -100, z: 0, width: ENEMY_WIDTH, height: ENEMY_HEIGHT, speed: 0, jumpVelocity: 0, color: COLORS.ENEMY });
  }

  private checkCollision(a: Entity, b: Entity) {
    const p = 5;
    return a.x + p < b.x + b.width - p && a.x + a.width - p > b.x + p && a.y + p < b.y + b.height - p && a.y + a.height - p > b.y + p;
  }

  private lightenColor(color: string, percent: number) {
    const num = parseInt(color.replace('#', ''), 16),
      amt = Math.round(2.55 * percent),
      R = (num >> 16) + amt,
      G = (num >> 8 & 0x00FF) + amt,
      B = (num & 0x0000FF) + amt;
    return '#' + (0x1000000 + (R < 255 ? R < 0 ? 0 : R : 255) * 0x10000 + (G < 255 ? G < 0 ? 0 : G : 255) * 0x100 + (B < 255 ? B < 0 ? 0 : B : 255)).toString(16).slice(1);
  }

  private darkenColor(color: string, percent: number) {
    const num = parseInt(color.replace('#', ''), 16),
      amt = Math.round(2.55 * percent),
      R = (num >> 16) - amt,
      G = (num >> 8 & 0x00FF) - amt,
      B = (num & 0x0000FF) - amt;
    return '#' + (0x1000000 + (R < 255 ? R < 0 ? 0 : R : 255) * 0x10000 + (G < 255 ? G < 0 ? 0 : G : 255) * 0x100 + (B < 255 ? B < 0 ? 0 : B : 255)).toString(16).slice(1);
  }

  private drawCar(x: number, y: number, width: number, height: number, color: string, isPlayer: boolean, isDamaged: boolean = false) {
    const ctx = this.ctx;
    
    // Shadow
    ctx.shadowBlur = 15;
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    
    // Main body with gradient
    const gradient = ctx.createLinearGradient(x, y, x + width, y);
    let baseColor = color.startsWith('#') ? color : '#00ff00';
    if (isDamaged) baseColor = '#222222'; // Burnt look
    
    gradient.addColorStop(0, baseColor);
    gradient.addColorStop(0.5, this.lightenColor(baseColor, 20));
    gradient.addColorStop(1, baseColor);
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 10);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Side Mirrors
    ctx.fillStyle = baseColor;
    ctx.fillRect(x - 6, y + 15, 6, 8); // Left
    ctx.fillRect(x + width, y + 15, 6, 8); // Right

    // Roof/Cabin
    const cabinGradient = ctx.createLinearGradient(x, y, x, y + height);
    cabinGradient.addColorStop(0, 'rgba(30,30,30,0.8)');
    cabinGradient.addColorStop(1, 'rgba(0,0,0,0.9)');
    
    ctx.fillStyle = cabinGradient;
    ctx.beginPath();
    const cabinY = isPlayer ? y + 12 : y + height - 32;
    ctx.roundRect(x + 4, cabinY, width - 8, 20, 5);
    ctx.fill();

    // Spoiler (if player)
    if (isPlayer) {
      ctx.fillStyle = this.darkenColor(baseColor, 30);
      ctx.fillRect(x - 2, y + height - 8, width + 4, 6);
    }

    // Wheels with detail
    const drawWheel = (wx: number, wy: number) => {
      ctx.fillStyle = '#1a1a1a';
      ctx.beginPath();
      ctx.roundRect(wx, wy, 6, 14, 3);
      ctx.fill();
      // Rim
      ctx.strokeStyle = '#444';
      ctx.lineWidth = 1;
      ctx.strokeRect(wx + 2, wy + 3, 2, 8);
    };

    drawWheel(x - 6, y + 8);
    drawWheel(x + width, y + 8);
    drawWheel(x - 6, y + height - 22);
    drawWheel(x + width, y + height - 22);

    // Lights
    if (isPlayer) {
      // Headlights
      ctx.fillStyle = '#fff';
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#fff';
      ctx.fillRect(x + 4, y + 2, 10, 4);
      ctx.fillRect(x + width - 14, y + 2, 10, 4);
      
      // Tail lights
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#ff0000';
      ctx.fillStyle = '#ff0000';
      ctx.fillRect(x + 4, y + height - 4, 10, 4);
      ctx.fillRect(x + width - 14, y + height - 4, 10, 4);
    } else {
      ctx.fillStyle = '#ff4444';
      ctx.fillRect(x + 4, y + 2, 10, 4);
      ctx.fillRect(x + width - 14, y + 2, 10, 4);
    }
    
    ctx.shadowBlur = 0;
  }

  private draw() {
    const ctx = this.ctx;
    ctx.fillStyle = COLORS.ROAD;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Draw Lane Markers
    ctx.fillStyle = COLORS.LANE_MARKER;
    for (let i = 1; i < 3; i++) {
      const x = i * LANE_WIDTH - 2;
      for (let y = -200 + (this.roadOffset % 200); y < GAME_HEIGHT; y += 200) {
        ctx.fillRect(x, y, 4, 100);
      }
    }

    // Draw Enemies
    this.enemies.forEach(e => {
      this.drawCar(e.x, e.y, e.width, e.height, e.color, false);
    });

    // Draw Player
    const visualY = this.player.y - (this.player.z * 1.5);
    
    // Shadow
    if (this.player.z > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(this.player.x + this.player.width/2, this.player.y + this.player.height, 20, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player Car
    const isPlayerDamaged = this.explosionTriggered;
    this.drawCar(this.player.x, visualY, this.player.width, this.player.height, this.player.color, true, isPlayerDamaged);

    // Draw Particles
    this.particles.forEach(p => {
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1.0;
  }
}
