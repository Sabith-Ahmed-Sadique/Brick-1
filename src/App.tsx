import React, { useState, useEffect, useRef, Suspense } from 'react';
import { motion, useScroll, useTransform, useSpring, AnimatePresence } from 'framer-motion';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import { 
  ShieldCheck, 
  Lock, 
  Layers, 
  Cpu, 
  Award, 
  RefreshCw, 
  ChevronRight, 
  Sparkles,
  CreditCard
} from 'lucide-react';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================
interface StackedBrick {
  id: number;
  x: number;
  y: number;
  z: number;
  rotationY: number;
  color: string;
  width: number;
  depth: number;
  height: number;
  isStable: boolean;
}

// ============================================================================
// 3D GAME STATE & LOGIC (REACT THREE FIBER)
// ============================================================================
const BRICK_WIDTH = 2.4;
const BRICK_DEPTH = 1.2;
const BRICK_HEIGHT = 0.6;
const PLATFORM_Y = -2.5;

function GameBrick({ position, color, width, depth, height }: { position: [number, number, number], color: string, width: number, depth: number, height: number }) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={[width, height, depth]} />
      <meshStandardMaterial 
        color={color} 
        roughness={0.65} 
        metalness={0.15}
      />
      {/* Golden accent core / border */}
      <mesh position={[0, 0, 0]} scale={[1.002, 1.002, 1.002]}>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial 
          color="#D4AF37" 
          wireframe 
          transparent 
          opacity={0.3} 
        />
      </mesh>
    </mesh>
  );
}

interface StackingGameProps {
  score: number;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  highScore: number;
  setHighScore: React.Dispatch<React.SetStateAction<number>>;
  gameState: 'idle' | 'playing' | 'gameover';
  setGameState: React.Dispatch<React.SetStateAction<'idle' | 'playing' | 'gameover'>>;
  bricks: StackedBrick[];
  setBricks: React.Dispatch<React.SetStateAction<StackedBrick[]>>;
}

