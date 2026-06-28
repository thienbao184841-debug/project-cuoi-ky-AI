# 🎮 Game AI Visualization — Kế Hoạch Triển Khai

> **Dự án:** Đồ án Game AI — Trực quan hoá thuật toán tìm kiếm  
> **Công nghệ:** React + TypeScript + Vite + CSS thuần + Canvas API  
> **MVP Scope:** 9 thuật toán — Chặng 1 (BFS/DFS/IDS) + Chặng 2 (UCS/Greedy/A*) + Chặng 3 (Hill Climbing/Local Beam/Simulated Annealing)  
> **Kiến trúc:** 1 App duy nhất — Canvas 2D + Animation Engine

---

## Mục Lục

1. [Tổng Quan Dự Án](#1-tổng-quan-dự-án)
2. [Phạm Vi MVP](#2-phạm-vi-mvp)
3. [Cấu Trúc Thư Mục](#3-cấu-trúc-thư-mục)
4. [Component Tree & Data Flow](#4-component-tree--data-flow)
5. [Các Phase Triển Khai & Action Items](#5-các-phase-triển-khai--action-items)
6. [Dependencies & Cài Đặt](#6-dependencies--cài-đặt)
7. [Testing](#7-testing)
8. [UI Reference](#8-ui-reference)
9. [Kế Hoạch Mở Rộng](#9-kế-hoạch-mở-rộng)

---

## 1. Tổng Quan Dự Án

### 1.1 Mục Tiêu

Xây dựng ứng dụng trực quan hoá thuật toán Game AI với giao diện trực quan:

Ứng dụng cho phép chọn map + thuật toán, xem animation từng bước của thuật toán trên grid Canvas 2D.

### 1.2 Giao Diện

```
┌────────────────────────────────────────────┐
│  GAME AI — Obstacle 10x10                  │
│  Start: (0,0)  Goal: (9,9)                 │
├────────────────────────────────────────────┤
│  ┌─────────────┐  ┌──────────────────┐     │
│  │             │  │ Info Panel       │     │
│  │   Canvas    │  │ - Thuật toán     │     │
│  │   Grid      │  │ - Steps          │     │
│  │             │  │ - Stats          │     │
│  │             │  │ - Pseudocode     │     │
│  └─────────────┘  └──────────────────┘     │
├────────────────────────────────────────────┤
│ [▶ Run] [⏸ Pause] [⏪ Step] [🔄 Reset]     │
│ Speed: [═══] 1x                             │
└────────────────────────────────────────────┘
```

### 1.3 Kiến Trúc Tổng Thể

```
┌──────────────────────────────────────────────────────────────────┐
│                         REACT APP                                │
│                                                                  │
│  ┌─────────────┐     ┌─────────────────────┐                    │
│  │ Game View   │     │       GAME VIEW      │                    │
│  │ Controls    │     │                      │                    │
│  └─────────────┘     │     Canvas Grid      │                    │
│                       │                      │                    │
│  ┌──────────────────────────────────────────┐│                    │
│  │         GameContext (useReducer)          ││                    │
│  │  selectedMap, selectedAlgorithm           ││                    │
│  │  steps, currentStepIndex, isPlaying       ││                    │
│  └──────────────────────────────────────────┘│                    │
│                       │                      │                    │
│                       ▼                      │                    │
│              ┌────────────────┐              │                    │
│              │ AnimationEngine │              │                    │
│              │ CanvasRenderer  │              │                    │
│              └────────────────┘              │                    │
└──────────────────────────────────────────────┴────────────────────┘
```

### 1.4 Nguyên Lý Thiết Kế

| Nguyên lý | Áp dụng |
|-----------|---------|
| **Generator Pattern** | Mỗi thuật toán yield từng step — độc lập UI |
| **Unidirectional Data Flow** | Action → Reducer → State → UI |
| **Canvas 2D API** | Vẽ grid, không dùng DOM cho cells |
| **No extra deps** | Chỉ React, Canvas API thuần |

---

## 2. Phạm Vi MVP

### 2.1 9 Thuật Toán

| Chặng | STT | Thuật toán | Loại | Mô tả |
|-------|-----|------------|------|-------|
| **Chặng 1** | 1 | BFS | Uninformed | Queue FIFO, tìm đường ngắn nhất theo số bước |
| | 2 | DFS | Uninformed | Stack LIFO, đi sâu trước |
| | 3 | IDS | Uninformed | DFS depth-limited tăng dần |
| **Chặng 2** | 4 | UCS | Informed | PriorityQueue theo cost, tối ưu chi phí |
| | 5 | Greedy | Informed | Chỉ heuristic, nhanh nhưng không tối ưu |
| | 6 | A* | Informed | g + h, tối ưu và đầy đủ |
| **Chặng 3** | 7 | Hill Climbing | Local | Leo đồi, neighbor tốt nhất |
| | 8 | Local Beam | Local | k beam song song, top-k selection |
| | 9 | Simulated Annealing | Local | Nhảy lùi xác suất, thoát local optimum |

### 2.2 Maps

| Map | Kích thước | Mô tả |
|-----|-----------|-------|
| `empty-8x8` | 8×8 | Trống, test cơ bản |
| `u-obstacle` | 10×10 | Tường hình chữ U |
| `mixed-terrain` | 10×10 | Road + Swamp + Walls |
| `maze` | 12×12 | Mê cung nhiều ngõ cụt |
| `spiral` | 15×15 | Xoáy ốc — test độ sâu |

### 2.3 Tính Năng MVP

| Tính năng | Mô tả | Ưu tiên |
|-----------|-------|---------|
| ✅ Chọn map + 1 thuật toán | Dropdown, chạy step-by-step | P0 |
| ✅ Canvas chạy animation | Grid + visited/frontier/path | P0 |
| ✅ Playback | Run, Pause, Step Fwd/Back, Reset | P0 |
| ✅ Speed slider | 0.25x → 4x | P0 |
| ✅ Replay chạy lại | Tua lại animation từ đầu | P1 |
| ✅ InfoPanel + CodePanel | Stats + pseudocode highlight | P1 |
| ✅ Keyboard shortcuts | Space, ← →, R | P2 |

### 2.4 Non-Goals (Phase 1)

- Web Workers (sẽ làm Phase 3)
- Responsive mobile
- Drag-drop start/goal
- Random map generator
- Map editor

---

## 3. Cấu Trúc Thư Mục

```
game-ai-viz/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── README.md
│
├── public/
│   └── favicon.svg
│
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── index.css
│   │
│   ├── types/
│   │   └── index.ts           # CellType, Position, Grid, MapDef,
│   │                            Algorithm, Step, StepStats, Mode
│   │
│   ├── context/
│   │   └── GameContext.tsx     # Context + Reducer
│   │
│   ├── maps/
│   │   ├── presets.ts
│   │   └── MapGenerator.ts
│   │
│   ├── algorithms/
│   │   ├── index.ts
│   │   ├── registry.ts
│   │   ├── chapter1/ (BFS.ts, DFS.ts, IDS.ts)
│   │   ├── chapter2/ (UCS.ts, Greedy.ts, AStar.ts)
│   │   ├── chapter3/ (HillClimbing.ts, LocalBeam.ts, SimulatedAnnealing.ts)
│   │   └── common/ (gridUtils.ts, cellUtils.ts, heuristic.ts, priorityQueue.ts)
│   │
│   ├── engine/
│   │   ├── AnimationEngine.ts     # Algorithm runner
│   │   └── CanvasRenderer.ts      # Vẽ grid
│   │
│   ├── pseudocode/
│   │   ├── bfs.ts ... simulatedAnnealing.ts
│   │
│   ├── components/
│   │   ├── GameView.tsx         # Canvas + controls + info panel
│   │   └── shared/
│   │       ├── MapCanvas.tsx      # Canvas wrapper
│   │       ├── ControlPanel.tsx   # Map selector, speed slider
│   │       ├── InfoPanel.tsx      # Step info, stats
│   │       └── CodePanel.tsx      # Pseudocode với highlight
│   │
│   └── hooks/
│       └── useKeyboard.ts
```

### 3.1 Quy ước Chạy

| Thành phần | Mô tả |
|------------|-------|
| Canvas | 1 cái, ~600×600 |
| AnimationEngine | 1 engine |
| Algorithm | User chọn 1 |

---

## 4. Component Tree & Data Flow

### 4.1 Component Tree

```
<App>
  <GameProvider>
    │
    └── <GameView>
        ├── <ControlPanel>      // Map selector, algo selector, speed
        │   └── <PlaybackControls />  // Run, Pause, Step, Reset
        ├── <MapCanvas />       // 1 Canvas lớn
        ├── <InfoPanel />       // Step info, stats
        └── <CodePanel />       // Pseudocode highlight
  </GameProvider>
</App>
```

### 4.2 Data Flow

#### Flow

```
User chọn map ──► dispatch(SELECT_MAP, id)
User chọn alg ──► dispatch(SELECT_ALGO, id)
User nhấn Run ──► dispatch(RUN_ALGORITHM)
                    │
                    ▼
            AnimationEngine.run(generator)
                    │
                    ▼
            for (step of generator) {
              dispatch(APPEND_STEP, step)
              await delay(speed)
            }
                    │
                    ▼
            dispatch(FINISH)
```

### 4.3 State Shape

```typescript
interface GameState {
  // Maps
  selectedMapId: string;
  grid: CellType[][];
  start: Position;
  goal: Position;

  // Algorithms
  selectedAlgorithmId: string;

  // Execution
  speed: number;                      // 0.25 – 4
  isPlaying: boolean;
  isPaused: boolean;

  // Execution
  steps: Step[];
  currentStepIndex: number;
  isDone: boolean;
}

interface EngineState {
  steps: Step[];
  currentStepIndex: number;
  isDone: boolean;
  result: StepStats | null;
  status: 'running' | 'paused' | 'done' | 'waiting';
}
```

### 4.4 Core Types

```typescript
enum CellType {
  Empty = 0, Wall = 1, Start = 2, Goal = 3,
  Visited = 4, Frontier = 5, Path = 6, Current = 7,
}

interface Position { row: number; col: number; }
type Grid = CellType[][];

interface MapDefinition {
  id: string; name: string; description: string;
  chapter: number; grid: Grid; start: Position; goal: Position;
}

type StepType =
  | 'init' | 'enqueue' | 'dequeue' | 'visit'
  | 'expand' | 'goal' | 'fail' | 'backtrack';

interface Step {
  type: StepType;
  description: string;
  current: Position | null;
  frontier: Position[];
  visited: Position[];
  path: Position[];
  pathCost: number;
  frontierSize: number;
  depth: number;
  stats: StepStats;
  highlightedLines: number[];
}

interface StepStats {
  pathFound: boolean;
  nodesExpanded: number;
  nodesVisited: number;
  maxFrontierSize: number;
  executionTimeMs: number;
  pathLength: number;
  pathCost: number;
}

type AlgorithmFunction = (
  grid: CellType[][],
  start: Position,
  goal: Position
) => Generator<Step, StepStats, void>;

interface AlgorithmDef {
  id: string;
  name: string;
  chapter: number;
  type: 'uninformed' | 'informed' | 'local';
  complexity: string;
  fn: AlgorithmFunction;
  getPseudocode: () => string[];
}
```

---

## 5. Các Phase Triển Khai & Action Items

### Phase 1: Scaffold + Layout (0.5 ngày)

Mục tiêu: Khởi tạo project, cấu hình, dựng layout cơ bản.

| Action | File | Chi tiết |
|--------|------|----------|
| 1.1 Init | `package.json`, configs | `npm create vite@latest . -- --template react-ts` |
| 1.2 Entry | `src/main.tsx` | `createRoot`, render `<App />` |
| 1.3 Root | `src/App.tsx` | `<GameProvider><GameView /></GameProvider>` |

**Kiểm tra:** `npm run dev` → thấy giao diện + canvas cơ bản.

---

### Phase 2: Types + Context (0.5 ngày)

| Action | File | Chi tiết |
|--------|------|----------|
| 2.1 Types | `src/types/index.ts` | CellType, Position, Grid, MapDef, Step, StepStats, AlgorithmDef, EngineState, GameState, Mode |
| 2.2 Reducer | `src/context/GameContext.tsx` | GameState + GameAction union + reducer |
| 2.3 Provider + Hook | `src/context/GameContext.tsx` | GameProvider + useGame() |

**Kiểm tra:** Import useGame() → không lỗi TS.

---

### Phase 3: Map Presets (0.5 ngày)

| Action | File | Chi tiết |
|--------|------|----------|
| 3.1 Map data | `src/maps/presets.ts` | 5 maps: empty-8x8, u-obstacle 10x10, mixed-terrain 10x10, maze 12x12, spiral 15x15 |
| 3.2 Generator | `src/maps/MapGenerator.ts` | `getMapById()`, `getAllMaps()`, `getMapsByChapter()` |

---

### Phase 4: Canvas Engine (1 ngày)

| Action | File | Chi tiết |
|--------|------|----------|
| 4.1 CanvasRenderer | `src/engine/CanvasRenderer.ts` | Class: constructor(canvas), drawGrid(grid), drawStep(step), clear(). Layers: bg → walls → start/goal → visited → frontier → path → current → grid lines |
| 4.2 Colors | `src/engine/CanvasRenderer.ts` | Empty #16213e, Wall #2d2d44, Start #22c55e, Goal #ef4444, Visited #3b82f640, Frontier #f59e0b60, Path #22c55e, Current #facc15 |
| 4.3 High DPI | `src/engine/CanvasRenderer.ts` | devicePixelRatio scaling |
| 4.4 Winner glow | `src/engine/CanvasRenderer.ts` | Hàm `drawWinEffect()` — glow pulse quanh border |

---

### Phase 5: Algorithm Implementations (2 ngày)

| Action | File | Chi tiết |
|--------|------|----------|
| 5.1 Common utils | `src/algorithms/common/*` | gridUtils (neighbors), cellUtils (key, reconstructPath), heuristic (Manhattan), priorityQueue (MinHeap) |
| 5.2 BFS | `chapter1/BFS.ts` | Queue FIFO + Set visited |
| 5.3 DFS | `chapter1/DFS.ts` | Stack LIFO + Set visited |
| 5.4 IDS | `chapter1/IDS.ts` | DFS depth-limited loop |
| 5.5 UCS | `chapter2/UCS.ts` | PriorityQueue g(n) |
| 5.6 Greedy | `chapter2/Greedy.ts` | PriorityQueue h(n) = Manhattan |
| 5.7 A* | `chapter2/AStar.ts` | PriorityQueue f(n) = g + h |
| 5.8 Hill Climbing | `chapter3/HillClimbing.ts` | Neighbor max scent |
| 5.9 Local Beam | `chapter3/LocalBeam.ts` | k=3, merge neighbors, top-k |
| 5.10 Simulated Annealing | `chapter3/SimulatedAnnealing.ts` | T=1000×0.95^t, 8-dir neighbors, accept worse P=e^(deltaE/T) |
| 5.11 Registry | `src/algorithms/registry.ts` | Map id → AlgorithmDef + helpers: getAlgorithm, getAlgorithmsByChapter, getAllAlgorithms |

**Kiểm tra:** Import + gọi generator → thấy steps đúng.

---

### Phase 6: AnimationEngine (1 ngày)

| Action | File | Chi tiết |
|--------|------|----------|
| 6.1 AnimationEngine | `src/engine/AnimationEngine.ts` | Class: run(generator), pause(), resume(), stepForward(), stepBackward(), reset(), setSpeed(). Dùng async/await + setTimeout |

**Kiểm tra:** Chạy 1 algorithm → animation mượt.

---

### Phase 7: UI (0.5 ngày)

| Action | File | Chi tiết |
|--------|------|----------|
| 7.1 MapCanvas | `src/components/shared/MapCanvas.tsx` | Canvas 600×600, lấy grid + step từ context, vẽ qua CanvasRenderer |
| 7.2 ControlPanel | `src/components/shared/ControlPanel.tsx` | Map dropdown, Algo dropdown (grouped), Speed slider, 5 nút playback |
| 7.3 InfoPanel | `src/components/shared/InfoPanel.tsx` | Step info, stats, legend |
| 7.4 CodePanel | `src/components/shared/CodePanel.tsx` | Pseudocode lines + highlight |
| 7.5 GameView | `src/components/GameView.tsx` | Layout tập hợp Canvas + panels + controls |

**Kiểm tra:** Chọn map → Chọn algo → Run → thấy animation.

---

### Phase 8: Keyboard + Final Testing (0.5 ngày)

| Action | Chi tiết |
|--------|----------|
| 8.1 useKeyboard | Space = Play/Pause, → = Step Fwd, ← = Step Back, R = Reset |
| 8.2 Final test | Chạy thử tất cả 9 algorithms, các map khác nhau |

---

## 6. Dependencies & Cài Đặt

```json
{
  "dependencies": { "react": "^18.3.0", "react-dom": "^18.3.0" },
  "devDependencies": {
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.0",
    "typescript": "^5.5.0",
    "vite": "^6.0.0"
  }
}
```

Tech stack thực tế: **React + Vite + TypeScript + CSS thuần + Canvas API**.

### Unit Tests

| Test | Mô tả |
|------|-------|
| BFS tìm đường | Empty 8x8 → path tồn tại |
| UCS cost tối ưu | Mixed terrain → path cost thấp nhất |
| A* tối ưu + heuristic | Verify path đúng, heuristic admissible |
| Hill Climbing local maxima | Map U-shape → dừng ở local maxima |
| AnimationEngine steps | Generator → stepsCount khớp expected |
| CanvasRenderer draw | Vẽ grid + step → không lỗi canvas |

### Manual Testing

- [ ] Chọn map → chọn algo → Run → animation mượt
- [ ] Pause/Resume/Step/Reset hoạt động
- [ ] Speed slider thay đổi tốc độ
- [ ] Pseudocode highlight đúng dòng
- [ ] Keyboard shortcuts (Space, ←, →, R)

---

## 8. UI Reference

Giao diện tham khảo thực tế đang dùng: `giaodienmau.html`

File này định nghĩa bố cục, màu sắc, typography, khoảng cách và các pattern UI hiện tại của ứng dụng.

---

## 9. Kế Hoạch Mở Rộng

| Phase | Nội dung | Thời gian |
|-------|----------|-----------|
| **Phase 2** | Adversarial Search (Minimax, Alpha-Beta, Expectimax) — thêm chặng 6 + game tree visualization | ~3 ngày |
| **Phase 3** | Chặng 4 (Uncertain) + Chặng 5 (CSP) — fog, ice, belief state, constraint graph | ~5 ngày |
| **Phase 4** | Web Workers + Large grid support | ~2 ngày |
| **Phase 5** | Map editor + Drag-drop start/goal + Random generator + Responsive mobile | ~3 ngày |

---

## 📋 Timeline

| Phase | Thời gian | Files |
|-------|-----------|-------|
| 1. Scaffold + Layout | 0.5 ngày | ~4 files |
| 2. Types + Context | 0.5 ngày | ~2 files |
| 3. Map Presets | 0.5 ngày | ~2 files |
| 4. Canvas Engine | 1 ngày | ~1 file |
| 5. Algorithms | 2 ngày | ~17 files |
| 6. AnimationEngine | 1 ngày | ~1 file |
| 7. UI | 0.5 ngày | ~4 files |
| 8. Keyboard + Test | 0.5 ngày | ~1 file |
| **Tổng** | **~6.5 ngày** | **~32 files** |
