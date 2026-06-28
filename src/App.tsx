import React, { useState, useRef, useEffect } from 'react';
import './App.css';
import type { AlgoType, Cell, Grid } from './game';
import { MAPS } from './game';
import { 
  playClick, 
  toggleBGM,
  playWinSound,
  playLossSound
} from './audio';

const ROWS = 21;
const COLS = 21;
const CELL = 25;
const CW = COLS * CELL;
const CH = ROWS * CELL;

// Load assets
import { createStepFn } from './step_fn';
import type { StepResult } from './step_fn';

// Visited cells: faint green swamp hue
function drawVisited(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.fillStyle = 'rgba(52, 211, 153, 0.13)';
  ctx.fillRect(x, y, s, s);
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.22)';
  ctx.lineWidth = 0.5;
  ctx.strokeRect(x + 1, y + 1, s - 2, s - 2);
}

// Frontier cells: glowing neon cyan outlines
function drawFrontier(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.fillStyle = 'rgba(251, 191, 36, 0.08)';
  ctx.fillRect(x, y, s, s);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x + 2, y + 2, s - 4, s - 4);
}

function drawPathCell(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 6;
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(x + s/2, y + s/2, s * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHuman(ctx: CanvasRenderingContext2D, r: number, c: number, s: number, ghost = false, img: HTMLImageElement | null = null) {
  const x = c * s;
  const y = r * s;
  ctx.save();
  if (ghost) ctx.globalAlpha = 0.35;
  
  if (img && img.complete && img.naturalWidth !== 0) {
    ctx.drawImage(img, x, y, s, s);
  } else {
    // Glowing aura
    ctx.beginPath();
    ctx.arc(x + s/2, y + s/2, s * 0.45, 0, Math.PI * 2);
    const glow = ctx.createRadialGradient(x + s/2, y + s/2, 0, x + s/2, y + s/2, s * 0.45);
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.4)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.fill();

    // Head/Body (Tribal hunter)
    ctx.fillStyle = '#e0a96d';
    ctx.beginPath();
    ctx.arc(x + s/2, y + s/2 + 2, s * 0.28, 0, Math.PI * 2);
    ctx.fill();

    // Headband
    ctx.fillStyle = '#10b981';
    ctx.fillRect(x + s/2 - s*0.28, y + s/2 - 2, s*0.56, 3);

    // Feather crown (procedural)
    const feathers = ['#ef4444', '#f59e0b', '#38bdf8'];
    const angles = [-Math.PI/4, -Math.PI/2, -3*Math.PI/4];
    feathers.forEach((color, idx) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x + s/2, y + s/2 - 1);
      const angle = angles[idx];
      const fx = x + s/2 + Math.cos(angle) * s * 0.35;
      const fy = y + s/2 + Math.sin(angle) * s * 0.35;
      ctx.lineTo(fx, fy);
      ctx.stroke();
    });

    // Eyes
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(x + s/2 - 3, y + s/2 + 2, 1.2, 0, Math.PI * 2);
    ctx.arc(x + s/2 + 3, y + s/2 + 2, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHunter(ctx: CanvasRenderingContext2D, r: number, c: number, s: number, img: HTMLImageElement | null = null) {
  // Dinosaur predator
  const x = c * s;
  const y = r * s;
  ctx.save();

  if (img && img.complete && img.naturalWidth !== 0) {
    ctx.drawImage(img, x, y, s, s);
  } else {
    // Glow
    ctx.beginPath();
    ctx.arc(x + s/2, y + s/2, s * 0.45, 0, Math.PI * 2);
    const glow = ctx.createRadialGradient(x + s/2, y + s/2, 0, x + s/2, y + s/2, s * 0.45);
    glow.addColorStop(0, 'rgba(239, 68, 68, 0.3)');
    glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = glow;
    ctx.fill();

    // Dinosaur green skin
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.roundRect(x + 3, y + 3, s - 6, s - 6, 4);
    ctx.fill();

    // Spikes on back/top
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(x + 3, y + 3); ctx.lineTo(x + s/2, y - 1); ctx.lineTo(x + s - 3, y + 3);
    ctx.fill();

    // Scary eyes
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(x + 6, y + s/2, 2, 0, Math.PI * 2);
    ctx.arc(x + s - 6, y + s/2, 2, 0, Math.PI * 2);
    ctx.fill();

    // Angry brow
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + s/2 - 2); ctx.lineTo(x + 8, y + s/2);
    ctx.moveTo(x + s - 4, y + s/2 - 2); ctx.lineTo(x + s - 8, y + s/2);
    ctx.stroke();

    // Sharp teeth
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x + 6, y + s - 6); ctx.lineTo(x + 8, y + s - 10); ctx.lineTo(x + 10, y + s - 6);
    ctx.moveTo(x + s - 6, y + s - 6); ctx.lineTo(x + s - 8, y + s - 10); ctx.lineTo(x + s - 10, y + s - 6);
    ctx.fill();
  }
  ctx.restore();
}