function GameScene({ 
  score, 
  setScore, 
  highScore, 
  setHighScore, 
  gameState, 
  setGameState,
  bricks,
  setBricks 
}: StackingGameProps) {
  const [activeBrickX, setActiveBrickX] = useState(0);
  const [direction, setDirection] = useState(1);
  const activeSpeed = useRef(0.06);

  // Dynamic Camera follow
  const { camera } = useThree();
  const targetCameraY = useRef(0);

  useEffect(() => {
    if (gameState === 'playing') {
      targetCameraY.current = Math.max(0, (bricks.length - 2) * BRICK_HEIGHT);
    } else {
      targetCameraY.current = 0;
    }
  }, [bricks, gameState]);

  useFrame(() => {
    // Camera Interpolation for smooth rising
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCameraY.current + 1, 0.05);
    camera.lookAt(0, camera.position.y - 1, 0);

    if (gameState !== 'playing') return;

    // Move Active Brick Left & Right
    const nextX = activeBrickX + direction * activeSpeed.current;
    if (nextX > 3.5) {
      setDirection(-1);
    } else if (nextX < -3.5) {
      setDirection(1);
    }
    setActiveBrickX(nextX);
  });

  const handleDrop = () => {
    if (gameState !== 'playing') return;

    const currentTopY = bricks.length > 0 
      ? PLATFORM_Y + BRICK_HEIGHT + (bricks.length - 1) * BRICK_HEIGHT 
      : PLATFORM_Y;

    const lastBrickX = bricks.length > 0 ? bricks[bricks.length - 1].x : 0;
    const distance = Math.abs(activeBrickX - lastBrickX);

    // Tolerance check for physics alignment
    if (distance < BRICK_WIDTH) {
      // Landed successfully
      const newBrick: StackedBrick = {
        id: Date.now(),
        x: activeBrickX,
        y: currentTopY + BRICK_HEIGHT,
        z: 0,
        rotationY: 0,
        color: '#8A3324', // Tuscan Terracotta
        width: BRICK_WIDTH,
        depth: BRICK_DEPTH,
        height: BRICK_HEIGHT,
        isStable: true
      };

      const updatedBricks = [...bricks, newBrick];
      setBricks(updatedBricks);
      const newScore = updatedBricks.length;
      setScore(newScore);
      if (newScore > highScore) setHighScore(newScore);

      // Increase speed slightly with each success
      activeSpeed.current = Math.min(0.15, 0.06 + newScore * 0.006);
    } else {
      // Game Over: Brick fell off
      setGameState('gameover');
    }
  };

  // Expose the drop action to canvas level clicks
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleDrop();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeBrickX, bricks, gameState]);

  const activeY = PLATFORM_Y + BRICK_HEIGHT + bricks.length * BRICK_HEIGHT + 0.5;

  return (
    <>
      {/* Lighting Configuration */}
      <ambientLight intensity={0.6} />
      <directionalLight 
        position={[10, 15, 10]} 
        intensity={1.8} 
        castShadow 
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight position={[-10, 5, -5]} intensity={0.5} color="#D4AF37" />

      {/* Golden Studio Pedestal Base */}
      <mesh position={[0, PLATFORM_Y, 0]} receiveShadow>
        <cylinderGeometry args={[2.0, 2.2, 0.8, 32]} />
        <meshStandardMaterial 
          color="#161616" 
          roughness={0.1} 
          metalness={0.9} 
        />
        <mesh position={[0, 0, 0]} scale={[1.01, 1.01, 1.01]}>
          <cylinderGeometry args={[2.0, 2.2, 0.8, 32]} />
          <meshStandardMaterial color="#D4AF37" wireframe transparent opacity={0.2} />
        </mesh>
      </mesh>

      {/* Render Stacked Bricks */}
      {bricks.map((brick) => (
        <GameBrick 
          key={brick.id} 
          position={[brick.x, brick.y, brick.z]} 
          color={brick.color}
          width={brick.width}
          depth={brick.depth}
          height={brick.height}
        />
      ))}

      {/* Render Active Sliding Brick */}
      {gameState === 'playing' && (
        <GameBrick 
          position={[activeBrickX, activeY, 0]} 
          color="#D4AF37" // Golden preview color
          width={BRICK_WIDTH}
          depth={BRICK_DEPTH}
          height={BRICK_HEIGHT}
        />
      )}

      {/* Ground Reflection / Dark Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, PLATFORM_Y - 0.4, 0]} receiveShadow>
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial color="#050505" roughness={0.4} />
      </mesh>

      <OrbitControls 
        enableZoom={false} 
        enablePan={false}
        maxPolarAngle={Math.PI / 2} 
        minPolarAngle={Math.PI / 3}
      />
    </>
  );
}

// ============================================================================
// MAIN PAGE COMPONENT
// ============================================================================
export default function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Custom screen shake for hero drop
  const [shake, setShake] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  // Scroll animations setups via framer-motion
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  const smoothProgress = useSpring(scrollYProgress, { stiffness: 60, damping: 15 });

  // Floating Bricks Parallax
  const brick1Y = useTransform(smoothProgress, [0, 0.5], [100, -250]);
  const brick2Y = useTransform(smoothProgress, [0, 0.8], [300, -400]);
  const brick3Y = useTransform(smoothProgress, [0.1, 1], [400, -100]);
  const brickRotate1 = useTransform(smoothProgress, [0, 1], [15, 145]);
  const brickRotate2 = useTransform(smoothProgress, [0, 1], [-25, 95]);

  // 3D Game States
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameover'>('idle');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [bricks, setBricks] = useState<StackedBrick[]>([]);

  // Trigger drop shake on load sequence
  useEffect(() => {
    const timer = setTimeout(() => {
      setShake(true);
      setTimeout(() => setShake(false), 500);
    }, 1200);

    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    window.addEventListener('scroll', handleScroll);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const startGame = () => {
    setBricks([{
      id: 1,
      x: 0,
      y: PLATFORM_Y + BRICK_HEIGHT / 2 + 0.4,
      z: 0,
      rotationY: 0,
      color: '#8A3324',
      width: BRICK_WIDTH,
      depth: BRICK_DEPTH,
      height: BRICK_HEIGHT,
      isStable: true
    }]);
    setScore(1);
    setGameState('playing');
  };

  const handleManualDrop = () => {
    // This simulated click element triggers space key functionally
    const event = new KeyboardEvent('keydown', { code: 'Space' });
    window.dispatchEvent(event);
  };

  return (
    <div 
      ref={containerRef}
      className={`min-h-screen bg-neutral-950 text-neutral-100 font-sans selection:bg-[#D4AF37] selection:text-neutral-950 overflow-x-hidden ${shake ? 'animate-shake' : ''}`}
      style={{
        backgroundImage: `radial-gradient(circle at 50% 30%, rgba(212, 175, 55, 0.03) 0%, transparent 70%)`
      }}
    >
      {/* ==========================================
          STYLING CUSTOM STYLES / UTILS
          ========================================== */}
      <style>{`
        @keyframes shake {
          0%, 100% { transform: translate(0, 0) rotate(0deg); }
          10%, 30%, 50%, 70%, 90% { transform: translate(-2px, 1px) rotate(-0.5deg); }
          20%, 40%, 60%, 80% { transform: translate(2px, -1px) rotate(0.5deg); }
        }
        .animate-shake {
          animation: shake 0.45s cubic-bezier(.36,.07,.19,.97) both;
        }
        .font-serif {
          font-family: 'Playfair Display', Georgia, Cambria, "Times New Roman", Times, serif;
        }
      `}</style>

      {/* ==========================================
          NAVIGATION BAR (GLASSMORPHIC)
          ========================================== */}
      <nav className={`fixed top-0 left-0 w-full z-50 transition-all duration-500 ${isScrolled ? 'py-4 bg-neutral-950/70 backdrop-blur-xl border-b border-white/5 shadow-[0_4px_30px_rgba(0,0,0,0.8)]' : 'py-6 bg-transparent'}`}>
        <div className="max-w-7xl mx-auto px-6 md:px-12 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <span className="text-xl md:text-2xl font-serif font-semibold tracking-widest text-neutral-100 flex items-center gap-2">
              L'ARGILE <span className="text-xs text-[#D4AF37] px-2 py-0.5 border border-[#D4AF37]/40 rounded-full tracking-normal">001</span>
            </span>
          </div>

          <div className="hidden md:flex items-center space-x-10 text-xs tracking-widest uppercase font-medium text-neutral-400">
            <a href="#the-brick" className="hover:text-[#D4AF37] transition-colors duration-300">The Material</a>
            <a href="#the-specs" className="hover:text-[#D4AF37] transition-colors duration-300">Specifications</a>
            <a href="#the-game" className="hover:text-[#D4AF37] transition-colors duration-300">Balance Challenge</a>
            <a href="#the-checkout" className="hover:text-[#D4AF37] transition-colors duration-300">Acquisition</a>
          </div>

          <div>
            <a 
              href="#the-checkout" 
              className="inline-flex items-center space-x-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#D4AF37] via-[#f3d075] to-[#D4AF37] text-neutral-950 font-semibold text-xs uppercase tracking-wider hover:shadow-[0_0_25px_rgba(212,175,55,0.4)] transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0"
              style={{
                boxShadow: '0 4px 14px 0 rgba(212, 175, 55, 0.2)'
              }}
            >
              <span>Acquire Now</span>
              <ChevronRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </nav>

      {/* ==========================================
          PARALLAX BACKGROUND ASSETS
          ========================================== */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        <motion.div 
          style={{ y: brick1Y, rotate: brickRotate1 }}
          className="absolute top-[30vh] right-[10%] w-32 h-16 bg-[#8A3324] opacity-20 border border-white/10 shadow-2xl rounded"
        />
        <motion.div 
          style={{ y: brick2Y, rotate: brickRotate2 }}
          className="absolute top-[70vh] left-[8%] w-40 h-20 bg-[#6d2519] opacity-15 border border-white/10 shadow-2xl rounded"
        />
        <motion.div 
          style={{ y: brick3Y, rotate: brick1Y }}
          className="absolute top-[130vh] right-[15%] w-36 h-18 bg-[#9c3a29] opacity-20 border border-[#D4AF37]/20 shadow-2xl rounded"
        />
      </div>

      {/* ==========================================
          SECTION 1: HERO
          ========================================== */}
      <section className="relative min-h-screen flex flex-col justify-center items-center px-6 text-center pt-24 z-10 overflow-hidden">
        {/* Deep ambient glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80vw] h-[80vh] bg-[#D4AF37]/5 rounded-full filter blur-[120px] pointer-events-none" />

        {/* Falling Hero Brick Animation */}
        <div className="relative h-64 w-full flex justify-center items-center mb-10">
          <motion.div
            initial={{ y: -800, opacity: 0, scale: 0.8 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 85, damping: 14, delay: 0.4 }}
            className="w-72 h-36 bg-gradient-to-br from-[#8A3324] via-[#9e3a29] to-[#6d2519] rounded-lg shadow-[0_25px_60px_rgba(0,0,0,0.9)] border border-white/10 relative flex justify-center items-center group cursor-pointer"
          >
            {/* Gold core aura line */}
            <div className="absolute inset-2 border border-[#D4AF37]/40 rounded pointer-events-none transition-opacity duration-500 group-hover:border-[#D4AF37]" />
            <div className="absolute -bottom-2 w-4/5 h-6 bg-black/60 filter blur-md -z-10 rounded-full" />
            
            {/* Luxury minimal label inside brick */}
            <span className="text-[10px] tracking-[0.3em] font-medium uppercase text-neutral-400 opacity-60 flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-[#D4AF37]" /> L'ARGILE PREMIÈRE
            </span>
          </motion.div>
        </div>

        {/* Hero Copy */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.2, delay: 0.8 }}
          className="text-xs tracking-[0.4em] uppercase text-[#D4AF37] font-medium mb-4"
        >
          An Icon of Architectural Mastery
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, delay: 1 }}
          className="text-4xl md:text-7xl lg:text-8xl font-serif font-light tracking-tight max-w-4xl leading-none text-white"
        >
          The Foundation <br />
          <span className="font-serif italic text-[#D4AF37] font-normal">of Legacy.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.5, delay: 1.4 }}
          className="text-neutral-400 max-w-lg mt-8 text-sm md:text-base leading-relaxed"
        >
          Forged from high-iron Tuscan silt, high-pressure stabilized under 400 tons, and kiln-fired to eternal perfection. Secure yours to claim the ultimate material of civilization.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, delay: 1.7 }}
          className="mt-12 flex flex-col sm:flex-row gap-4 justify-center items-center"
        >
          <a
            href="#the-checkout"
            className="px-8 py-4 bg-gradient-to-r from-[#D4AF37] to-[#b99326] text-neutral-950 font-semibold tracking-wider uppercase text-xs rounded-full hover:shadow-[0_0_30px_rgba(212,175,55,0.4)] transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0"
          >
            Claim Yours Now
          </a>
          <a
            href="#the-brick"
            className="px-8 py-4 bg-white/5 backdrop-blur-md border border-white/10 hover:border-white/20 text-neutral-200 font-semibold tracking-wider uppercase text-xs rounded-full transition-all duration-300 hover:bg-white/10"
          >
            Explore Specifications
          </a>
        </motion.div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center space-y-2 opacity-50 hover:opacity-100 transition-opacity duration-300">
          <span className="text-[9px] tracking-[0.3em] uppercase text-neutral-400">Scroll to Build</span>
          <div className="w-[1px] h-12 bg-gradient-to-b from-[#D4AF37] to-transparent" />
        </div>
      </section>

      {/* ==========================================
          SECTION 2: PRODUCT DETAIL & STORY
          ========================================== */}
      <section id="the-brick" className="relative py-32 z-10 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          
          {/* Glassmorphic Multi-angle Showcase Card */}
          <div className="relative order-2 lg:order-1">
            <div className="absolute -inset-4 bg-gradient-to-tr from-[#D4AF37]/5 to-transparent rounded-3xl filter blur-xl pointer-events-none" />
            <div className="relative bg-neutral-900/40 backdrop-blur-xl border border-white/10 rounded-2xl p-8 md:p-12 overflow-hidden">
              <div className="flex justify-between items-start mb-10">
                <div>
                  <span className="text-[10px] tracking-[0.2em] uppercase text-[#D4AF37] font-semibold block mb-1">Authentic Registry</span>
                  <h3 className="text-xl font-serif text-white">Item No. 0001-A</h3>
                </div>
                <Award className="w-8 h-8 text-[#D4AF37] stroke-[1.2]" />
              </div>

              {/* Minimal Product Specs List */}
              <div id="the-specs" className="space-y-6">
                {[
                  { label: "Compressive Strength", value: "120 MPa (Extreme Spec)" },
                  { label: "Material Composition", value: "High-Iron Tuscan Silt & Gold Dust Tracer" },
                  { label: "Kiln Firing Temperature", value: "1,200°C for Seventy-Two Hours" },
                  { label: "Thermal Inertia Coefficient", value: "Masterclass-Grade Insulation" },
                  { label: "Dimensions", value: "240 mm x 115 mm x 71 mm" }
                ].map((spec, idx) => (
                  <div key={idx} className="flex justify-between items-center py-3 border-b border-white/5">
                    <span className="text-xs text-neutral-400 font-medium tracking-wide">{spec.label}</span>
                    <span className="text-xs text-neutral-100 font-semibold">{spec.value}</span>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex items-center justify-between text-[11px] text-neutral-500 uppercase tracking-widest">
                <span>* Includes Certificate of Authenticity</span>
                <span>Crafted in Italy</span>
              </div>
            </div>
          </div>

          {/* Luxury Copywriting */}
          <div className="order-1 lg:order-2 space-y-8">
            <span className="text-xs tracking-[0.35em] uppercase text-[#D4AF37] font-semibold flex items-center gap-2">
              <span className="w-6 h-[1px] bg-[#D4AF37]" /> The Art of Structure
            </span>
            <h2 className="text-3xl md:text-5xl font-serif leading-tight text-white">
              Not Just a Material.<br />An Heirloom of Design.
            </h2>
            <p className="text-neutral-400 text-sm md:text-base leading-relaxed">
              Our ultra-premium red clay brick is optimized for legacy architecture. Every element has been analyzed down to the molecular level to guarantee a lifetimes-long resilience that defies the elements. It represents the quiet, foundational power of understated high-luxury.
            </p>
            <div className="grid grid-cols-2 gap-6 pt-4">
              <div className="p-5 rounded-xl bg-white/5 border border-white/5 hover:border-[#D4AF37]/30 transition-all duration-300">
                <Layers className="w-6 h-6 text-[#D4AF37] mb-3 stroke-[1.5]" />
                <h4 className="text-sm font-semibold text-white mb-1">Density & Balance</h4>
                <p className="text-xs text-neutral-400">Frictionless alignment for perfect balance tolerances.</p>
              </div>
              <div className="p-5 rounded-xl bg-white/5 border border-white/5 hover:border-[#D4AF37]/30 transition-all duration-300">
                <Cpu className="w-6 h-6 text-[#D4AF37] mb-3 stroke-[1.5]" />
                <h4 className="text-sm font-semibold text-white mb-1">Optimized Thermal Properties</h4>
                <p className="text-xs text-neutral-400">Naturally insulates, maintaining perfect atmospheric equilibrium.</p>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ==========================================
          SECTION 3: 3D INTERACTIVE MINI-GAME
          ========================================== */}
      <section id="the-game" className="relative py-32 bg-neutral-950 border-t border-b border-white/5 px-6">
        <div className="max-w-7xl mx-auto flex flex-col items-center">
          
          <div className="text-center space-y-4 mb-12">
            <span className="text-xs tracking-[0.4em] uppercase text-[#D4AF37] font-semibold">Interactive Simulator</span>
            <h2 className="text-3xl md:text-5xl font-serif text-white">Balance Your Empire</h2>
            <p className="text-neutral-400 max-w-xl text-sm leading-relaxed mx-auto">
              Test your engineering prowess. Balance our bricks perfectly on the dynamic, golden pedestal. Make a single error, and the architecture of your dreams will fall.
            </p>
          </div>

          {/* The Canvas Stacking Module */}
          <div className="relative w-full max-w-4xl h-[550px] bg-neutral-900/60 rounded-3xl border border-white/15 overflow-hidden shadow-3xl">
            {/* Ambient Background Grid for Precision Look */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:30px_30px] pointer-events-none" />

            {/* Floating Live Game HUD */}
            <div className="absolute top-6 left-6 right-6 flex justify-between items-center z-10 pointer-events-none">
              {/* Dynamic Score Counter */}
              <div className="bg-neutral-950/80 backdrop-blur-md px-5 py-3 rounded-full border border-white/10 flex items-center space-x-3 shadow-lg pointer-events-auto">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs tracking-wider text-neutral-400">STACK COUNT:</span>
                <span className="text-sm font-bold text-white font-mono">{score}</span>
              </div>

              {/* High Score Panel */}
              <div className="bg-neutral-950/80 backdrop-blur-md px-5 py-3 rounded-full border border-white/10 flex items-center space-x-3 shadow-lg pointer-events-auto">
                <Award className="w-4 h-4 text-[#D4AF37]" />
                <span className="text-xs tracking-wider text-neutral-400">PERSONAL RECORD:</span>
                <span className="text-sm font-bold text-[#D4AF37] font-mono">{highScore}</span>
              </div>
            </div>

            {/* Suspense 3D Canvas */}
            <Suspense fallback={
              <div className="w-full h-full flex flex-col justify-center items-center bg-neutral-900/40 text-neutral-400">
                <RefreshCw className="w-8 h-8 animate-spin text-[#D4AF37] mb-3" />
                <p className="text-xs uppercase tracking-widest text-neutral-400">Activating 3D Physics Engine...</p>
              </div>
            }>
              <Canvas shadows>
                <PerspectiveCamera makeDefault position={[0, 1.5, 7]} fov={50} />
                <GameScene 
                  score={score}
                  setScore={setScore}
                  highScore={highScore}
                  setHighScore={setHighScore}
                  gameState={gameState}
                  setGameState={setGameState}
                  bricks={bricks}
                  setBricks={setBricks}
                />
              </Canvas>
            </Suspense>

            {/* Overlay UI based on Game State */}
            <AnimatePresence>
              {gameState === 'idle' && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-neutral-950/90 backdrop-blur-sm flex flex-col justify-center items-center text-center p-6 z-20"
                >
                  <Layers className="w-12 h-12 text-[#D4AF37] mb-4 animate-bounce" />
                  <h3 className="text-2xl font-serif text-white mb-2">Begin Architectural Stacking</h3>
                  <p className="text-xs text-neutral-400 max-w-sm mb-6 leading-relaxed">
                    Click "Build Base" to place the first brick. Press SPACEBAR or tap the action button below to drop subsequent sliding golden bricks.
                  </p>
                  <button
                    onClick={startGame}
                    className="px-8 py-3.5 bg-gradient-to-r from-[#D4AF37] to-[#b99326] text-neutral-950 font-bold uppercase tracking-widest text-xs rounded-full shadow-lg hover:shadow-xl transition-all duration-300"
                  >
                    Build Base
                  </button>
                </motion.div>
              )}

              {gameState === 'gameover' && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-neutral-950/95 backdrop-blur-sm flex flex-col justify-center items-center text-center p-6 z-20"
                >
                  <div className="w-16 h-16 rounded-full bg-red-950/30 border border-red-500/30 flex items-center justify-center mb-4">
                    <Layers className="w-8 h-8 text-red-500" />
                  </div>
                  <h3 className="text-2xl font-serif text-white mb-2">Structural Collapse</h3>
                  <p className="text-xs text-neutral-400 max-w-sm mb-6">
                    Your tower was unbalanced. You successfully aligned <span className="text-[#D4AF37] font-bold font-mono">{score}</span> bricks before gravity reclaimed them.
                  </p>
                  <button
                    onClick={startGame}
                    className="px-8 py-3.5 bg-white text-neutral-950 font-bold uppercase tracking-widest text-xs rounded-full shadow-lg hover:bg-neutral-100 transition-all duration-300"
                  >
                    Rebuild Foundation
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Mobile Touch Action Controller Button */}
            {gameState === 'playing' && (
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10">
                <button
                  onClick={handleManualDrop}
                  className="px-8 py-4 bg-[#D4AF37] text-neutral-950 rounded-full font-bold uppercase text-xs tracking-widest shadow-[0_0_20px_rgba(212,175,55,0.4)] active:scale-95 transition-all duration-150"
                >
                  Drop Brick (Tap / Space)
                </button>
              </div>
            )}
          </div>

          {/* Quick instructions */}
          <div className="mt-6 flex flex-wrap gap-6 justify-center items-center text-xs text-neutral-500 tracking-wide uppercase">
            <span>💻 Spacebar / Touch to drop</span>
            <span>🎯 Target the absolute center for stability</span>
            <span>📱 Fully optimized for mobile screens</span>
          </div>

        </div>
      </section>

      {/* ==========================================
          SECTION 4: HIGH-CONVERSION CONVERTER
          ========================================== */}
      <section id="the-checkout" className="relative py-32 z-10 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">
          
          {/* Offer & Marketing Copy (Left 5 Columns) */}
          <div className="lg:col-span-5 space-y-6">
            <span className="text-xs tracking-[0.3em] uppercase text-[#D4AF37] font-semibold block">Exclusive Possession</span>
            <h2 className="text-3xl md:text-5xl font-serif text-white leading-tight">
              An Investment in Uncompromised Quality.
            </h2>
            <p className="text-neutral-400 text-sm md:text-base leading-relaxed">
              When you purchase an L'argile ultra-premium clay brick, you aren't just buying building materials. You are securing a piece of architectural heritage. Each brick comes with a hand-signed registry certificate and deep-engraved serial code.
            </p>
            
            {/* Value Indicators */}
            <div className="space-y-4 pt-4">
              <div className="flex items-start space-x-3">
                <ShieldCheck className="w-5 h-5 text-[#D4AF37] mt-1 shrink-0" />
                <div>
                  <h4 className="text-xs uppercase tracking-wider text-neutral-100 font-bold">Secure Delivery Protection</h4>
                  <p className="text-xs text-neutral-400">Shipped inside secure custom high-density molded cases.</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <Lock className="w-5 h-5 text-[#D4AF37] mt-1 shrink-0" />
                <div>
                  <h4 className="text-xs uppercase tracking-wider text-neutral-100 font-bold">100-Year Structural Guarantee</h4>
                  <p className="text-xs text-neutral-400">Our materials are guaranteed against wear for over a century.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Luxury Payment Card Form (Right 7 Columns) */}
          <div className="lg:col-span-7 bg-neutral-900/40 border border-white/10 rounded-2xl p-6 md:p-10 relative overflow-hidden backdrop-blur-xl">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#D4AF37]/5 rounded-full filter blur-xl pointer-events-none" />
            
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-white/5 pb-6 mb-8 gap-4">
              <div>
                <span className="text-xs tracking-wider text-neutral-400 block uppercase">Single Brick Unit</span>
                <span className="text-2xl font-serif text-white mt-1">L'argile Premier Clay Brick</span>
              </div>
              <div className="text-right">
                <span className="text-neutral-400 text-xs block line-through">$1,250.00</span>
                <span className="text-2xl font-semibold text-[#D4AF37] font-mono">$850.00 <span className="text-xs font-sans text-neutral-400 uppercase tracking-widest font-normal">USD</span></span>
              </div>
            </div>

            {/* Simulated Checkout Form */}
            <form onSubmit={(e) => e.preventDefault()} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-neutral-400 mb-2 font-bold">First Name</label>
                  <input 
                    type="text" 
                    placeholder="Winston" 
                    className="w-full bg-neutral-950 border border-white/10 rounded-lg px-4 py-3 text-xs text-neutral-100 focus:outline-none focus:border-[#D4AF37]/80 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-neutral-400 mb-2 font-bold">Last Name</label>
                  <input 
                    type="text" 
                    placeholder="Churchill" 
                    className="w-full bg-neutral-950 border border-white/10 rounded-lg px-4 py-3 text-xs text-neutral-100 focus:outline-none focus:border-[#D4AF37]/80 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-neutral-400 mb-2 font-bold">Email Address (Registry Communication)</label>
                <input 
                  type="email" 
                  placeholder="winston@legacy-estates.com" 
                  className="w-full bg-neutral-950 border border-white/10 rounded-lg px-4 py-3 text-xs text-neutral-100 focus:outline-none focus:border-[#D4AF37]/80 transition-colors"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-neutral-400 mb-2 font-bold">Secure Delivery Address</label>
                <input 
                  type="text" 
                  placeholder="10 Downing Street, London" 
                  className="w-full bg-neutral-950 border border-white/10 rounded-lg px-4 py-3 text-xs text-neutral-100 focus:outline-none focus:border-[#D4AF37]/80 transition-colors"
                />
              </div>

              {/* Payment Details Box with Lock indicators */}
              <div className="p-4 bg-neutral-950/80 rounded-xl border border-white/5 space-y-4">
                <div className="flex justify-between items-center text-[10px] text-neutral-400 uppercase tracking-widest font-bold">
                  <span className="flex items-center gap-1.5"><CreditCard className="w-3.5 h-3.5 text-[#D4AF37]" /> Credit / Debit Card</span>
                  <span className="flex items-center gap-1 text-emerald-500"><Lock className="w-3 h-3" /> Encrypted Connection</span>
                </div>

                <div className="relative">
                  <input 
                    type="text" 
                    placeholder="4111  2222  3333  4444" 
                    className="w-full bg-neutral-900 border border-white/5 rounded-lg pl-10 pr-4 py-3 text-xs text-neutral-100 font-mono tracking-widest focus:outline-none focus:border-[#D4AF37]/80 transition-colors"
                  />
                  <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-neutral-600" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <input 
                    type="text" 
                    placeholder="MM / YY" 
                    className="w-full bg-neutral-900 border border-white/5 rounded-lg px-4 py-3 text-xs text-neutral-100 text-center font-mono focus:outline-none focus:border-[#D4AF37]/80 transition-colors"
                  />
                  <input 
                    type="text" 
                    placeholder="CVV" 
                    className="w-full bg-neutral-900 border border-white/5 rounded-lg px-4 py-3 text-xs text-neutral-100 text-center font-mono focus:outline-none focus:border-[#D4AF37]/80 transition-colors"
                  />
                </div>
              </div>

              {/* Action Button */}
              <button 
                type="submit" 
                className="w-full py-4 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#b99326] text-neutral-950 font-bold uppercase tracking-widest text-xs hover:shadow-[0_0_30px_rgba(212,175,55,0.4)] transition-all duration-300"
              >
                Acquire Exclusive Unit
              </button>

              {/* Trust Badging */}
              <div className="flex flex-wrap justify-between items-center gap-4 pt-2 text-[10px] text-neutral-500 uppercase tracking-wider font-medium">
                <div className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Secure checkout verified
                </div>
                <span>Bank-grade 256-bit encryption</span>
                <span>Immediate Registry Confirmation</span>
              </div>
            </form>
          </div>

        </div>
      </section>

      {/* ==========================================
          SECTION 5: THE CLIMAX ARCHITECTURAL ASSEMBLY
          ========================================== */}
      <section className="relative min-h-[80vh] flex flex-col justify-center items-center px-6 overflow-hidden border-t border-white/5 bg-neutral-950 z-10">
        
        {/* Dynamic Glowing Construction Assembly Grid */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.02),transparent_70%)] pointer-events-none" />

        <div className="max-w-4xl text-center space-y-6 z-10 mb-12">
          <span className="text-xs tracking-[0.4em] uppercase text-[#D4AF37] font-semibold">The Final Assemblage</span>
          <h2 className="text-3xl md:text-5xl font-serif text-white">Watch Your Legacy Rise</h2>
          <p className="text-neutral-400 text-sm max-w-xl mx-auto">
            At the bottom of all foundations lies the base component. Watch below as floating elements dynamically snap to frame a monument to structural luxury.
          </p>
        </div>

        {/* Dynamic Architectural Blueprint Assembly Wireframe */}
        <div className="relative w-full max-w-2xl h-[320px] flex items-center justify-center font-mono">
          
          {/* Base Level Foundation */}
          <motion.div 
            style={{
              scaleX: useTransform(smoothProgress, [0.85, 1], [0.1, 1]),
              opacity: useTransform(smoothProgress, [0.8, 1], [0, 1])
            }}
            className="absolute bottom-4 left-0 right-0 h-1 bg-[#D4AF37]" 
          />

          {/* Pillars Right */}
          <motion.div 
            style={{
              y: useTransform(smoothProgress, [0.85, 1], [150, 0]),
              opacity: useTransform(smoothProgress, [0.85, 1], [0, 0.9])
            }}
            className="absolute bottom-5 right-[15%] w-0.5 h-44 bg-gradient-to-t from-[#D4AF37] to-transparent" 
          />

          {/* Pillars Left */}
          <motion.div 
            style={{
              y: useTransform(smoothProgress, [0.85, 1], [150, 0]),
              opacity: useTransform(smoothProgress, [0.85, 1], [0, 0.9])
            }}
            className="absolute bottom-5 left-[15%] w-0.5 h-44 bg-gradient-to-t from-[#D4AF37] to-transparent" 
          />

          {/* Pillars Center Gate */}
          <motion.div 
            style={{
              scaleY: useTransform(smoothProgress, [0.88, 1], [0, 1]),
              opacity: useTransform(smoothProgress, [0.85, 1], [0, 0.7])
            }}
            className="absolute bottom-5 left-1/2 -translate-x-1/2 w-[160px] h-[100px] border-l border-r border-dashed border-[#D4AF37]" 
          />

          {/* Triangular Roof Apex */}
          <motion.div 
            style={{
              scale: useTransform(smoothProgress, [0.9, 1], [0.6, 1]),
              y: useTransform(smoothProgress, [0.9, 1], [-100, 0]),
              opacity: useTransform(smoothProgress, [0.88, 1], [0, 1])
            }}
            className="absolute bottom-48 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[140px] border-l-transparent border-r-[140px] border-r-transparent border-b-[45px] border-b-[#D4AF37]/40"
          >
            {/* Outline highlight */}
            <div className="absolute top-0 -left-[140px] w-[280px] h-[1px] bg-[#D4AF37]" />
          </motion.div>

          {/* Assemblage Core HUD text overlay */}
          <div className="absolute text-center">
            <span className="text-[10px] tracking-[0.4em] uppercase text-neutral-500 font-mono">ARCHITECTURAL BLUEPRINT v0.98 ALPHA</span>
          </div>

        </div>

      </section>

      {/* ==========================================
          FOOTER
          ========================================== */}
      <footer className="relative bg-neutral-950 border-t border-white/5 py-12 px-6 z-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex flex-col items-center md:items-start gap-1">
            <span className="text-sm font-serif font-bold tracking-widest text-neutral-100">L'ARGILE PREMIÈRE</span>
            <span className="text-[10px] text-neutral-500 uppercase tracking-widest">© {new Date().getFullYear()} L'ARGILE. ALL RIGHT RESERVED.</span>
          </div>

          <div className="flex space-x-8 text-xs text-neutral-400 tracking-wider">
            <a href="#the-brick" className="hover:text-[#D4AF37] transition-colors">Privacy</a>
            <a href="#the-specs" className="hover:text-[#D4AF37] transition-colors">Terms of Sale</a>
            <a href="#the-game" className="hover:text-[#D4AF37] transition-colors">Registry Support</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
