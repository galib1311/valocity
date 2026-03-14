import React, { useEffect, useRef, useState } from 'react';
import { GameEngine } from './game/GameEngine';
import { GameState } from './game/types';
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from './game/constants';
import { Trophy, Play, RotateCcw, Pause, Activity, Gauge, Palette } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const CAR_COLORS = [
  { name: 'Stealth', value: '#000000' },
  { name: 'Neon', value: '#00ff00' },
  { name: 'Fury', value: '#ff4444' },
  { name: 'Bolt', value: '#0088ff' },
  { name: 'Flash', value: '#ffff00' },
  { name: 'Void', value: '#aa00ff' },
];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [gameState, setGameState] = useState<GameState>({
    score: 0,
    distance: 0,
    speed: 0,
    isGameOver: false,
    isPaused: false,
    isJumping: false,
  });
  const [highScore, setHighScore] = useState<number>(0);
  const [carColor, setCarColor] = useState<string>(() => {
    return localStorage.getItem('car_game_color') || COLORS.PLAYER;
  });

  useEffect(() => {
    const saved = localStorage.getItem('car_game_high_score');
    if (saved) setHighScore(parseInt(saved, 10));
  }, []);

  useEffect(() => {
    if (gameState.score > highScore) {
      setHighScore(gameState.score);
      localStorage.setItem('car_game_high_score', gameState.score.toString());
    }
  }, [gameState.score, highScore]);

  useEffect(() => {
    if (canvasRef.current && !engineRef.current) {
      const engine = new GameEngine(canvasRef.current, setGameState);
      engineRef.current = engine;
      engine.setPlayerColor(carColor);
      engine.start();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!engineRef.current) return;
      if (e.key === 'ArrowLeft' || e.key === 'a') engineRef.current.setInput({ left: true, right: false, jump: false });
      if (e.key === 'ArrowRight' || e.key === 'd') engineRef.current.setInput({ left: false, right: true, jump: false });
      if (e.key.toLowerCase() === 'v') engineRef.current.setInput({ left: false, right: false, jump: true });
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (!engineRef.current) return;
      if (e.key === 'ArrowLeft' || e.key === 'a') engineRef.current.setInput({ left: false, right: false, jump: false });
      if (e.key === 'ArrowRight' || e.key === 'd') engineRef.current.setInput({ left: false, right: false, jump: false });
      if (e.key.toLowerCase() === 'v') engineRef.current.setInput({ left: false, right: false, jump: false });
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const handleRestart = () => {
    if (engineRef.current) {
      engineRef.current.restart();
      engineRef.current.start();
    }
  };

  const handleColorChange = (color: string) => {
    setCarColor(color);
    localStorage.setItem('car_game_color', color);
    if (engineRef.current) {
      engineRef.current.setPlayerColor(color);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center p-4 font-mono">
      <div className="relative flex flex-col md:flex-row gap-8 items-start">
        
        {/* Left Sidebar - Stats */}
        <div className="w-full md:w-48 flex flex-col gap-4">
          <div className="bg-[#151619] border border-white/10 p-4 rounded-xl shadow-2xl">
            <div className="flex items-center gap-2 text-xs text-zinc-500 uppercase tracking-widest mb-2">
              <Activity size={14} />
              <span>Telemetry</span>
            </div>
            <div className="space-y-4">
              <div>
                <div className="text-[10px] text-zinc-500 uppercase mb-1">Velocity</div>
                <div className="text-2xl font-bold text-[#00ff00] flex items-baseline gap-1">
                  {Math.floor(gameState.speed * 20)} <span className="text-xs font-normal opacity-50">KM/H</span>
                </div>
              </div>
              <div>
                <div className="text-[10px] text-zinc-500 uppercase mb-1">Distance</div>
                <div className="text-xl font-bold">
                  {Math.floor(gameState.distance).toLocaleString()} <span className="text-xs font-normal opacity-50">M</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#151619] border border-white/10 p-4 rounded-xl shadow-2xl">
            <div className="flex items-center gap-2 text-xs text-zinc-500 uppercase tracking-widest mb-2">
              <Trophy size={14} />
              <span>Ranking</span>
            </div>
            <div className="space-y-3">
              <div>
                <div className="text-[10px] text-zinc-500 uppercase mb-1">Current Score</div>
                <div className="text-2xl font-bold text-white">
                  {gameState.score.toLocaleString()}
                </div>
              </div>
              <div className="pt-2 border-t border-white/5">
                <div className="text-[10px] text-[#00ff00] uppercase mb-1">High Score</div>
                <div className="text-xl font-bold text-white flex items-center gap-2">
                  <Trophy size={16} className="text-[#00ff00]" />
                  {highScore.toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#151619] border border-white/10 p-4 rounded-xl shadow-2xl">
            <div className="flex items-center gap-2 text-xs text-zinc-500 uppercase tracking-widest mb-3">
              <Palette size={14} />
              <span>Garage</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {CAR_COLORS.map((color) => (
                <button
                  key={color.value}
                  onClick={() => handleColorChange(color.value)}
                  className={`w-full aspect-square rounded-md border-2 transition-all ${
                    carColor === color.value 
                      ? 'border-white scale-110 shadow-[0_0_10px_rgba(255,255,255,0.3)]' 
                      : 'border-transparent hover:border-white/30'
                  }`}
                  style={{ backgroundColor: color.value }}
                  title={color.name}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Main Game View */}
        <div className="relative bg-[#151619] p-2 rounded-2xl border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.5)]">
          <div className="absolute -top-3 left-6 px-3 py-1 bg-[#00ff00] text-black text-[10px] font-bold uppercase tracking-tighter rounded-sm z-10">
            Live Feed // System Active
          </div>
          
          <canvas
            ref={canvasRef}
            width={GAME_WIDTH}
            height={GAME_HEIGHT}
            className="rounded-lg bg-black cursor-none"
            style={{ width: GAME_WIDTH, height: GAME_HEIGHT }}
          />

          {/* Game Over Overlay */}
          <AnimatePresence>
            {gameState.isGameOver && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center rounded-lg z-20"
              >
                <motion.div
                  initial={{ scale: 0.9, y: 20 }}
                  animate={{ scale: 1, y: 0 }}
                  className="text-center p-8"
                >
                  <div className="text-[#ff4444] text-5xl font-black uppercase italic mb-8 tracking-tighter">
                    End Game
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="bg-white/5 p-4 rounded-lg border border-white/10">
                      <div className="text-[10px] text-zinc-500 uppercase mb-1">Final Score</div>
                      <div className="text-2xl font-bold">{gameState.score}</div>
                    </div>
                    <div className="bg-white/5 p-4 rounded-lg border border-white/10">
                      <div className="text-[10px] text-zinc-500 uppercase mb-1">Max Speed</div>
                      <div className="text-2xl font-bold">{Math.floor(gameState.speed * 20)}</div>
                    </div>
                  </div>

                  <div className="bg-[#00ff00]/10 p-4 rounded-lg border border-[#00ff00]/20 mb-8">
                    <div className="text-[10px] text-[#00ff00] uppercase mb-1 flex items-center justify-center gap-1">
                      <Trophy size={10} />
                      Personal Best
                    </div>
                    <div className="text-3xl font-bold text-white">{highScore}</div>
                  </div>

                  <button
                    onClick={handleRestart}
                    className="group flex items-center gap-3 bg-[#00ff00] text-black px-8 py-4 rounded-full font-bold uppercase tracking-widest hover:scale-105 transition-transform active:scale-95"
                  >
                    <RotateCcw size={20} className="group-hover:rotate-180 transition-transform duration-500" />
                    Play Again
                  </button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Mobile Controls */}
          <div className="md:hidden absolute bottom-4 left-0 right-0 flex justify-between px-4 gap-4">
            <div className="flex gap-4">
              <button 
                className="w-16 h-16 bg-white/10 backdrop-blur-md rounded-full border border-white/20 flex items-center justify-center active:bg-[#00ff00]/20"
                onTouchStart={() => engineRef.current?.setInput({ left: true, right: false, jump: false })}
                onTouchEnd={() => engineRef.current?.setInput({ left: false, right: false, jump: false })}
              >
                <div className="w-0 h-0 border-t-[10px] border-t-transparent border-r-[20px] border-r-white border-b-[10px] border-b-transparent" />
              </button>
              <button 
                className="w-16 h-16 bg-white/10 backdrop-blur-md rounded-full border border-white/20 flex items-center justify-center active:bg-[#00ff00]/20"
                onTouchStart={() => engineRef.current?.setInput({ left: false, right: true, jump: false })}
                onTouchEnd={() => engineRef.current?.setInput({ left: false, right: false, jump: false })}
              >
                <div className="w-0 h-0 border-t-[10px] border-t-transparent border-l-[20px] border-l-white border-b-[10px] border-b-transparent" />
              </button>
            </div>
            
            <button 
              className="w-20 h-20 bg-[#00ff00]/20 backdrop-blur-md rounded-full border border-[#00ff00]/40 flex flex-col items-center justify-center active:bg-[#00ff00]/40"
              onTouchStart={() => engineRef.current?.setInput({ left: false, right: false, jump: true })}
              onTouchEnd={() => engineRef.current?.setInput({ left: false, right: false, jump: false })}
            >
              <span className="text-[10px] font-bold text-[#00ff00] uppercase">Jump</span>
              <span className="text-xl font-black text-[#00ff00]">V</span>
            </button>
          </div>
        </div>

        {/* Right Sidebar - Instructions */}
        <div className="w-full md:w-48 space-y-4">
          <div className="bg-[#151619] border border-white/10 p-4 rounded-xl shadow-2xl">
            <div className="flex items-center gap-2 text-xs text-zinc-500 uppercase tracking-widest mb-4">
              <Activity size={14} />
              <span>Controls</span>
            </div>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-zinc-500">Steer Left</span>
                <span className="bg-white/10 px-2 py-1 rounded">A / ←</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-500">Steer Right</span>
                <span className="bg-white/10 px-2 py-1 rounded">D / →</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#00ff00]">Jump</span>
                <span className="bg-[#00ff00]/20 text-[#00ff00] px-2 py-1 rounded border border-[#00ff00]/20 font-bold">V</span>
              </div>
            </div>
          </div>

          <div className="p-4 border border-dashed border-white/10 rounded-xl">
            <div className="text-[10px] text-zinc-500 uppercase leading-relaxed">
              Warning: High speed maneuvers required. Avoid all civilian traffic. System updates in real-time.
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