function drawStation(ctx: CanvasRenderingContext2D, r: number, c: number, s: number, _img: HTMLImageElement | null = null) {
  // Goal: Meat on bone stick (🍖) - drawn on canvas to match rotten meat shape but fresh brown/red
  const x = c * s;
  const y = r * s;
  ctx.save();

  // Fresh warm orange-red glow
  ctx.beginPath();
  ctx.arc(x + s/2, y + s/2, s * 0.4, 0, Math.PI * 2);
  const glow = ctx.createRadialGradient(x + s/2, y + s/2, 0, x + s/2, y + s/2, s * 0.4);
  glow.addColorStop(0, 'rgba(249, 115, 22, 0.35)');
  glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = glow;
  ctx.fill();

  // Bone stick (fresh clean bone)
  ctx.strokeStyle = '#f3f4f6';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 4); ctx.lineTo(x + s - 4, y + s - 4);
  ctx.stroke();

  // Fresh meat body (warm brown meat color)
  ctx.fillStyle = '#9a3412';
  ctx.beginPath();
  ctx.ellipse(x + s/2, y + s/2, s * 0.26, s * 0.18, Math.PI/4, 0, Math.PI * 2);
  ctx.fill();

  // Fresh fat strip/marbling detail (instead of moldy spots)
  ctx.fillStyle = '#fee2e2'; // light pink fat marble
  ctx.beginPath();
  ctx.ellipse(x + s/2 - 1, y + s/2 - 1, s * 0.12, s * 0.05, Math.PI/4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawRottenMeat(ctx: CanvasRenderingContext2D, r: number, c: number, s: number) {
  const x = c * s;
  const y = r * s;
  ctx.save();

  // Sickly green glow
  ctx.beginPath();
  ctx.arc(x + s/2, y + s/2, s * 0.4, 0, Math.PI * 2);
  const glow = ctx.createRadialGradient(x + s/2, y + s/2, 0, x + s/2, y + s/2, s * 0.4);
  glow.addColorStop(0, 'rgba(132, 204, 22, 0.25)');
  glow.addColorStop(1, 'rgba(132, 204, 22, 0)');
  ctx.fillStyle = glow;
  ctx.fill();

  // Bone stick
  ctx.strokeStyle = '#d1d5db';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 4); ctx.lineTo(x + s - 4, y + s - 4);
  ctx.stroke();

  // Rotten meat body
  ctx.fillStyle = '#4d7c0f';
  ctx.beginPath();
  ctx.ellipse(x + s/2, y + s/2, s * 0.26, s * 0.18, Math.PI/4, 0, Math.PI * 2);
  ctx.fill();

  // Moldy spots
  ctx.fillStyle = '#84cc16';
  ctx.beginPath();
  ctx.arc(x + s/2 - 2, y + s/2, 1.2, 0, Math.PI * 2);
  ctx.arc(x + s/2 + 2, y + s/2 + 1, 1.0, 0, Math.PI * 2);
  ctx.fill();

  // Fly particles
  ctx.fillStyle = '#000000';
  for (let i = 0; i < 3; i++) {
    const fx = x + s/2 + (Math.random() - 0.5) * s * 0.5;
    const fy = y + s/2 - s * 0.2 + (Math.random() - 0.5) * s * 0.2;
    ctx.beginPath();
    ctx.arc(fx, fy, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

interface Chapter {
  id: number;
  name: string;
  algos: AlgoType[];
  theme: string;
  icon: string;
}

const CHAPTERS: Chapter[] = [
  { id: 1, name: 'Sống Sót Mặt Đất', algos: ['BFS', 'DFS', 'IDS'], theme: 'Ground Survival', icon: '👤' },
  { id: 2, name: 'Lối Thoát Hiểm', algos: ['UCS', 'Greedy', 'AStar'], theme: 'Informed Escape', icon: '🗺️' },
  { id: 3, name: 'Cuộc Truy Đuổi', algos: ['HillClimbing', 'LocalBeam', 'SimulatedAnnealing'], theme: 'Tactical Hunt', icon: '🏹' },
  { id: 4, name: 'Vùng Mất Tín Hiệu', algos: ['SensorlessSearch', 'OnlineSearch', 'AndOrSearch'], theme: 'Unmapped Zones', icon: '🌫️' },
  { id: 5, name: 'Ràng Buộc Sinh Tồn', algos: ['AC3', 'BacktrackingSearch', 'MinConflicts'], theme: 'Constraint Systems', icon: '⛓️' },
  { id: 6, name: 'Đối Kháng Trực Diện', algos: ['Minimax', 'AlphaBeta', 'Expectimax'], theme: 'Adversarial Tactics', icon: '⚔️' }
];

export default function App() {
  const [isRaceMode, setIsRaceMode] = useState(false);
  const [grid, setGrid] = useState<Grid>(() => MAPS[0].generate());
  const [algo, setAlgo] = useState<AlgoType>('BFS');
  const [screen, setScreen] = useState<'menu' | 'chapters' | 'game'>('menu');
  const [status, setStatus] = useState<'standby' | 'running' | 'paused' | 'found' | 'blocked' | 'stepping'>('standby');
  const [speed, setSpeed] = useState(6);
  const [showSettings, setShowSettings] = useState(false);
  const [selectedChapter, setSelectedChapter] = useState(1);
  const [imagesLoaded, setImagesLoaded] = useState(false);
  const [singleStats, setSingleStats] = useState<StepResult>({ steps: 0, visited: 0, maxMemory: 0, path: 0, done: false, found: false });
  const currentChapter = CHAPTERS.find(c => c.id === selectedChapter);
  const [brushType, setBrushType] = useState<'wall' | 'swamp' | 'monster' | 'decoy'>('wall');
  const [isMusicOn, setIsMusicOn] = useState(false);

  // Pre-computation engine states
  const [computedSteps, setComputedSteps] = useState<any[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [showResultPopup, setShowResultPopup] = useState<'win' | 'lose' | null>(null);

  const statusRef = useRef(status);
  const speedRef = useRef(speed);
  const algoRef = useRef(algo);
  
  useEffect(() => { statusRef.current = status; }, [status]);
  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => { algoRef.current = algo; }, [algo]);

  useEffect(() => {
    toggleBGM(isMusicOn);
  }, [isMusicOn]);

  // Race Mode States
  const [raceStatus, setRaceStatus] = useState<'standby' | 'running' | 'paused' | 'finished'>('standby');
  const [raceWinner, setRaceWinner] = useState<AlgoType | null>(null);
  const [raceWinnerSpotlight, setRaceWinnerSpotlight] = useState<AlgoType | null>(null);
  const [isReplaying, setIsReplaying] = useState(false);
  const replayGridRef = useRef<Grid>([]);
  const replayPosRef = useRef<Cell>({ row: 0, col: 0 });
  const replayGenRef = useRef<(() => any) | null>(null);
  const replayTimerRef = useRef<number | null>(null);
  const chapterGridsRef = useRef<Record<number, { grid: Grid; start: Cell; goal: Cell }>>({});

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const raceCanvasesRef = useRef<(HTMLCanvasElement | null)[]>([]);
  const spotlightCanvasRef = useRef<HTMLCanvasElement>(null);

  const avatarImgRef = useRef<HTMLImageElement | null>(null);
  const meatImgRef = useRef<HTMLImageElement | null>(null);
  const monsterImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    let loadedCount = 0;
    const handleLoad = () => {
      loadedCount++;
      if (loadedCount === 3) {
        setImagesLoaded(true);
      }
    };

    const avatar = new Image();
    avatar.src = '/assets/avatar.png';
    avatar.onload = handleLoad;
    avatarImgRef.current = avatar;

    const meat = new Image();
    meat.src = '/assets/meat.png';
    meat.onload = handleLoad;
    meatImgRef.current = meat;

    const monster = new Image();
    monster.src = '/assets/monster.png';
    monster.onload = handleLoad;
    monsterImgRef.current = monster;
  }, []);

  const gridRef = useRef<Grid>(grid);
  const currentStepRef = useRef<any>(null);
  
  const raceGridsRef = useRef<Grid[]>([]);
  const racePosRef = useRef<Cell[]>([]);
  const raceGensRef = useRef<Array<(() => any) | null>>([]);
  const raceStats = useRef<Record<AlgoType, { steps: number, visited: number, maxMemory: number, path: number, done: boolean, found: boolean }>>({
    BFS: { steps: 0, visited: 0, maxMemory: 0, path: 0, done: false, found: false },
    DFS: { steps: 0, visited: 0, maxMemory: 0, path: 0, done: false, found: false },
    IDS: { steps: 0, visited: 0, maxMemory: 0, path: 0, done: false, found: false },
    Greedy: { steps: 0, visited: 0, maxMemory: 0, path: 0, done: false, found: false },
    UCS: { steps: 0, visited: 0, maxMemory: 0, path: 0, done: false, found: false },
    AStar: { steps: 0, visited: 0, maxMemory: 0, path: 0, done: false, found: false },
    HillClimbing: { steps: 0, visited: 0, maxMemory: 0, path: 0, done: false, found: false },
    LocalBeam: { steps: 0, visited: 0, maxMemory: 0, path: 0, done: false, found: false },
    SimulatedAnnealing: { steps: 0, visited: 0, maxMemory: 0, path: 0, done: false, found: false },
    SensorlessSearch: { steps: 0, visited: 0, maxMemory: 0, path: 0, done: false, found: false },
    OnlineSearch: { steps: 0, visited: 0, maxMemory: 0, path: 0, done: false, found: false },
    AndOrSearch: { steps: 0, visited: 0, maxMemory: 0, path: 0, done: false, found: false },
    AC3: { steps: 0, visited: 0, maxMemory: 0, path: 0, done: false, found: false },
    BacktrackingSearch: { steps: 0, visited: 0, maxMemory: 0, path: 0, done: false, found: false },
    MinConflicts: { steps: 0, visited: 0, maxMemory: 0, path: 0, done: false, found: false },
    Minimax: { steps: 0, visited: 0, maxMemory: 0, path: 0, done: false, found: false },
    AlphaBeta: { steps: 0, visited: 0, maxMemory: 0, path: 0, done: false, found: false },
    Expectimax: { steps: 0, visited: 0, maxMemory: 0, path: 0, done: false, found: false }
  });

  const timerRef = useRef<number | null>(null);
  const isTransitioningRef = useRef(false);
  const dragRef = useRef<{ active: boolean; mode: 'add' | 'remove' | 'move-start' | 'move-goal' | 'move-decoy' }>({ active: false, mode: 'add' });
  const startRef = useRef<Cell>({ row: MAPS[0].start.row, col: MAPS[0].start.col });
  const goalRef = useRef<Cell>({ row: MAPS[0].goal.row, col: MAPS[0].goal.col });
  const dragDecoyRef = useRef<Cell | null>(null);
  const modeRef = useRef<'add' | 'remove'>('add');
  const rafRef = useRef<number | null>(null);

  useEffect(() => { gridRef.current = grid; }, [grid]);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    if (replayTimerRef.current !== null) window.clearInterval(replayTimerRef.current);
  }, []);

  const getDelay = (s: number) => Math.max(10, 110 - s * 10);

  // Pre-computation engine generator execution
  const computeSteps = (selectedAlgo: AlgoType, activeGrid: Grid) => {
    const startGrid = activeGrid.map(r => r.map(c => (c === 1 ? 1 : c === 5 ? 5 : c === 6 ? 6 : c === 7 ? 7 : c === 8 ? 8 : 0)));
    
    const initialBelief: Cell[] = [];
    if (selectedAlgo === 'SensorlessSearch') {
      const walkable: Cell[] = [];
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (startGrid[r][c] !== 1 && startGrid[r][c] !== 7 && !(r === goalRef.current.row && c === goalRef.current.col)) {
            walkable.push({ row: r, col: c });
          }
        }
      }
      const shuffled = [...walkable].sort(() => 0.5 - Math.random());
      for (let i = 0; i < Math.min(3, shuffled.length); i++) {
        initialBelief.push(shuffled[i]);
      }
    }

    const gen = createStepFn(selectedAlgo, startGrid, startRef.current, goalRef.current, initialBelief);
    
    const stepsList: any[] = [];

    stepsList.push({
      grid: startGrid.map(r => [...r]),
      currentPos: { ...startRef.current },
      stats: { steps: 0, visited: 0, maxMemory: 0, path: 0, temp: selectedAlgo === 'SimulatedAnnealing' ? 100.0 : undefined },
      status: 'standby',
      beliefState: undefined,
      fogState: undefined,
      agents: ['Minimax', 'AlphaBeta', 'Expectimax'].includes(selectedAlgo) ? [{row: 18, col: 10, type: 'monster'}] : undefined
    });
    
    let done = false;
    let limit = 500;
    let stepCount = 0;
    
    while (!done && stepCount < limit) {
      const res = gen();
      stepCount++;
      const gridClone = startGrid.map(r => [...r]);
      stepsList.push({
        grid: gridClone,
        currentPos: res.current ? { ...res.current } : { ...startRef.current },
        stats: {
          steps: (selectedAlgo === 'AndOrSearch' ? stepCount : (res.steps || 0)),
          visited: res.visited || 0,
          maxMemory: res.maxMemory || 0,
          path: res.path || 0,
          temp: res.temp
        },
        status: res.done ? (res.found ? 'found' : 'blocked') : 'running',
        beliefState: res.beliefState ? [...res.beliefState] : undefined,
        fogState: res.fogState ? new Set(res.fogState) : undefined,
        agents: res.agents ? res.agents.map(a => ({ ...a })) : undefined,
        message: res.message,
        highlightLine: res.highlightLine,
        action: res.action
      });
      done = res.done;
    }
    
    const totalSteps = stepsList.length - 1;
    if (totalSteps > 0 && (selectedAlgo === 'SensorlessSearch' || selectedAlgo === 'AndOrSearch')) {
      const finalStep = stepsList[stepsList.length - 1];
      const totalVisited = finalStep.stats.visited;
      for (let i = 0; i < stepsList.length; i++) {
        stepsList[i].stats.visited = Math.floor((i / totalSteps) * totalVisited);
      }
    }
    
    return stepsList;
  };

  const triggerRecompute = (targetAlgo: AlgoType, targetGrid: Grid) => {
    const list = computeSteps(targetAlgo, targetGrid);
    setComputedSteps(list);
    setCurrentStepIndex(0);
    if (list.length > 0) {
      setSingleStats(list[0].stats);
      setStatus(list[0].status);
      currentStepRef.current = list[0];
    }
  };

  useEffect(() => {
    triggerRecompute('BFS', grid);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadChapter = (id: number) => {
    setSelectedChapter(id);
    const c = CHAPTERS.find(ch => ch.id === id);
    let firstAlgo: AlgoType = 'BFS';
    if (c && c.algos.length > 0) {
      firstAlgo = c.algos[0];
      setAlgo(firstAlgo);
    }
    
    let g: Grid;
    let startCell: Cell;
    let goalCell: Cell;

    if (chapterGridsRef.current[id]) {
      const saved = chapterGridsRef.current[id];
      g = saved.grid.map(r => r.map(c => (c === 1 ? 1 : c === 5 ? 5 : c === 6 ? 6 : c === 7 ? 7 : c === 8 ? 8 : 0)));
      startCell = saved.start;
      goalCell = saved.goal;
    } else {
      let m = MAPS[0];
      if (['UCS', 'Greedy', 'AStar'].includes(firstAlgo)) m = MAPS[11];
      else if (firstAlgo === 'SensorlessSearch') m = MAPS[6];
      else if (firstAlgo === 'OnlineSearch') m = MAPS[7];
      else if (firstAlgo === 'AndOrSearch') m = MAPS[8];
      else if (['AC3', 'BacktrackingSearch', 'MinConflicts'].includes(firstAlgo)) m = MAPS[9];
      else if (['Minimax', 'AlphaBeta', 'Expectimax'].includes(firstAlgo)) m = MAPS[10];

      g = m.generate();
      if (id === 3) {
        g[5][15] = 8;
        g[15][5] = 8;
      }
      startCell = { ...m.start };
      goalCell = { ...m.goal };
    }

    chapterGridsRef.current[id] = { grid: g, start: startCell, goal: goalCell };

    setGrid(g);
    gridRef.current = g;
    startRef.current = { ...startCell };
    goalRef.current = { ...goalCell };
    
    pauseAuto();
    setRaceWinner(null);
    setRaceStatus('standby');
    
    triggerRecompute(firstAlgo, g);
  };

  const handleAlgoSelect = (a: AlgoType) => {
    setAlgo(a);
    
    const newGrid = gridRef.current.map(r => r.map(c => (
      c === 1 ? 1 : c === 5 ? 5 : c === 6 ? 6 : c === 7 ? 7 : c === 8 ? 8 : 0
    )));
    
    setGrid(newGrid);
    gridRef.current = newGrid;

    if (selectedChapter) {
      chapterGridsRef.current[selectedChapter] = {
        grid: newGrid,
        start: { ...startRef.current },
        goal: { ...goalRef.current }
      };
    }
    
    pauseAuto();
    triggerRecompute(a, newGrid);
  };

  const getActionLogs = () => {
    const logs: string[] = [];
    if (computedSteps.length === 0) return logs;

    if (algo === 'SensorlessSearch') {
      if (currentStepIndex >= 1) {
        const step1 = computedSteps[1];
        const cells = step1.beliefState || [];
        const coordsStr = cells.map((c: any) => `(${c.row}, ${c.col})`).join(", ");
        logs.push(`Bước 1: Khởi tạo 3 vị trí ngẫu nhiên tại ${coordsStr}`);
      }
      for (let i = 2; i <= currentStepIndex; i++) {
        const curr = computedSteps[i];
        const actionStr = curr.action;
        if (actionStr) {
          logs.push(`Bước ${i}: Đi ${actionStr}`);
        } else {
          logs.push(`Bước ${i}: Không thực hiện hành động`);
        }
      }
      return logs;
    }

    if (algo === 'AndOrSearch') {
      for (let i = 1; i <= currentStepIndex; i++) {
        const curr = computedSteps[i];
        const actionStr = curr.action;
        const remainingCount = curr.beliefState ? curr.beliefState.length : 0;
        if (actionStr) {
          logs.push(`Bước ${i}: Đi ${actionStr} (Còn lại ${remainingCount} vị trí khả dĩ)`);
        } else {
          logs.push(`Bước ${i}: Không thực hiện hành động`);
        }
      }
      return logs;
    }

    for (let i = 1; i <= currentStepIndex; i++) {
      const prev = computedSteps[i - 1];
      const curr = computedSteps[i];
      const prevPos = prev.currentPos;
      const currPos = curr.currentPos;
      
      let dirStr = "";
      if (currPos.row < prevPos.row) dirStr = "↑ LÊN";
      else if (currPos.row > prevPos.row) dirStr = "↓ DƯỚI";
      else if (currPos.col < prevPos.col) dirStr = "← TRÁI";
      else if (currPos.col > prevPos.col) dirStr = "→ PHẢI";
      
      const posStr = `(${currPos.row}, ${currPos.col})`;
      if (dirStr) {
        logs.push(`Bước ${i}: Đi ${dirStr} tới ${posStr}`);
      } else {
        logs.push(`Bước ${i}: Đứng yên tại ${posStr}`);
      }
    }
    return logs;
  };
  const getHighlightLine = (a: AlgoType, s: string, idx: number): number => {
    if (s === 'standby' || idx === 0) return 0;
    
    switch (a) {
      case 'BFS':
        if (s === 'found') return 3;
        if (s === 'blocked') return 9;
        return idx % 2 === 0 ? 2 : 4;
      case 'DFS':
        if (s === 'found') return 5;
        if (s === 'blocked') return 10;
        return idx % 2 === 0 ? 2 : 6;
      case 'IDS':
        if (s === 'found') return 2;
        if (s === 'blocked') return 3;
        return 1;
      case 'UCS':
        if (s === 'found') return 3;
        if (s === 'blocked') return 9;
        return idx % 2 === 0 ? 2 : 4;
      case 'Greedy':
        if (s === 'found') return 3;
        if (s === 'blocked') return 8;
        return idx % 2 === 0 ? 2 : 4;
      case 'AStar':
        if (s === 'found') return 3;
        if (s === 'blocked') return 9;
        return idx % 2 === 0 ? 2 : 4;
      case 'HillClimbing':
        if (s === 'found') return 5;
        if (s === 'blocked') return 3;
        return 2;
      case 'LocalBeam':
        if (s === 'found') return 2;
        if (s === 'blocked') return 4;
        return idx % 2 === 0 ? 3 : 5;
      case 'SimulatedAnnealing':
        if (s === 'found') return 2;
        if (s === 'blocked') return 8;
        return idx % 2 === 0 ? 3 : 5;
      case 'SensorlessSearch':
        if (s === 'found') return 5;
        if (s === 'blocked') return 10;
        return idx % 2 === 0 ? 4 : 7;
      case 'OnlineSearch':
        if (s === 'found') return 2;
        if (s === 'blocked') return 9;
        return idx % 3 === 0 ? 3 : (idx % 3 === 1 ? 6 : 10);
      case 'AndOrSearch':
        if (s === 'found') return 1;
        if (s === 'blocked') return 2;
        return idx % 2 === 0 ? 3 : 5;
      case 'BacktrackingSearch':
        if (s === 'found') return 1;
        if (s === 'blocked') return 11;
        return idx % 3 === 0 ? 3 : (idx % 3 === 1 ? 6 : 8);
      case 'AC3':
        if (s === 'found') return 1;
        if (s === 'blocked') return 13;
        return idx % 3 === 0 ? 3 : (idx % 3 === 1 ? 5 : 12);
      case 'MinConflicts':
        if (s === 'found') return 2;
        if (s === 'blocked') return 6;
        return idx % 2 === 0 ? 3 : 4;
      case 'Minimax':
        if (s === 'found') return 3;
        if (s === 'blocked') return 8;
        return idx % 2 === 0 ? 5 : 10;
      case 'AlphaBeta':
        if (s === 'found') return 3;
        if (s === 'blocked') return 11;
        return idx % 3 === 0 ? 6 : (idx % 3 === 1 ? 7 : 14);
      case 'Expectimax':
        if (s === 'found') return 3;
        if (s === 'blocked') return 8;
        return idx % 2 === 0 ? 5 : 10;
      default:
        return 0;
    }
  };
  const randomizePositions = () => {
    pauseAuto();
    const g = gridRef.current;
    const empties: Cell[] = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (g[r][c] === 0) empties.push({ row: r, col: c });
      }
    }
    if (empties.length < 2) return;
    
    for (let i = empties.length - 1; i > 0; i--) {
       const j = Math.floor(Math.random() * (i + 1));
       [empties[i], empties[j]] = [empties[j], empties[i]];
    }
    
    startRef.current = { ...empties[0] };
    goalRef.current = { ...empties[1] };
    
    const cleanG = g.map(r => r.map(c => (c === 1 ? 1 : c === 5 ? 5 : c === 6 ? 6 : c === 7 ? 7 : c === 8 ? 8 : 0)));
    setGrid(cleanG); gridRef.current = cleanG;
    if (selectedChapter) {
      chapterGridsRef.current[selectedChapter] = {
        grid: cleanG,
        start: { ...startRef.current },
        goal: { ...goalRef.current }
      };
    }
    triggerRecompute(algo, cleanG);
  };

  const tick = () => {
    if (isTransitioningRef.current) return;
    setCurrentStepIndex((prevIdx) => {
      if (prevIdx < computedSteps.length - 1) {
        const idx = prevIdx + 1;
        
        if ((algoRef.current === 'LocalBeam' || algoRef.current === 'SensorlessSearch') && idx === 1 && statusRef.current === 'running') {
          isTransitioningRef.current = true;
          if (timerRef.current !== null) {
            window.clearInterval(timerRef.current);
            timerRef.current = null;
          }
          setTimeout(() => {
            isTransitioningRef.current = false;
            if (statusRef.current === 'running') {
              timerRef.current = window.setInterval(tick, getDelay(speedRef.current));
            }
          }, 2000);
        }

        const frame = computedSteps[idx];
        setSingleStats(frame.stats);
        setStatus(frame.status);
        currentStepRef.current = frame;
        return idx;
      } else {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        return prevIdx;
      }
    });
  };

  const runAuto = () => {
    if (status === 'running') return;
    if (status === 'found' || status === 'blocked' || currentStepIndex === computedSteps.length - 1) {
      setCurrentStepIndex(0);
      const frame = computedSteps[0];
      setSingleStats(frame.stats);
      setStatus(frame.status);
      currentStepRef.current = frame;
    }
    setStatus('running');
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(tick, getDelay(speed));
  };

  const pauseAuto = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setStatus('paused');
  };

  const handleStepForward = () => {
    if (currentStepIndex < computedSteps.length - 1) {
      const idx = currentStepIndex + 1;
      setCurrentStepIndex(idx);
      const frame = computedSteps[idx];
      setSingleStats(frame.stats);
      setStatus(frame.status);
      currentStepRef.current = frame;
    }
  };

  const handleStepBackward = () => {
    if (currentStepIndex > 0) {
      const idx = currentStepIndex - 1;
      setCurrentStepIndex(idx);
      const frame = computedSteps[idx];
      setSingleStats(frame.stats);
      setStatus(frame.status);
      currentStepRef.current = frame;
    }
  };

  const clearAll = () => {
    pauseAuto();
    const g = gridRef.current.map((r, rIdx) => 
      r.map((_, cIdx) => (rIdx === 0 || rIdx === ROWS - 1 || cIdx === 0 || cIdx === COLS - 1) ? 1 : 0)
    );
    setGrid(g); gridRef.current = g;
    if (selectedChapter) {
      chapterGridsRef.current[selectedChapter] = {
        grid: g,
        start: { ...startRef.current },
        goal: { ...goalRef.current }
      };
    }
    triggerRecompute(algo, g);
  };

  const resetMap = () => {
    pauseAuto();
    let m = MAPS[0];
    const firstAlgo = currentChapter?.algos[0];
    if (firstAlgo) {
      if (['UCS', 'Greedy', 'AStar'].includes(firstAlgo)) m = MAPS[11];
      else if (firstAlgo === 'SensorlessSearch') m = MAPS[6];
      else if (firstAlgo === 'OnlineSearch') m = MAPS[7];
      else if (firstAlgo === 'AndOrSearch') m = MAPS[8];
      else if (['AC3', 'BacktrackingSearch', 'MinConflicts'].includes(firstAlgo)) m = MAPS[9];
      else if (['Minimax', 'AlphaBeta', 'Expectimax'].includes(firstAlgo)) m = MAPS[10];
    }
    const g = m.generate();
    if (selectedChapter === 3) {
      g[5][15] = 8;
      g[15][5] = 8;
    }
    setGrid(g); gridRef.current = g;
    if (selectedChapter) {
      chapterGridsRef.current[selectedChapter] = {
        grid: g,
        start: { ...startRef.current },
        goal: { ...goalRef.current }
      };
    }
    triggerRecompute(algo, g);
  };

  // RACE MODE LOGIC
  const pauseRace = () => {
    if (raceStatus !== 'running') return;
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    setRaceStatus('paused');
  };

  const startRace = () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    
    if (raceStatus === 'paused') {
      setRaceStatus('running');
      timerRef.current = window.setInterval(tickRace, getDelay(speed));
      return;
    }
    
    // Sync React state and gridRef before race
    const currentGridCopy = gridRef.current.map(r => [...r]);
    setGrid(currentGridCopy);
    
    const raceAlgos = currentChapter?.algos || [];
    raceGridsRef.current = raceAlgos.map(() => currentGridCopy.map(r => [...r]));
    
    const cleanGrid = (g: Grid) => {
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (g[r][c] >= 2 && g[r][c] !== 5 && g[r][c] !== 6 && g[r][c] !== 7) g[r][c] = 0;
        }
      }
    };
    raceGridsRef.current.forEach(cleanGrid);
    
    raceGensRef.current = raceAlgos.map((a, i) => createStepFn(a, raceGridsRef.current[i], startRef.current, goalRef.current));
    racePosRef.current = raceAlgos.map(() => ({ ...startRef.current }));
    
    raceAlgos.forEach(a => {
      raceStats.current[a] = { steps: 0, visited: 0, maxMemory: 0, path: 0, done: false, found: false };
    });
    
    setRaceWinner(null);
    setRaceStatus('running');
    timerRef.current = window.setInterval(tickRace, getDelay(speed));
  };

  const tickRace = () => {
    let finishedAlgo: AlgoType | null = null;
    const raceAlgos = currentChapter?.algos || [];
    let allDone = true;
    
    raceAlgos.forEach((a, i) => {
      if (raceStats.current[a].done) return;
      
      const gen = raceGensRef.current[i];
      if (gen) {
        const r = gen();
        if (r.current) racePosRef.current[i] = r.current;
        raceStats.current[a] = { steps: r.steps, visited: r.visited, maxMemory: r.maxMemory, path: r.path, done: r.done, found: r.found || false };
        if (r.done && r.found && !finishedAlgo) finishedAlgo = a;
      }
      if (!raceStats.current[a].done) {
        allDone = false;
      }
    });
    
    if (finishedAlgo) {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      setRaceStatus('finished');
      setRaceWinner(finishedAlgo);
      setTimeout(() => setRaceWinnerSpotlight(finishedAlgo), 800);
    } else if (allDone) {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      setRaceStatus('finished');
      setRaceWinner(null);
    }
  };

  const startReplay = () => {
    if (replayTimerRef.current !== null) window.clearInterval(replayTimerRef.current);
    const cleanGrid = gridRef.current.map(r => r.map(c => (c === 1 ? 1 : c === 5 ? 5 : c === 6 ? 6 : c === 7 ? 7 : 0)));
    replayGridRef.current = cleanGrid;
    replayPosRef.current = { ...startRef.current };
    replayGenRef.current = createStepFn(raceWinnerSpotlight!, replayGridRef.current, startRef.current, goalRef.current);
    setIsReplaying(true);
    replayTimerRef.current = window.setInterval(() => {
        if (!replayGenRef.current) return;
        const r = replayGenRef.current();
        if (r.current) replayPosRef.current = r.current;
        if (r.done) {
            replayGenRef.current = null;
            if (replayTimerRef.current !== null) window.clearInterval(replayTimerRef.current);
        }
    }, getDelay(speed));
  };

  const closeSpotlight = () => {
    setRaceWinnerSpotlight(null);
    setIsReplaying(false);
    if (replayTimerRef.current !== null) window.clearInterval(replayTimerRef.current);
  };

  useEffect(() => {
    if (isRaceMode) {
      if (raceStatus === 'running') {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = window.setInterval(tickRace, getDelay(speed));
        }
      }
    } else {
      if (status === 'running' && !isTransitioningRef.current) {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = window.setInterval(tick, getDelay(speed));
        }
      }
    }
    if (isReplaying && replayGenRef.current) {
      if (replayTimerRef.current !== null) window.clearInterval(replayTimerRef.current);
      replayTimerRef.current = window.setInterval(() => {
        if (!replayGenRef.current) return;
        const r = replayGenRef.current();
        if (r.current) replayPosRef.current = r.current;
        if (r.done) {
          replayGenRef.current = null;
          if (replayTimerRef.current !== null) window.clearInterval(replayTimerRef.current);
        }
      }, getDelay(speed));
    }
  }, [speed, status, raceStatus, isRaceMode, isReplaying]);

  useEffect(() => {
    if (status === 'found') {
      setShowResultPopup('win');
      playWinSound();
      pauseAuto();
    } else if (status === 'blocked') {
      setShowResultPopup('lose');
      playLossSound();
      pauseAuto();
    }
  }, [status]);

  const toggleRaceMode = () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    if (!isRaceMode) {
       setIsRaceMode(true);
       setRaceStatus('standby');
       setRaceWinner(null);
       resetMap();
    } else {
       setIsRaceMode(false);
       setStatus('standby');
       triggerRecompute(algo, gridRef.current);
    }
  };

  const getCell = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const scale = canvas.width / rect.width;
    const actualX = x * scale;
    const actualY = y * scale;
    const cSize = canvas.width / COLS;
    const col = Math.floor(actualX / cSize);
    const row = Math.floor(actualY / cSize);
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return null;
    return { row, col };
  };

  const applyCell = (rc: { row: number; col: number } | null) => {
    if (!rc) return;
    const { row, col } = rc;
    if (row === 0 || row === ROWS - 1 || col === 0 || col === COLS - 1) return;
    if (row === startRef.current.row && col === startRef.current.col) return;
    if (row === goalRef.current.row && col === goalRef.current.col) return;
    
    const val = modeRef.current === 'add' ? (brushType === 'wall' ? 1 : brushType === 'swamp' ? 6 : brushType === 'monster' ? 7 : 8) : 0;
    if (gridRef.current[row][col] === val) return;
    gridRef.current[row][col] = val;
  };

  const handleCanvasMouseEvents = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (status === 'running' || raceStatus === 'running') return;

    const rc = getCell(e);
    if (!rc) return;
    const { row, col } = rc;
    if (row === 0 || row === ROWS - 1 || col === 0 || col === COLS - 1) return;

    if (e.type === 'mousedown') {
      // If the game was won/blocked, reset to step 0 / standby state immediately
      if (status === 'found' || status === 'blocked') {
        setCurrentStepIndex(0);
        const frame = computedSteps[0];
        if (frame) {
          setSingleStats(frame.stats);
          setStatus(frame.status);
          currentStepRef.current = frame;
        } else {
          setStatus('standby');
        }
      }
      if (raceStatus === 'finished') {
        setRaceStatus('standby');
        setRaceWinner(null);
        const currentGridCopy = gridRef.current.map(r => [...r]);
        setGrid(currentGridCopy);
      }

      dragRef.current.active = true;
      if (row === startRef.current.row && col === startRef.current.col) {
        dragRef.current.mode = 'move-start';
      } else if (row === goalRef.current.row && col === goalRef.current.col) {
        dragRef.current.mode = 'move-goal';
      } else if (gridRef.current[row][col] === 8) {
        dragRef.current.mode = 'move-decoy';
        dragDecoyRef.current = { row, col };
      } else {
        const targetVal = brushType === 'wall' ? 1 : brushType === 'swamp' ? 6 : brushType === 'monster' ? 7 : 8;
        dragRef.current.mode = (e.shiftKey || gridRef.current[row][col] === targetVal) ? 'remove' : 'add';
        modeRef.current = dragRef.current.mode === 'add' ? 'add' : 'remove';
        applyCell(rc);
      }
    } else if (e.type === 'mousemove') {
      if (!dragRef.current.active) return;
      if (dragRef.current.mode === 'move-start') {
        if (row === goalRef.current.row && col === goalRef.current.col) return;
        if (gridRef.current[row][col] === 1 || gridRef.current[row][col] === 7 || gridRef.current[row][col] === 8) return;
        startRef.current = { row, col };
        const tempGrid = gridRef.current.map(r => [...r]);
        setGrid(tempGrid);
      } else if (dragRef.current.mode === 'move-goal') {
        if (row === startRef.current.row && col === startRef.current.col) return;
        if (gridRef.current[row][col] === 1 || gridRef.current[row][col] === 7 || gridRef.current[row][col] === 8) return;
        goalRef.current = { row, col };
        const tempGrid = gridRef.current.map(r => [...r]);
        setGrid(tempGrid);
      } else if (dragRef.current.mode === 'move-decoy') {
        if (row === startRef.current.row && col === startRef.current.col) return;
        if (row === goalRef.current.row && col === goalRef.current.col) return;
        if (gridRef.current[row][col] !== 0) return;
        if (dragDecoyRef.current) {
          gridRef.current[dragDecoyRef.current.row][dragDecoyRef.current.col] = 0;
          gridRef.current[row][col] = 8;
          dragDecoyRef.current = { row, col };
          const tempGrid = gridRef.current.map(r => [...r]);
          setGrid(tempGrid);
        }
      } else {
        applyCell(rc);
      }
    }
  };

  const handleMouseUpOrLeave = () => {
    if (dragRef.current.active) {
      dragRef.current.active = false;
      const finalGrid = gridRef.current.map(r => [...r]);
      setGrid(finalGrid);
      if (selectedChapter) {
        chapterGridsRef.current[selectedChapter] = {
          grid: finalGrid,
          start: { ...startRef.current },
          goal: { ...goalRef.current }
        };
      }
      triggerRecompute(algo, finalGrid);
    }
  };

  const drawMap = (ctx: CanvasRenderingContext2D, g: Grid, _start: Cell, goal: Cell, moving: Cell | null, cSize: number, fogState?: Set<string>, beliefState?: Cell[], agents?: {row: number, col: number, type: string}[]) => {
    const w = COLS * cSize;
    const h = ROWS * cSize;
    if (ctx.canvas.width !== w) ctx.canvas.width = w;
    if (ctx.canvas.height !== h) ctx.canvas.height = h;
    ctx.clearRect(0, 0, w, h);
    
    ctx.fillStyle = '#031710';
    ctx.fillRect(0, 0, w, h);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = c * cSize;
        const y = r * cSize;
        
        const baseTerrain = gridRef.current?.[r]?.[c];
        const currentVal = g[r]?.[c];
        
        if (baseTerrain === 1 || currentVal === 1) { 
          ctx.fillStyle = '#7c2d12';
          ctx.fillRect(x + 1, y + 1, cSize - 2, cSize - 2);
          ctx.strokeStyle = '#9a3412';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 1, y + 1, cSize - 2, cSize - 2);
          
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
          ctx.beginPath();
          ctx.moveTo(x + 1, y + cSize/2); ctx.lineTo(x + cSize - 1, y + cSize/2);
          ctx.moveTo(x + cSize/2, y + 1); ctx.lineTo(x + cSize/2, y + cSize/2);
          ctx.moveTo(x + cSize/3, y + cSize/2); ctx.lineTo(x + cSize/3, y + cSize - 1);
          ctx.stroke();
        }
        else if (baseTerrain === 6) {
          ctx.fillStyle = '#3d2314';
          ctx.fillRect(x + 1, y + 1, cSize - 2, cSize - 2);
          ctx.strokeStyle = '#24140b';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 1, y + 1, cSize - 2, cSize - 2);
          
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
          ctx.beginPath();
          ctx.moveTo(x + 3, y + cSize/2); ctx.lineTo(x + cSize - 3, y + cSize/2);
          ctx.stroke();
        }
        else if (baseTerrain === 7) {
          drawHunter(ctx, r, c, cSize, monsterImgRef.current);
        }
        else if (baseTerrain === 8) {
          drawRottenMeat(ctx, r, c, cSize);
        }

        if (baseTerrain !== 1 && baseTerrain !== 7 && baseTerrain !== 8) {
          if (currentVal === 2) drawVisited(ctx, x, y, cSize);
          else if (currentVal === 3) drawFrontier(ctx, x, y, cSize);
          else if (currentVal === 4) {
            drawVisited(ctx, x, y, cSize);
            drawPathCell(ctx, x, y, cSize);
          }
        }
        
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.03)';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(x, y, cSize, cSize);
      }
    }
    
    const pathCells: Cell[] = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (g[r]?.[c] === 4) pathCells.push({ row: r, col: c });
      }
    }
    if (pathCells.length > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 5]);
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 8;
      
      ctx.beginPath();
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (g[r]?.[c] === 4) {
            if (c + 1 < COLS && g[r]?.[c + 1] === 4) {
              ctx.moveTo(c * cSize + cSize/2, r * cSize + cSize/2);
              ctx.lineTo((c + 1) * cSize + cSize/2, r * cSize + cSize/2);
            }
            if (r + 1 < ROWS && g[r + 1]?.[c] === 4) {
              ctx.moveTo(c * cSize + cSize/2, r * cSize + cSize/2);
              ctx.lineTo(c * cSize + cSize/2, (r + 1) * cSize + cSize/2);
            }
          }
        }
      }
      ctx.stroke();
      ctx.restore();
    }
    
    drawStation(ctx, goal.row, goal.col, cSize, meatImgRef.current);
    
    if (beliefState) {
      const uniqueKeys = new Set<string>();
      for (const b of beliefState) {
        const key = `${b.row},${b.col}`;
        if (!uniqueKeys.has(key)) {
          uniqueKeys.add(key);
          drawHuman(ctx, b.row, b.col, cSize, true, avatarImgRef.current);
        }
      }
    }



    if (agents) {
      for (const a of agents) {
        if (a.type === 'monster') {
          drawHunter(ctx, a.row, a.col, cSize, monsterImgRef.current);
        } else if (a.type === 'x') {
          drawRottenMeat(ctx, a.row, a.col, cSize);
        } else if (a.type === 'highlight') {
          drawFrontier(ctx, a.col * cSize, a.row * cSize, cSize);
        } else if (a.type === 'beam-agent') {
          drawHuman(ctx, a.row, a.col, cSize, true, avatarImgRef.current);
        }
      }
    }

    const shouldDrawMain = (algo !== 'LocalBeam' && algo !== 'SensorlessSearch');
    if (moving && shouldDrawMain) drawHuman(ctx, moving.row, moving.col, cSize, false, avatarImgRef.current);
    
    if (fogState) {
       ctx.fillStyle = 'rgba(2, 8, 5, 0.96)';
       for (let r = 0; r < ROWS; r++) {
         for (let c = 0; c < COLS; c++) {
            if (!fogState.has(`${r},${c}`)) {
               ctx.fillRect(c * cSize, r * cSize, cSize, cSize);
               ctx.strokeStyle = 'rgba(52, 211, 153, 0.05)';
               ctx.beginPath(); ctx.moveTo(c*cSize, r*cSize); ctx.lineTo((c+1)*cSize, (r+1)*cSize); ctx.stroke();
            }
         }
       }
     }
  };

  useEffect(() => {
    const loop = () => {
      if (!isRaceMode) {
        if (canvasRef.current) {
           const ctx = canvasRef.current.getContext('2d');
           if (ctx) {
              if (status === 'standby' || computedSteps.length === 0) {
                 drawMap(
                   ctx,
                   gridRef.current,
                   startRef.current,
                   goalRef.current,
                   startRef.current,
                   CELL
                 );
              } else {
                 const currentFrame = computedSteps[currentStepIndex];
                 if (currentFrame) {
                    drawMap(
                      ctx, 
                      currentFrame.grid, 
                      startRef.current, 
                      goalRef.current, 
                      currentFrame.currentPos, 
                      CELL, 
                      currentFrame.fogState, 
                      currentFrame.beliefState, 
                      currentFrame.agents
                    );
                 }
              }
           }
        }
      } else {
        const raceAlgos = currentChapter?.algos || [];
        const cSize = Math.floor(Math.min(18, (window.innerWidth - 64) / Math.max(1, raceAlgos.length) / COLS));
        
        raceAlgos.forEach((a, i) => {
          const canvas = raceCanvasesRef.current[i];
          const g = raceStatus === 'standby' ? gridRef.current : raceGridsRef.current[i];
          const pos = raceStatus === 'standby' ? startRef.current : (racePosRef.current[i] || startRef.current);
          
          if (canvas && g && g.length > 0) {
             const ctx = canvas.getContext('2d');
             if (ctx) {
                let agentsList = undefined;
                if (raceStatus === 'standby' && ['Minimax', 'AlphaBeta', 'Expectimax'].includes(a)) {
                   agentsList = [{row: 18, col: 10, type: 'monster'}];
                }
                drawMap(ctx, g, startRef.current, goalRef.current, pos, cSize, undefined, undefined, agentsList);
             }
          }
        });
      }
      
      if (raceWinnerSpotlight && spotlightCanvasRef.current) {
        const ctx = spotlightCanvasRef.current.getContext('2d');
        if (isReplaying) {
           if (ctx) drawMap(ctx, replayGridRef.current, startRef.current, goalRef.current, replayPosRef.current, CELL);
        } else {
           const raceAlgos = currentChapter?.algos || [];
           const winnerIdx = raceAlgos.indexOf(raceWinnerSpotlight);
           let g = gridRef.current;
           let pos = startRef.current;
           if (winnerIdx !== -1 && raceGridsRef.current[winnerIdx]) {
              g = raceGridsRef.current[winnerIdx];
              pos = racePosRef.current[winnerIdx];
           }
           if (ctx) drawMap(ctx, g, startRef.current, goalRef.current, pos, CELL);
        }
      }

      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isRaceMode, computedSteps, currentStepIndex, raceStatus, raceWinnerSpotlight, isReplaying, status, currentChapter, imagesLoaded, speed]);

  const getStatusTextVietnamese = (s: string) => {
    switch (s) {
      case 'standby': return 'SẴN SÀNG';
      case 'running': return 'ĐANG CHẠY';
      case 'paused': return 'TẠM DỪNG';
      case 'found': return 'THÀNH CÔNG';
      case 'blocked': return 'BỊ CHẶN';
      case 'stepping': return 'TỪNG BƯỚC';
      case 'finished': return 'HOÀN THÀNH';
      default: return s.toUpperCase();
    }
  };

  if (screen === 'menu') {
    return (
      <div className="app screen-menu" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div className="menu-content" style={{ textAlign: 'center' }}>
          <h1 className="hud-title" style={{ fontSize: '5rem', marginBottom: '1rem' }}>PRIMORDIAL AI</h1>
          <p className="hud-sub" style={{ fontSize: '1.5rem', marginBottom: '4rem', opacity: 0.8 }}>Hành Trình Sinh Tồn Rừng Rậm Amazon</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center' }}>
            <button className="btn primary menu-btn" onClick={() => { playClick(); setScreen('chapters'); }} style={{ padding: '20px 60px', fontSize: '1.5rem' }}>BẮT ĐẦU PHIÊU LƯU</button>
            <button className="btn outline menu-btn" onClick={() => { playClick(); setShowSettings(true); }} style={{ padding: '16px 48px', fontSize: '1.2rem' }}>CÀI ĐẶT</button>
          </div>
        </div>
        {showSettings && (
          <div className="overlay" onClick={() => setShowSettings(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
               <h2>Cài đặt & Chú thích bản đồ</h2>
               <div className="legend-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
                 <div className="legend-row"><span className="dot astro" /><span>Thổ dân Amazon (Bắt đầu)</span></div>
                 <div className="legend-row"><span className="dot dest" /><span>Cục thịt rừng (Đích đến)</span></div>
                 <div className="legend-row"><span className="dot wall" /><span>Cây rậm rạp (Vật cản)</span></div>
                 <div className="legend-row"><span className="dot visited" /><span>Đất đã qua</span></div>
                 <div className="legend-row"><span className="dot frontier" /><span>Vùng biên tìm kiếm</span></div>
                 <div className="legend-row"><span className="dot path" /><span>Đường đi tối ưu</span></div>
                 <div className="legend-row"><span className="dot swamp" /><span>Đầm lầy (tốn 3 NL)</span></div>
                 <div className="legend-row"><span className="dot rotten-meat" /><span>Mồi giả hoang dã</span></div>
                 <div className="legend-row"><span className="dot monster" /><span>Quái vật (Tuần tra/Đuổi bắt)</span></div>
               </div>
               <p className="modal-desc" style={{marginBottom: 20}}>
                 Mẹo: Giữ chuột trái để vẽ nhanh vật cản trên bản đồ. Giữ phím <b>Shift</b> kết hợp kéo chuột trái để xóa vật cản.
               </p>
               <button className="modal-close" onClick={() => setShowSettings(false)}>ĐÓNG</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (screen === 'chapters') {
    return (
      <div className="app screen-chapters">
        <header className="hud-top">
          <button className="header-btn" onClick={() => setScreen('menu')}>⬅ QUAY LẠI MENU</button>
          <h2 className="hud-title" style={{ fontSize: '24px' }}>BẢN ĐỒ THÁM HIỂM</h2>
        </header>
        <div className="chapter-list">
          {CHAPTERS.map(c => (
            <button key={c.id} className="chapter-item-btn" onClick={() => { loadChapter(c.id); setScreen('game'); }}>
              CHẶNG {c.id}: {c.name}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="hud-top">
        <div>
          <h1 className="hud-title">PRIMORDIAL AI</h1>
          <p className="hud-sub">ĐƠN VỊ PHIÊU LƯU // {currentChapter?.name}</p>
        </div>
        <div className="hud-controls">
          <button className="header-btn" onClick={() => { playClick(); setScreen('chapters'); }}>⬅ ĐỔI CHẶNG</button>
          {!isRaceMode && (
             <div className="algo-selector">
               {currentChapter?.algos.map((a) => (
                 <button key={a} className={`algo-btn ${algo === a ? 'active' : ''}`} onClick={() => handleAlgoSelect(a)}>{displayAlgoName(a)}</button>
               ))}
             </div>
          )}
          <button className={`header-btn ${isRaceMode ? 'primary' : ''}`} onClick={toggleRaceMode}>
             {isRaceMode ? 'QUAY LẠI' : '🏁 CHẾ ĐỘ ĐUA'}
          </button>
          <button className={`header-btn ${isMusicOn ? 'active' : ''}`} onClick={() => setIsMusicOn(!isMusicOn)}>
             {isMusicOn ? '🔊 NHẠC BẬT' : '🔇 NHẠC TẮT'}
          </button>
        </div>
      </header>
      
      <main className="game-stage">
        {!isRaceMode ? (
          <div className="simulator-layout">
            <div className="sidebar-left">
              <div className="legend-card-title">CÔNG CỤ VẼ BẢN ĐỒ</div>
              <div className="brush-selector-vertical" style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
                 {selectedChapter !== 6 && (
                   <button 
                     className={`btn outline small ${brushType === 'wall' ? 'active' : ''}`} 
                     onClick={() => setBrushType('wall')}
                     style={{ width: '100%', justifyContent: 'flex-start', padding: '10px 14px' }}
                   >
                     🧱 CÂY RẬM
                   </button>
                 )}
                 {[2, 3, 4, 5].includes(selectedChapter) && (
                   <button 
                     className={`btn outline small ${brushType === 'swamp' ? 'active' : ''}`} 
                     onClick={() => setBrushType('swamp')}
                     style={{ width: '100%', justifyContent: 'flex-start', padding: '10px 14px' }}
                   >
                     🟫 ĐẦM LẦY
                   </button>
                 )}
                 {[5, 6].includes(selectedChapter) && (
                   <button 
                     className={`btn outline small ${brushType === 'monster' ? 'active' : ''}`} 
                     onClick={() => setBrushType('monster')}
                     style={{ width: '100%', justifyContent: 'flex-start', padding: '10px 14px' }}
                   >
                     🦖 QUÁI VẬT
                   </button>
                 )}
                 {selectedChapter === 3 && (
                    <button 
                      className={`btn outline small ${brushType === 'decoy' ? 'active' : ''}`} 
                      onClick={() => setBrushType('decoy')}
                      style={{ width: '100%', justifyContent: 'flex-start', padding: '10px 14px' }}
                    >
                      🥩 MỒI GIẢ
                    </button>
                  )}
              </div>

              <div className="legend-card-title">THAO TÁC BẢN ĐỒ</div>
              <div className="map-actions-vertical" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '16px' }}>
                 <button className="btn outline small" onClick={resetMap} style={{ padding: '8px 4px' }}>LÀM MỚI</button>
                 <button className="btn outline small" onClick={randomizePositions} style={{ padding: '8px 4px' }}>NGẪU NHIÊN</button>
                 <button className="btn danger small" onClick={clearAll} style={{ gridColumn: 'span 2', padding: '10px' }}>XÓA TOÀN BỘ</button>
              </div>

              <div className="legend-card-title">HƯỚNG DẪN VẼ</div>
              <p style={{ fontSize: '11px', color: '#84a396', lineHeight: '1.5', marginBottom: '8px' }}>
                * Nhấp và kéo chuột để vẽ vật cản trên bản đồ.<br/>
                * Giữ phím <b>Shift</b> khi di chuột để xóa vật cản.<br/>
                * Bấm nút Auto để chạy tự động hoặc đi từng bước bằng mũi tên điều hướng.
              </p>
              
              <div className="legend-card-title">CHÚ THÍCH KÝ HIỆU</div>
              <div className="legend-list">
                <div className="legend-item"><span className="dot astro" /><span>Thổ dân Amazon (Bắt đầu)</span></div>
                <div className="legend-item"><span className="dot dest" /><span>Cục thịt rừng (Đích đến)</span></div>
                <div className="legend-item"><span className="dot wall" /><span>Cây rậm rạp (Vật cản)</span></div>
                <div className="legend-item"><span className="dot path" /><span>Đường đi tối ưu</span></div>
                
                {/* Đất đã qua & Vùng biên - chỉ hiện khi không phải chặng 4 Sensorless/AndOr (để giữ giao diện sạch) */}
                {currentChapter?.id !== 4 && (
                  <>
                    <div className="legend-item"><span className="dot visited" /><span>Đất đã qua (Đã xét)</span></div>
                    {currentChapter?.id !== 3 && (
                      <div className="legend-item"><span className="dot frontier" /><span>Vùng biên quét tìm kiếm</span></div>
                    )}
                  </>
                )}

                {/* Chặng 2: Đầm lầy */}
                {currentChapter?.id === 2 && (
                  <div className="legend-item"><span className="dot swamp" /><span>Đầm lầy hoang dã (NL: 3)</span></div>
                )}

                {/* Chặng 3: Mồi giả */}
                {currentChapter?.id === 3 && (
                  <div className="legend-item"><span className="dot rotten-meat" /><span>Mồi giả hoang dã (Ô bẫy)</span></div>
                )}

                {/* Chặng 4: Sương mù */}
                {currentChapter?.id === 4 && (
                  <>
                    <div className="legend-item"><span className="dot visited" style={{ backgroundColor: 'rgba(2, 8, 5, 0.96)', border: '1px solid rgba(52, 211, 153, 0.15)' }} /><span>Sương mù rừng rậm</span></div>
                  </>
                )}

                {/* Chặng 5: Quái vật tuần tra */}
                {currentChapter?.id === 5 && (
                  <div className="legend-item"><span className="dot monster" /><span>Thú săn mồi tuần tra</span></div>
                )}

                {/* Chặng 6: Quái vật rượt đuổi */}
                {currentChapter?.id === 6 && (
                  <div className="legend-item"><span className="dot monster" /><span>Quái vật rượt đuổi (Tầm 3x3)</span></div>
                )}
              </div>
            </div>
            
            <div className="simulation-center">
              <div className="canvas-wrap">
                <canvas
                  ref={canvasRef}
                  className="stage"
                  width={CW}
                  height={CH}
                  onMouseDown={handleCanvasMouseEvents}
                  onMouseMove={handleCanvasMouseEvents}
                  onMouseUp={handleMouseUpOrLeave}
                  onMouseLeave={handleMouseUpOrLeave}
                  onKeyDown={(e) => { if (e.key === 'Shift') modeRef.current = 'remove'; }}
                  onKeyUp={(e) => { if (e.key === 'Shift') modeRef.current = 'add'; }}
                  tabIndex={0}
                />
              </div>
              
              <div className="action-bar">
                <div className="status-pill">{getStatusTextVietnamese(status)}</div>
                <button className="btn" onClick={handleStepBackward} disabled={currentStepIndex === 0} title="Lùi 1 bước">
                  |◀ LÙI
                </button>
                <button className="btn primary" onClick={status === 'running' ? pauseAuto : runAuto}>
                  {status === 'running' ? '⏸ TẠM DỪNG' : (status === 'paused' ? '▶ TIẾP TỤC' : '▶ TỰ ĐỘNG')}
                </button>
                <button className="btn" onClick={handleStepForward} disabled={currentStepIndex === computedSteps.length - 1} title="Tiến 1 bước">
                  TIẾN ▶|
                </button>
                <div className="speed-control">
                   <span>TỐC ĐỘ: {speed}</span>
                   <input type="range" min={1} max={10} value={speed} onChange={e => setSpeed(Number(e.target.value))} />
                </div>
              </div>
            </div>
            
            <div className="sidebar-right">
              <div className="hud-overlay">
                 <div className="hud-stat-title">BẢNG ĐIỀU KHIỂN HÀNH TRÌNH</div>
                 <div className="hud-stat-row"><span>THUẬT TOÁN: <span className="hud-stat-val highlight">{displayAlgoName(algo)}</span></span></div>
                 <div className="hud-stat-row"><span>SỐ BƯỚC DUYỆT: <span className="hud-stat-val">{singleStats.steps}</span></span></div>
                 <div className="hud-stat-row"><span>SỐ Ô ĐÃ DUYỆT: <span className="hud-stat-val">{singleStats.visited}</span></span></div>
                 {algo === 'SimulatedAnnealing' && singleStats.temp !== undefined && (
                   <div className="hud-stat-row">
                     <span>NHIỆT ĐỘ (T): <span className="hud-stat-val yellow">{singleStats.temp.toFixed(2)}</span></span>
                   </div>
                 )}
                 <div className="hud-stat-row"><span>BỘ NHỚ LỚN NHẤT: <span className="hud-stat-val cyan">{singleStats.maxMemory} ô</span></span></div>
                 {singleStats.path > 0 && (
                   <div className="hud-stat-row">
                     <span>
                       {['UCS', 'Greedy', 'AStar'].includes(algo) ? 'NĂNG LƯỢNG TIÊU THỤ: ' : 'CHIỀU DÀI ĐƯỜNG ĐI: '}
                       <span className="hud-stat-val success">
                         {singleStats.path} {['UCS', 'Greedy', 'AStar'].includes(algo) ? 'năng lượng' : 'bước'}
                       </span>
                     </span>
                   </div>
                 )}
                 {currentStepRef.current?.message && (
                   <div className="hud-stat-row" style={{ marginTop: '12px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '12px', flexDirection: 'column', alignItems: 'flex-start' }}>
                     <span className="hud-stat-val success" style={{ fontSize: '11px', textTransform: 'none', whiteSpace: 'pre-wrap', fontFamily: 'var(--font-mono)', overflowY: 'auto', maxHeight: '120px', width: '100%', wordBreak: 'break-all', display: 'block', lineHeight: '1.4' }}>
                       {currentStepRef.current.message}
                     </span>
                   </div>
                 )}
               </div>
                
                <div className="pseudocode-title">NHẬT KÝ HÀNH ĐỘNG ({currentStepIndex} BƯỚC)</div>
                <div className="pseudocode-box" style={{ maxHeight: '110px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: '#a7f3d0' }}>
                  {getActionLogs().length === 0 && <span style={{ opacity: 0.5 }}>Chưa có hành động nào.</span>}
                  {getActionLogs().map((log, idx) => (
                    <div key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '3px' }}>
                      {log}
                    </div>
                  ))}
                </div>

                <div className="pseudocode-title">MÃ GIẢ TIẾNG VIỆT</div>
                <div className="pseudocode-box" style={{ display: 'flex', flexDirection: 'column', gap: '2px', overflowY: 'auto', maxHeight: '180px' }}>
                  {ALGO_PSEUDO[algo].split('\n').map((line, idx) => {
                    const activeLineIndex = getHighlightLine(algo, currentStepRef.current?.status || status, currentStepIndex);
                    const isActive = activeLineIndex === idx;
                    return (
                      <div
                        key={idx}
                        className={`pseudocode-line ${isActive ? 'active' : ''}`}
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '11px',
                          whiteSpace: 'pre',
                          padding: '2px 6px',
                          borderRadius: '3px',
                          transition: 'background-color 0.2s, color 0.2s',
                          color: isActive ? '#38bdf8' : '#84a396',
                          backgroundColor: isActive ? 'rgba(56, 189, 248, 0.15)' : 'transparent',
                          borderLeft: isActive ? '3px solid #38bdf8' : '3px solid transparent',
                          fontWeight: isActive ? 'bold' : 'normal',
                          textShadow: isActive ? '0 0 4px rgba(56, 189, 248, 0.4)' : 'none'
                        }}
                      >
                        {line}
                      </div>
                    );
                  })}
                </div>
            </div>
          </div>
        ) : (
          <div className="race-layout">
            <div className="race-container">
              {currentChapter?.algos.map((a, idx) => (
                <div key={a} className={`race-map ${raceWinner === a ? 'winner' : raceWinner ? 'loser' : ''}`}>
                   <h3 className="race-title">{displayAlgoName(a)}</h3>
                   <canvas
                     ref={(el) => { raceCanvasesRef.current[idx] = el; }}
                     className="stage"
                     width={COLS * 18}
                     height={ROWS * 18}
                     tabIndex={0}
                   />
                   <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#cbd5e1', marginTop: '6px' }}>
                     <div>Duyệt: {raceStats.current[a]?.visited || 0} | Bộ nhớ: {raceStats.current[a]?.maxMemory || 0}</div>
                     {raceStats.current[a]?.path > 0 && (
                       <div style={{ color: 'var(--success)', fontWeight: 'bold' }}>Đường đi: {raceStats.current[a]?.path} bước</div>
                     )}
                   </div>
                </div>
              ))}
            </div>
            
            <div className="action-bar" style={{ marginTop: '20px' }}>
              <div className="status-pill">{getStatusTextVietnamese(raceStatus)}</div>
              {raceWinner && <div className="status-pill" style={{ borderColor: '#38bdf8', color: '#38bdf8' }}>🏆 {raceWinner}</div>}
              <button className="btn primary" onClick={raceStatus === 'running' ? pauseRace : startRace}>
                {raceStatus === 'running' ? '⏸ TẠM DỪNG' : (raceStatus === 'paused' ? '▶ TIẾP TỤC' : '🏁 BẮT ĐẦU ĐUA')}
              </button>
              <button className="btn outline" onClick={resetMap}>LÀM MỚI BẢN ĐỒ</button>
              <div className="speed-control">
                 <span>TỐC ĐỘ: {speed}</span>
                 <input type="range" min={1} max={10} value={speed} onChange={e => setSpeed(Number(e.target.value))} />
              </div>
            </div>
          </div>
        )}
      </main>

      {raceWinnerSpotlight && (
        <div className="overlay" onClick={closeSpotlight}>
          <div className="modal spotlight" onClick={e => e.stopPropagation()}>
             <h2>{raceWinnerSpotlight} THÀNH CÔNG!</h2>
             <canvas ref={spotlightCanvasRef} className="stage" width={CW} height={CH} />
             <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                <button className="btn primary" onClick={startReplay}>XEM LẠI</button>
                <button className="btn outline" onClick={closeSpotlight}>ĐÓNG</button>
             </div>
          </div>
        </div>
      )}

      {showResultPopup && (
        <div className="overlay" style={{ zIndex: 9999 }}>
          <div className="modal" style={{ textAlign: 'center', padding: '40px', maxWidth: '420px', background: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(255,255,255,0.15)' }}>
            {showResultPopup === 'win' ? (
              <>
                <div style={{ fontSize: '4.5rem', marginBottom: '16px', filter: 'drop-shadow(0 0 10px rgba(52, 211, 153, 0.4))' }}>🎉</div>
                <h2 style={{ color: '#34d399', marginBottom: '12px', fontFamily: 'var(--font-title)', textShadow: '0 0 8px rgba(52, 211, 153, 0.3)' }}>CHIẾN THẮNG!</h2>
                <p style={{ color: '#cbd5e1', marginBottom: '24px', fontSize: '13.5px', lineHeight: '1.5' }}>Bạn đã dẫn dắt Thổ dân vượt qua mọi hiểm họa vũ trụ và tìm thấy Đích đến thành công!</p>
              </>
            ) : (
              <>
                <div style={{ fontSize: '4.5rem', marginBottom: '16px', filter: 'drop-shadow(0 0 10px rgba(244, 63, 94, 0.4))' }}>💀</div>
                <h2 style={{ color: '#f43f5e', marginBottom: '12px', fontFamily: 'var(--font-title)', textShadow: '0 0 8px rgba(244, 63, 94, 0.3)' }}>BỊ KẸT!</h2>
                <p style={{ color: '#cbd5e1', marginBottom: '24px', fontSize: '13.5px', lineHeight: '1.5' }}>Không có lối thoát! Thổ dân đã bị kẹt lại giữa không gian vô tận.</p>
              </>
            )}
            <button className="btn primary" onClick={() => { playClick(); setShowResultPopup(null); }} style={{ padding: '10px 40px', fontSize: '14px' }}>
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const displayAlgoName = (name: string) => name === 'AStar' ? 'A*' : name;

const ALGO_PSEUDO: Record<AlgoType, string> = {
  BFS: `Khởi tạo Queue = [Start], Visited = {Start}
Lặp khi Queue không rỗng:
  curr = lấy phần tử đầu từ Queue
  Nếu curr == Goal -> Trả về Đường đi
  Với mỗi láng giềng nb của curr:
    Nếu nb chưa duyệt:
      Thêm nb vào Visited, đặt parent của nb = curr
      Thêm nb vào Queue
Trả về Thất bại`,
  DFS: `Khởi tạo Stack = [Start], Visited = {}
Lặp khi Stack không rỗng:
  curr = lấy phần tử cuối từ Stack
  Nếu curr đã duyệt -> Bỏ qua
  Thêm curr vào Visited
  Nếu curr == Goal -> Trả về Đường đi
  Với mỗi láng giềng nb của curr:
    Nếu nb chưa duyệt:
      Đặt parent của nb = curr, thêm nb vào Stack
Trả về Thất bại`,
  IDS: `Lặp độ sâu giới hạn d = 0, 1, 2, ...:
  Thực hiện DFS giới hạn độ sâu d
  Nếu tìm thấy Goal -> Trả về Đường đi
  Nếu không còn nút nào bị cắt -> Trả về Thất bại`,
  UCS: `[Đánh giá bằng: Chi phí đường đi g(n) (Đầm lầy = 3, Đường = 1)]
Khởi tạo Frontier = Hàng đợi ưu tiên [(0, Start)], Reached = {Start: 0}
Lặp khi Frontier không rỗng:
  curr = lấy nút có chi phí g nhỏ nhất từ Frontier
  Nếu curr == Goal -> Trả về Đường đi
  Với mỗi láng giềng nb của curr:
    g_mới = g(curr) + chi_phí(curr, nb)
    Nếu nb chưa có trong Reached hoặc g_mới < Reached[nb]:
      Reached[nb] = g_mới, đặt parent của nb = curr
      Thêm nb vào Frontier với độ ưu tiên g_mới
Trả về Thất bại`,
  Greedy: `[Đánh giá bằng: Heuristic h(n) (Khoảng cách Manhattan tới Goal)]
Khởi tạo Frontier = Hàng đợi ưu tiên [(h(Start), Start)]
Lặp khi Frontier không rỗng:
  curr = lấy nút có Heuristic h nhỏ nhất từ Frontier
  Nếu curr == Goal -> Trả về Đường đi
  Với mỗi láng giềng nb của curr:
    Nếu nb chưa duyệt:
      Đặt parent của nb = curr
      Thêm nb vào Frontier với độ ưu tiên h(nb)
Trả về Thất bại`,
  AStar: `[Đánh giá bằng: f(n) = g(n) + h(n) (g: Chi phí đường đi, h: Khoảng cách Manhattan)]
Khởi tạo Frontier = Hàng đợi ưu tiên [(f(Start), Start)] với f=g+h
Lặp khi Frontier không rỗng:
  curr = lấy nút có f nhỏ nhất từ Frontier
  Nếu curr == Goal -> Trả về Đường đi
  Với mỗi láng giềng nb của curr:
    g_mới = g(curr) + chi_phí(curr, nb)
    Nếu nb chưa có trong Reached hoặc g_mới < Reached[nb]:
      Reached[nb] = g_mới, đặt parent của nb = curr
      Thêm nb vào Frontier với độ ưu tiên f = g_mới + h(nb)
Trả về Thất bại`,
  HillClimbing: `[Đánh giá bằng: Heuristic h(n) (Mùi hương - Khoảng cách Manhattan tới đích/mồi)]
curr = Start
Lặp:
  best_nb = láng giềng có Heuristic (mùi hương) cao nhất của curr
  Nếu Heuristic(best_nb) <= Heuristic(curr) -> Trả về Thất bại (Bị kẹt)
  Đặt parent của best_nb = curr, curr = best_nb
  Nếu curr == Goal -> Trả về Đường đi`,
  LocalBeam: `[Đánh giá bằng: Heuristic h(n) (Mùi hương - Khoảng cách Manhattan tới đích/mồi)]
Chùm tia ban đầu = các láng giềng tốt nhất của Start (tối đa K)
Lặp:
  Nếu bất kỳ trạng thái nào trong chùm tia là Goal -> Trả về Đường đi
  all_successors = tập hợp các láng giềng của tất cả trạng thái trong chùm tia
  Nếu all_successors rỗng -> Trả về Thất bại (Bị kẹt)
  Sắp xếp all_successors theo Heuristic giảm dần
  Chùm tia mới = K trạng thái tốt nhất từ all_successors`,
  SimulatedAnnealing: `[Đánh giá bằng: Heuristic h(n) (Mùi hương - Khoảng cách Manhattan tới đích/mồi)]
curr = Start, Nhiệt độ T = 100.0, cooling_rate = 0.95
Lặp khi T > 0.1:
  Nếu curr == Goal -> Trả về Đường đi
  nb = chọn ngẫu nhiên một láng giềng của curr
  dE = Heuristic(nb) - Heuristic(curr)
  Nếu dE > 0 -> curr = nb
  Nếu dE <= 0 -> curr = nb với xác suất e^(dE / T)
  T = T * cooling_rate
Trả về Thất bại`,
  SensorlessSearch: `[Đánh giá bằng: f(n) = g(n) + h(n) (g: Số hành động, h: Khoảng cách Manhattan lớn nhất tới Goal)]
start_belief = Tập hợp tất cả các ô trống trên bản đồ
Frontier = Hàng đợi ưu tiên [(f(Start), start_belief)]
Reached = {start_belief: 0}
Lặp khi Frontier không rỗng:
  current_belief = lấy belief có chi phí nhỏ nhất từ Frontier
  Nếu current_belief chỉ chứa ô Goal -> Trả về Đường đi (Lộ trình)
  Với mỗi action thuộc {LÊN, XUỐNG, TRÁI, PHẢI}:
    new_belief = tập hợp kết quả khi áp dụng action cho mọi ô trong current_belief
    Nếu new_belief chưa có trong Reached hoặc chi phí mới tối ưu hơn:
      Thêm new_belief vào Frontier, lưu parent
Trả về Thất bại`,
  OnlineSearch: `[Đánh giá bằng: f(n) = g(n) + h(n) (Sử dụng A* trên bản đồ đã khám phá)]
Map_đã_mở = chứa các ô trong tầm nhìn (bán kính 2) của Start
đường_dự_kiến = Danh sách rỗng
Lặp khi vị trí hiện tại chưa đến Goal:
  Cập nhật Map_đã_mở (quét sương mù xung quanh vị trí hiện tại)
  Nếu đường_dự_kiến bị chặn bởi tường trong Map_đã_mở: đường_dự_kiến = rỗng
  Nếu đường_dự_kiến rỗng:
    đường_dự_kiến = A_Star_Giả_Định_Đường_Trống(vị trí hiện tại, Goal, Map_đã_mở)
  Nếu vẫn thất bại:
    đường_dự_kiến = A_Star_Tới_Ô_Chưa_Khám_Phá_Gần_Nhất(vị trí hiện tại, Map_đã_mở)
  Nếu đường_dự_kiến vẫn rỗng ➔ Trả về Thất bại (Vô nghiệm)
  Di chuyển 1 bước dọc theo đường_dự_kiến`,
  AndOrSearch: `Khởi động OR_Search(Start, Goal, []):
  Nếu state == Goal ➔ Trả về Kế hoạch rỗng
  Nếu state đã nằm trong current_path ➔ Trị là CYCLE (Success/Safe)
  outcomes = TẤT CẢ ô lân cận hợp lệ (lên đến 4 hướng)
  kế_hoạch_AND = AND_Search(outcomes, Goal, [state] + current_path)
  Nếu kế_hoạch_AND != Thất bại ➔ Trả về kế_hoạch_AND
AND_Search(tập_hợp_states, Goal, current_path):
  Với mỗi state_x trong tập_hợp_states:
    kế_hoạch_x = OR_Search(state_x, Goal, current_path)
    Nếu kế_hoạch_x == Thất bại ➔ Trả về Thất bại (1 nhánh fail = tất cả fail)
  Trả về kế_hoạch_điều_kiện (Hiển thị 1 đường đi ngắn nhất BFS)`,
  AC3: `Backtracking_MAC(assignment, csp):
  Nếu assignment hoàn chỉnh ➔ Trả về assignment
  var_t = Chọn bước thời gian tiếp theo t
  Với mỗi tọa_độ trong Order_Domain_Values(var_t, assignment, csp):
    Thêm {var_t: tọa_độ} vào assignment
    Nếu AC3(csp) == true: // Duy trì nhất quán cung
      res = Backtracking_MAC(assignment, csp)
      Nếu res != thất bại ➔ Trả về res
    Xóa {var_t: tọa_độ} khỏi assignment
AC3(csp):
  Lặp khi Queue cung (Xi, Xj) không rỗng:
    (Xi, Xj) = Queue.pop()
    Nếu Revise(csp, Xi, Xj) == true:
      Nếu domains[Xi] rỗng ➔ Trả về false
      Thêm các cung kề của Xi vào Queue
  Trả về true`,
  BacktrackingSearch: `Backtracking_ForwardChecking(assignment, csp):
  Nếu assignment hoàn chỉnh (đã vạch xong đường tới đích) ➔ Trả về assignment
  var_t = Chọn bước thời gian tiếp theo t
  Với mỗi tọa_độ trong Order_Domain_Values(var_t, assignment, csp):
    Nếu tọa_độ hợp lệ (kề với bước trước & an toàn):
      Thêm {var_t: tọa_độ} vào assignment
      inferences = Lọc_bọc_tọa_độ_bị_thú_ăn_thịt_ở_bước_kế_tiếp(csp, var_t, tọa_độ)
      Nếu inferences != thất bại:
        res = Backtracking_ForwardChecking(assignment, csp)
        Nếu res != thất bại ➔ Trả về res
      Khôi phục lại Domain đã bị lọc (inferences), xóa {var_t: tọa_độ}
  Trả về Thất bại`,
  MinConflicts: `[Đánh giá bằng: Số lượng ràng buộc bị va chạm (Conflicts)]
current_path = Tạo lộ trình gán giá trị ban đầu (Start ➔ Goal)
Lặp từ 1 tới max_steps:
  Nếu current_path thỏa mãn mọi ràng buộc (số xung đột == 0) ➔ Trả về current_path
  var_t = Chọn ngẫu nhiên một bước đi (thời điểm t) đang bị va chạm
  tọa_độ_ít_xung_đột_nhất = giá trị trong Domain[var_t] gây ra ít va chạm nhất
  Gán current_path[var_t] = tọa_độ_ít_xung_đột_nhất
Trả về Thất bại`,
  Minimax: `[Đánh giá bằng: Giá trị lượng giá trạng thái (Utility/Evaluation Value)]
Minimax_Decision(state): // Lượt Quái vật (MAX)
  Lựa chọn action tối ưu nhất cực đại hóa giá trị của Min_Value
Max_Value(state):
  Nếu game_over ➔ Trả về Giá trị đánh giá
  v = -VÔ_CỰC
  Với mỗi action: v = max(v, Min_Value(Successor(state, action)))
  Trả về v
Min_Value(state): // Lượt Astro (MIN)
  Nếu game_over ➔ Trả về Giá trị đánh giá
  v = +VÔ_CỰC
  Với mỗi action: v = min(v, Max_Value(Successor(state, action)))
  Trả về v`,
  AlphaBeta: `[Đánh giá bằng: Giá trị lượng giá trạng thái (Utility/Evaluation Value)]
Alpha_Beta_Decision(state): // Lượt Quái vật (MAX) có cắt tỉa
  Lựa chọn action tối ưu nhất sử dụng Max_Value và Min_Value với alpha/beta
Max_Value(state, alpha, beta):
  Nếu game_over ➔ Trả về Giá trị đánh giá
  v = -VÔ_CỰC
  Với mỗi action:
    v = max(v, Min_Value(Successor(state, action), alpha, beta))
    Nếu v >= beta ➔ Trả về v // Cắt tỉa Beta
    alpha = max(alpha, v)
  Trả về v
Min_Value(state, alpha, beta): // Lượt Astro (MIN)
  Nếu game_over ➔ Trả về Giá trị đánh giá
  v = +VÔ_CỰC
  Với mỗi action:
    v = min(v, Max_Value(Successor(state, action), alpha, beta))
    Nếu v <= alpha ➔ Trả về v // Cắt tỉa Alpha
    beta = min(beta, v)
  Trả về v`,
  Expectimax: `[Đánh giá bằng: Giá trị lượng giá trạng thái (Utility/Evaluation Value)]
Expectimax_Decision(state): // Lượt Quái vật (MAX)
  Lựa chọn action tối ưu nhất sử dụng Max_Value và Expecti_Value
Max_Value(state):
  Nếu game_over ➔ Trả về Giá trị đánh giá
  v = -VÔ_CỰC
  Với mỗi action: v = max(v, Expecti_Value(Successor(state, action)))
  Trả về v
Expecti_Value(state): // Lượt Astro di chuyển ngẫu nhiên (CHANCE)
  Nếu game_over ➔ Trả về Giá trị đánh giá
  v = 0, xác_suất = 1 / số_lượng_actions
  Với mỗi action: v = v + xác_suất * Max_Value(Successor(state, action))
  Trả về v`
};




