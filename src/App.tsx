import React, { useEffect, useRef, useState } from 'react';
import { GameEngine } from './game/GameEngine';
import { GameState } from './game/types';
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from './game/constants';
import { Trophy, Play, RotateCcw, Pause, Activity, Gauge, Palette, Settings, Zap } from 'lucide-react';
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
  const [gameStarted, setGameStarted] = useState(false);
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
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!engineRef.current) return;
      if (e.key === 'ArrowLeft' || e.key === 'a') engineRef.current.setInput({ left: true, right: false, jump: false });
      if (e.key === 'ArrowRight' || e.key === 'd') engineRef.current.setInput({ left: false, right: true, jump: false });
      if (e.key.toLowerCase() === 'v' || e.key === ' ') engineRef.current.setInput({ left: false, right: false, jump: true });
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (!engineRef.current) return;
      if (e.key === 'ArrowLeft' || e.key === 'a') engineRef.current.setInput({ left: false, right: false, jump: false });
      if (e.key === 'ArrowRight' || e.key === 'd') engineRef.current.setInput({ left: false, right: false, jump: false });
      if (e.key.toLowerCase() === 'v' || e.key === ' ') engineRef.current.setInput({ left: false, right: false, jump: false });
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const handleStart = () => {
    setGameStarted(true);
    if (engineRef.current) {
      engineRef.current.start();
    }
  };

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

  const handlePause = () => {
    if (engineRef.current) {
      const newState = !gameState.isPaused;
      engineRef.current.setPaused(newState);
      setGameState(prev => ({ ...prev, isPaused: newState }));
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white flex items-center justify-center p-4 font-mono overflow-hidden">
      {/* Background Glow */}
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_50%_50%,#1a1a1a_0%,#000_100%)] pointer-events-none" />
      
      <div className="relative flex flex-col lg:flex-row gap-8 items-center lg:items-start max-w-7xl w-full justify-center">
        
        {/* Left Sidebar - Stats */}
        <AnimatePresence>
          {gameStarted && (
            <motion.div 
              initial={{ x: -100, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              className="w-full lg:w-64 flex flex-col gap-4 z-10"
            >
              <div className="bg-[#111] border border-white/10 p-5 rounded-2xl shadow-2xl backdrop-blur-md">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2 text-xs text-emerald-500 uppercase tracking-widest font-bold">
                    <Activity size={16} />
                    <span>Telemetry</span>
                  </div>
                  <button 
                    onClick={handlePause}
                    className="p-2 hover:bg-white/10 rounded-lg transition-colors text-zinc-400 hover:text-white"
                  >
                    <Pause size={16} fill={gameState.isPaused ? "currentColor" : "none"} />
                  </button>
                </div>
                <div className="space-y-6">
                  <div>
                    <div className="text-[10px] text-zinc-500 uppercase mb-1 tracking-tighter">Velocity</div>
                    <div className="text-4xl font-black text-emerald-400 flex items-baseline gap-1 italic">
                      {Math.floor(gameState.speed * 20)} <span className="text-xs font-normal opacity-50 not-italic">KM/H</span>
                    </div>
                    <div className="w-full h-1 bg-white/5 mt-2 rounded-full overflow-hidden">
                      <motion.div 
                        className="h-full bg-emerald-500"
                        animate={{ width: `${(gameState.speed / 15) * 100}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-zinc-500 uppercase mb-1 tracking-tighter">Distance Travelled</div>
                    <div className="text-2xl font-bold text-white">
                      {Math.floor(gameState.distance).toLocaleString()} <span className="text-xs font-normal opacity-50">M</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-[#111] border border-white/10 p-5 rounded-2xl shadow-2xl backdrop-blur-md">
                <div className="flex items-center gap-2 text-xs text-amber-500 uppercase tracking-widest mb-4 font-bold">
                  <Trophy size={16} />
                  <span>Ranking</span>
                </div>
                <div className="space-y-4">
                  <div>
                    <div className="text-[10px] text-zinc-500 uppercase mb-1">Session Score</div>
                    <div className="text-3xl font-black text-white">
                      {gameState.score.toLocaleString()}
                    </div>
                  </div>
                  <div className="pt-4 border-t border-white/5">
                    <div className="text-[10px] text-amber-500 uppercase mb-1">Global Best</div>
                    <div className="text-xl font-bold text-white flex items-center gap-2">
                      <Zap size={16} className="text-amber-500 fill-amber-500" />
                      {highScore.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Game View */}
        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500 to-blue-500 rounded-2xl blur opacity-20 group-hover:opacity-40 transition duration-1000"></div>
          
          <div className="relative bg-[#000] p-1 rounded-2xl border border-white/10 shadow-2xl overflow-hidden">
            <div className="absolute top-4 left-6 px-3 py-1 bg-emerald-500 text-black text-[10px] font-black uppercase tracking-widest rounded-sm z-10 animate-pulse">
              System: {gameState.isPaused ? 'Paused' : 'Online'} // 2D Canvas
            </div>
            
            <canvas
              ref={canvasRef}
              width={GAME_WIDTH}
              height={GAME_HEIGHT}
              className="rounded-xl bg-black cursor-none"
              style={{ width: GAME_WIDTH, height: GAME_HEIGHT }}
            />

            {/* Mobile/On-Screen Controls Overlay */}
            {gameStarted && !gameState.isGameOver && (
              <div className="absolute inset-0 pointer-events-none flex flex-col justify-end p-6 gap-4">
                <div className="flex justify-between items-end pointer-events-auto">
                  <div className="flex gap-4">
                    <button 
                      className="w-20 h-20 bg-white/5 backdrop-blur-md rounded-2xl border border-white/10 flex items-center justify-center active:bg-emerald-500/20 active:scale-95 transition-all select-none"
                      onTouchStart={() => engineRef.current?.setInput({ left: true, right: false, jump: false })}
                      onTouchEnd={() => engineRef.current?.setInput({ left: false, right: false, jump: false })}
                      onMouseDown={() => engineRef.current?.setInput({ left: true, right: false, jump: false })}
                      onMouseUp={() => engineRef.current?.setInput({ left: false, right: false, jump: false })}
                      onMouseLeave={() => engineRef.current?.setInput({ left: false, right: false, jump: false })}
                    >
                      <div className="w-0 h-0 border-t-[12px] border-t-transparent border-r-[24px] border-r-white border-b-[12px] border-b-transparent" />
                    </button>
                    <button 
                      className="w-20 h-20 bg-white/5 backdrop-blur-md rounded-2xl border border-white/10 flex items-center justify-center active:bg-emerald-500/20 active:scale-95 transition-all select-none"
                      onTouchStart={() => engineRef.current?.setInput({ left: false, right: true, jump: false })}
                      onTouchEnd={() => engineRef.current?.setInput({ left: false, right: false, jump: false })}
                      onMouseDown={() => engineRef.current?.setInput({ left: false, right: true, jump: false })}
                      onMouseUp={() => engineRef.current?.setInput({ left: false, right: false, jump: false })}
                      onMouseLeave={() => engineRef.current?.setInput({ left: false, right: false, jump: false })}
                    >
                      <div className="w-0 h-0 border-t-[12px] border-t-transparent border-l-[24px] border-l-white border-b-[12px] border-b-transparent" />
                    </button>
                  </div>
                  
                  <button 
                    className="w-24 h-24 bg-emerald-500/10 backdrop-blur-md rounded-3xl border border-emerald-500/20 flex flex-col items-center justify-center active:bg-emerald-500/30 active:scale-95 transition-all select-none"
                    onTouchStart={() => engineRef.current?.setInput({ left: false, right: false, jump: true })}
                    onTouchEnd={() => engineRef.current?.setInput({ left: false, right: false, jump: false })}
                    onMouseDown={() => engineRef.current?.setInput({ left: false, right: false, jump: true })}
                    onMouseUp={() => engineRef.current?.setInput({ left: false, right: false, jump: false })}
                    onMouseLeave={() => engineRef.current?.setInput({ left: false, right: false, jump: false })}
                  >
                    <Zap size={24} className="text-emerald-500 mb-1" />
                    <span className="text-[10px] font-black text-emerald-500 uppercase">Jump</span>
                  </button>
                </div>
              </div>
            )}

            {/* Start Screen Overlay */}
            <AnimatePresence>
              {!gameStarted && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center rounded-xl z-30 p-8 text-center"
                >
                  <motion.div
                    initial={{ y: -50, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.2 }}
                  >
                    <h1 className="text-6xl font-black italic tracking-tighter text-white mb-2 uppercase">
                      Velocity <span className="text-emerald-500">Neon</span>
                    </h1>
                    <p className="text-zinc-500 text-sm mb-12 tracking-[0.3em] uppercase">Endless Car Racer</p>
                  </motion.div>

                  <motion.div 
                    className="grid grid-cols-2 gap-4 w-full max-w-xs mb-12"
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.4 }}
                  >
                    <div className="bg-white/5 p-4 rounded-xl border border-white/10">
                      <div className="text-[10px] text-zinc-500 uppercase mb-1">High Score</div>
                      <div className="text-xl font-bold">{highScore}</div>
                    </div>
                    <div className="bg-white/5 p-4 rounded-xl border border-white/10">
                      <div className="text-[10px] text-zinc-500 uppercase mb-1">Engine</div>
                      <div className="text-xl font-bold text-emerald-500">2D Canvas</div>
                    </div>
                  </motion.div>

                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleStart}
                    className="group relative px-12 py-4 bg-emerald-500 text-black font-black uppercase tracking-widest rounded-full overflow-hidden transition-all hover:shadow-[0_0_30px_rgba(16,185,129,0.5)]"
                  >
                    <span className="relative z-10 flex items-center gap-2">
                      <Play size={20} fill="currentColor" />
                      Initiate Drive
                    </span>
                  </motion.button>

                  <div className="mt-12 text-[10px] text-zinc-600 uppercase tracking-widest space-y-2">
                    <p>Use Arrows or WASD to Steer</p>
                    <p>Press Space or V to Jump</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Game Over Overlay */}
            <AnimatePresence>
              {gameState.isGameOver && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/95 backdrop-blur-md flex flex-col items-center justify-center rounded-xl z-40 p-8"
                >
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="text-center w-full max-w-sm"
                  >
                    <div className="text-red-500 text-6xl font-black uppercase italic mb-2 tracking-tighter">
                      End Game
                    </div>
                    <div className="text-zinc-500 text-xs uppercase tracking-[0.5em] mb-12">System Failure</div>
                    
                    <div className="grid grid-cols-2 gap-4 mb-8">
                      <div className="bg-white/5 p-6 rounded-2xl border border-white/10">
                        <div className="text-[10px] text-zinc-500 uppercase mb-1">Final Score</div>
                        <div className="text-3xl font-black">{gameState.score}</div>
                      </div>
                      <div className="bg-white/5 p-6 rounded-2xl border border-white/10">
                        <div className="text-[10px] text-zinc-500 uppercase mb-1">Distance</div>
                        <div className="text-3xl font-black">{Math.floor(gameState.distance)}m</div>
                      </div>
                    </div>

                    <button
                      onClick={handleRestart}
                      className="w-full py-4 bg-white text-black font-black uppercase tracking-widest rounded-xl flex items-center justify-center gap-2 hover:bg-emerald-400 transition-colors"
                    >
                      <RotateCcw size={20} />
                      Play Again
                    </button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Pause Overlay */}
            <AnimatePresence>
              {gameState.isPaused && !gameState.isGameOver && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center rounded-xl z-20"
                >
                  <motion.div
                    initial={{ scale: 0.9 }}
                    animate={{ scale: 1 }}
                    className="text-center"
                  >
                    <div className="text-white text-4xl font-black uppercase tracking-widest mb-8">
                      System Paused
                    </div>
                    <button
                      onClick={handlePause}
                      className="px-8 py-3 bg-emerald-500 text-black font-black uppercase tracking-widest rounded-full hover:scale-105 transition-transform"
                    >
                      Resume
                    </button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Sidebar - Garage */}
        <AnimatePresence>
          {gameStarted && (
            <motion.div 
              initial={{ x: 100, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              className="w-full lg:w-48 flex flex-col gap-4 z-10"
            >
              <div className="bg-[#111] border border-white/10 p-5 rounded-2xl shadow-2xl backdrop-blur-md">
                <div className="flex items-center gap-2 text-xs text-blue-500 uppercase tracking-widest mb-4 font-bold">
                  <Palette size={16} />
                  <span>Garage</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {CAR_COLORS.map((color) => (
                    <button
                      key={color.value}
                      onClick={() => handleColorChange(color.value)}
                      className={`w-full aspect-square rounded-xl border-2 transition-all relative overflow-hidden ${
                        carColor === color.value 
                          ? 'border-white scale-105 shadow-[0_0_15px_rgba(255,255,255,0.2)]' 
                          : 'border-transparent hover:border-white/20'
                      }`}
                      style={{ backgroundColor: color.value }}
                      title={color.name}
                    >
                      {carColor === color.value && (
                        <div className="absolute inset-0 bg-white/10 flex items-center justify-center">
                          <Zap size={12} className="text-white" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#111] border border-white/10 p-5 rounded-2xl shadow-2xl backdrop-blur-md">
                <div className="flex items-center gap-2 text-xs text-zinc-500 uppercase tracking-widest mb-4 font-bold">
                  <Settings size={16} />
                  <span>Controls</span>
                </div>
                <div className="space-y-3 text-[10px] text-zinc-400 uppercase leading-relaxed">
                  <div className="flex justify-between">
                    <span>Steer</span>
                    <span className="text-white">Arrows</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Jump</span>
                    <span className="text-white">Space</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Pause</span>
                    <span className="text-white">Esc</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
