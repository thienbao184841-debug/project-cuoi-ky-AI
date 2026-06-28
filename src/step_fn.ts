import type { AlgoType, Cell, Grid } from './game';

export interface StepResult {
  current?: Cell | null;
  done: boolean;
  found: boolean;
  steps: number;
  visited: number;
  maxMemory?: number;
  path: number;
  beliefState?: Cell[];
  fogState?: Set<string>;
  agents?: { row: number; col: number; type: 'monster' | 'x' | 'o' | 'highlight' | 'beam-agent' }[];
  message?: string;
  highlightLine?: number;
  temp?: number;
  action?: string;
}

const cellKey = (c: Cell) => `${c.row},${c.col}`;

const getPathCoords = (parent: Map<string, Cell>, goal: Cell): Cell[] => {
  const path: Cell[] = [];
  let curr: Cell | undefined = goal;
  const visited = new Set<string>();
  while (curr) {
    const key = cellKey(curr);
    if (visited.has(key)) break;
    visited.add(key);
    path.push(curr);
    curr = parent.get(key);
  }
  path.reverse();
  // Ensure start is included if it was part of the chain
  return path;
};

const formatPath = (coords: Cell[]): string => {
  return coords.map(c => `[${c.row},${c.col}]`).join(" ➔ ");
};

// Procedural scent helper for Chapter 3
const getScent = (c: Cell, goal: Cell, fakes: Cell[]): number => {
  if (c.row === goal.row && c.col === goal.col) {
    return 100;
  }
  const atFakeIdx = fakes.findIndex(f => c.row === f.row && c.col === f.col);
  if (atFakeIdx !== -1) {
    const otherTargets = [goal, ...fakes.filter((_, idx) => idx !== atFakeIdx)];
    const dists = otherTargets.map(t => Math.abs(c.row - t.row) + Math.abs(c.col - t.col));
    const minOther = Math.min(...dists);
    return Math.max(0, 100 - minOther);
  }
  const targets = [goal, ...fakes];
  const dists = targets.map(t => Math.abs(c.row - t.row) + Math.abs(c.col - t.col));
  const minTargetDist = Math.min(...dists);
  return Math.max(0, 100 - minTargetDist);
};

// Chapter 5 Monsters Vision definition
interface Monster {
  row: number;
  col: number;
  dr: number;
  dc: number;
}

const getMonstersAtTime = (t: number, grid: Grid): Monster[] => {
  // 4 linear patrol monsters
  const h = grid.length;
  const w = grid[0].length;
  
  // Patrol limits: row/col 2 to 18
  const patrol = (start: number, end: number, time: number) => {
    const range = end - start;
    const cycle = range * 2;
    const posInCycle = time % cycle;
    if (posInCycle < range) return start + posInCycle;
    return end - (posInCycle - range);
  };

  const getDir = (start: number, end: number, time: number) => {
    const range = end - start;
    const posInCycle = time % (range * 2);
    return posInCycle < range ? 1 : -1;
  };

  const m1Row = 5;
  const m1Col = patrol(2, w - 3, t);
  const m1dc = getDir(2, w - 3, t);

  const m2Row = 15;
  const m2Col = patrol(2, w - 3, t);
  const m2dc = getDir(2, w - 3, t) * -1; // opposite direction

  const m3Col = 5;
  const m3Row = patrol(2, h - 3, t);
  const m3dr = getDir(2, h - 3, t);

  const m4Col = 15;
  const m4Row = patrol(2, h - 3, t);
  const m4dr = getDir(2, h - 3, t) * -1;

  return [
    { row: m1Row, col: m1Col, dr: 0, dc: m1dc },
    { row: m2Row, col: m2Col, dr: 0, dc: m2dc },
    { row: m3Row, col: m3Col, dr: m3dr, dc: 0 },
    { row: m4Row, col: m4Col, dr: m4dr, dc: 0 }
  ];
};

const isUnderMonsterVision = (cell: Cell, t: number, grid: Grid): boolean => {
  const monsters = getMonstersAtTime(t, grid);
  const h = grid.length;
  const w = grid[0].length;

  for (const m of monsters) {
    if (m.row === cell.row && m.col === cell.col) return true;
    
    // Check line of sight along movement direction
    let r = m.row + m.dr;
    let c = m.col + m.dc;
    while (r >= 0 && r < h && c >= 0 && c < w) {
      if (grid[r][c] === 1) break; // block by wall
      if (r === cell.row && c === cell.col) return true;
      r += m.dr;
      c += m.dc;
    }
  }

  // Check static monsters (value 7) on the grid and their 8 neighbors
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      if (grid[r][c] === 7) {
        if (Math.abs(r - cell.row) <= 1 && Math.abs(c - cell.col) <= 1) {
          return true;
        }
      }
    }
  }

  return false;
};

export function createStepFn(algo: AlgoType, grid: Grid, start: Cell, goal: Cell, initialBelief?: Cell[]): () => StepResult {
  let steps = 0;
  const h = grid.length;
  const w = grid[0].length;
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const originalGrid = grid.map(row => [...row]);

  const neighbors = (c: Cell) => {
    const res: Cell[] = [];
    for (const [dr, dc] of dirs) {
      const r = c.row + dr;
      const col = c.col + dc;
      if (r >= 0 && r < h && col >= 0 && col < w && grid[r][col] !== 1) {
        res.push({ row: r, col });
      }
    }
    return res;
  };

  const drawPath = (parent: Map<string, Cell>) => {
    let curr: Cell | undefined = goal;
    let pathLen = 0;
    const visited = new Set<string>();
    while (curr) {
      const key = cellKey(curr);
      if (visited.has(key)) break;
      visited.add(key);
      if (grid[curr.row][curr.col] !== 1) grid[curr.row][curr.col] = 4; // path value
      curr = parent.get(key);
      pathLen++;
    }
    grid[start.row][start.col] = 4;
    grid[goal.row][goal.col] = 4;
    return pathLen;
  };

  // ── CHAPTER 1: UNINFORMED SEARCH ──

  if (algo === 'BFS') {
    const queue = [start];
    const visited = new Set([cellKey(start)]);
    const parent = new Map<string, Cell>();
    let maxMemory = queue.length;

    return () => {
      steps++;
      maxMemory = Math.max(maxMemory, queue.length);
      if (queue.length === 0) return { done: true, found: false, steps, visited: visited.size, maxMemory, path: 0 };
      const curr = queue.shift()!;
      if (grid[curr.row][curr.col] !== 1) grid[curr.row][curr.col] = 2; // visited color

      if (curr.row === goal.row && curr.col === goal.col) {
        const pathLen = drawPath(parent);
        return { current: curr, done: true, found: true, steps, visited: visited.size, maxMemory, path: pathLen };
      }

      for (const nb of neighbors(curr)) {
        const key = cellKey(nb);
        if (!visited.has(key)) {
          visited.add(key);
          parent.set(key, curr);
          queue.push(nb);
          if (grid[nb.row][nb.col] !== 1 && grid[nb.row][nb.col] !== 2) {
            grid[nb.row][nb.col] = 3; // frontier color
          }
        }
      }
      return { current: curr, done: false, steps, visited: visited.size, maxMemory, path: 0, found: false };
    };
  }

  if (algo === 'DFS') {
    const stack = [start];
    const visited = new Set<string>();
    const parent = new Map<string, Cell>();
    let maxMemory = stack.length;

    return () => {
      steps++;
      maxMemory = Math.max(maxMemory, stack.length);

      let curr: Cell | null = null;
      while (stack.length > 0) {
        const popped = stack.pop()!;
        const k = cellKey(popped);
        if (!visited.has(k)) {
          curr = popped;
          visited.add(k);
          break;
        }
      }

      if (!curr) return { done: true, found: false, steps, visited: visited.size, maxMemory, path: 0 };

      if (grid[curr.row][curr.col] !== 1) grid[curr.row][curr.col] = 2;

      if (curr.row === goal.row && curr.col === goal.col) {
        const pathLen = drawPath(parent);
        return { current: curr, done: true, found: true, steps, visited: visited.size, maxMemory, path: pathLen };
      }

      const nbs = neighbors(curr);
      // DFS standard search order
      for (let i = nbs.length - 1; i >= 0; i--) {
        const nb = nbs[i];
        if (!visited.has(cellKey(nb))) {
          parent.set(cellKey(nb), curr);
          stack.push(nb);
          if (grid[nb.row][nb.col] !== 1 && grid[nb.row][nb.col] !== 2) {
            grid[nb.row][nb.col] = 3;
          }
        }
      }
      return { current: curr, done: false, steps, visited: visited.size, maxMemory, path: 0, found: false };
    };
  }

  if (algo === 'IDS') {
    let depthLimit = 0;
    let stack = [{ cell: start, depth: 0 }];
    let depthReached = new Map<string, number>();
    depthReached.set(cellKey(start), 0);
    let parent = new Map<string, Cell>();
    let cut = false;
    let maxMemory = stack.length;

    return () => {
      steps++;
      maxMemory = Math.max(maxMemory, stack.length);

      while (true) {
        if (stack.length === 0) {
          if (!cut) return { done: true, found: false, steps, visited: depthReached.size, maxMemory, path: 0 };
          depthLimit++;
          stack = [{ cell: start, depth: 0 }];
          depthReached = new Map();
          depthReached.set(cellKey(start), 0);
          parent = new Map();
          cut = false;

          for (let r = 0; r < h; r++) {
            for (let c = 0; c < w; c++) {
              if (grid[r][c] >= 2) grid[r][c] = 0; // reset visits
            }
          }
          continue;
        }

        const popped = stack.pop()!;
        const k = cellKey(popped.cell);
        
        if (popped.depth <= depthReached.get(k)!) {
          const curr = popped.cell;
          const depth = popped.depth;

          if (grid[curr.row][curr.col] !== 1) grid[curr.row][curr.col] = 2;

          if (curr.row === goal.row && curr.col === goal.col) {
            const pathLen = drawPath(parent);
            return { current: curr, done: true, found: true, steps, visited: depthReached.size, maxMemory, path: pathLen };
          }

          if (depth < depthLimit) {
            const nbs = neighbors(curr);
            for (let i = nbs.length - 1; i >= 0; i--) {
              const nb = nbs[i];
              const nbDepth = depth + 1;
              const nbKey = cellKey(nb);
              if (!depthReached.has(nbKey) || nbDepth < depthReached.get(nbKey)!) {
                depthReached.set(nbKey, nbDepth);
                parent.set(nbKey, curr);
                stack.push({ cell: nb, depth: nbDepth });
                if (grid[nb.row][nb.col] !== 1 && grid[nb.row][nb.col] !== 2) {
                  grid[nb.row][nb.col] = 3;
                }
              }
            }
          } else {
            cut = true;
          }

          return { current: curr, done: false, steps, visited: depthReached.size, maxMemory, path: 0, found: false };
        }
      }
    };
  }

  // ── CHAPTER 2: INFORMED SEARCH (Swamp Support) ──

  if (['UCS', 'Greedy', 'AStar'].includes(algo)) {
    const isAStar = algo === 'AStar';
    const isUCS = algo === 'UCS';
    const heuristic = (a: Cell, b: Cell) => Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
    
    const pq: { cell: Cell; g: number; f: number }[] = [{ cell: start, g: 0, f: isUCS ? 0 : heuristic(start, goal) }];
    const visited = new Map<string, number>();
    const parent = new Map<string, Cell>();
    visited.set(cellKey(start), 0);
    let maxMemory = pq.length;

    return () => {
      steps++;
      maxMemory = Math.max(maxMemory, pq.length);

      while (true) {
        if (pq.length === 0) return { done: true, found: false, steps, visited: visited.size, maxMemory, path: 0 };

        pq.sort((a, b) => a.f - b.f);
        const { cell: curr, g } = pq.shift()!;
        const k = cellKey(curr);

        if (g <= visited.get(k)!) {
          if (grid[curr.row][curr.col] !== 1) grid[curr.row][curr.col] = 2;

          if (curr.row === goal.row && curr.col === goal.col) {
            const pathLen = drawPath(parent);
            return { current: curr, done: true, found: true, steps, visited: visited.size, maxMemory, path: pathLen };
          }

          for (const nb of neighbors(curr)) {
            const nbKey = cellKey(nb);
            const cost = originalGrid[nb.row][nb.col] === 6 ? 3 : 1;
            const newG = g + cost;
            if (!visited.has(nbKey) || newG < visited.get(nbKey)!) {
              visited.set(nbKey, newG);
              parent.set(nbKey, curr);
              const hVal = heuristic(nb, goal);
              pq.push({ cell: nb, g: newG, f: isUCS ? newG : (isAStar ? newG + hVal : hVal) });
              if (grid[nb.row][nb.col] !== 1 && grid[nb.row][nb.col] !== 2) {
                grid[nb.row][nb.col] = 3;
              }
            }
          }

          return { current: curr, done: false, steps, visited: visited.size, maxMemory, path: 0, found: false };
        }
      }
    };
  }

  // ── CHAPTER 3: LOCAL SEARCH (Scent & Baits) ──

  const fakeGoals: Cell[] = [];
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      if (originalGrid[r]?.[c] === 8) {
        fakeGoals.push({ row: r, col: c });
      }
    }
  }

  if (algo === 'HillClimbing') {
    let curr = start;
    let currScent = getScent(curr, goal, fakeGoals);
    const parent = new Map<string, Cell>();
    let stuck = false;

    return () => {
      steps++;
      if (stuck) {
        return { current: curr, done: true, found: false, steps, visited: 0, path: 0, message: "Đã bị kẹt!" };
      }
      if (curr.row === goal.row && curr.col === goal.col) {
        const pathLength = drawPath(parent);
        const coords = getPathCoords(parent, goal);
        return { current: curr, done: true, found: true, steps, visited: 1, path: pathLength, message: `Đã chạm goal!\nĐường đi:\n${formatPath(coords)}` };
      }
      if (grid[curr.row][curr.col] !== 1) grid[curr.row][curr.col] = 2;

      const nbs = neighbors(curr);
      let bestNb = null;
      let bestScent = -Infinity;
      for (const nb of nbs) {
        const sVal = getScent(nb, goal, fakeGoals);
        if (sVal > bestScent) {
          bestScent = sVal;
          bestNb = nb;
        }
        if (grid[nb.row][nb.col] !== 1 && grid[nb.row][nb.col] !== 2) {
          grid[nb.row][nb.col] = 3;
        }
      }

      if (bestNb && bestScent > currScent) {
        parent.set(cellKey(bestNb), curr);
        curr = bestNb;
        currScent = bestScent;
      } else {
        stuck = true;
      }

      const isGoal = curr.row === goal.row && curr.col === goal.col;
      let msg = "";
      if (stuck) {
        msg = "Đã bị kẹt!";
      } else if (isGoal) {
        drawPath(parent);
        const coords = getPathCoords(parent, goal);
        msg = `Đã chạm goal!\nĐường đi:\n${formatPath(coords)}`;
      }

      return {
        current: curr,
        done: stuck || isGoal,
        found: isGoal,
        steps,
        visited: steps,
        path: 0,
        agents: fakeGoals.map(f => ({ row: f.row, col: f.col, type: 'x' })),
        message: msg || undefined
      };
    };
  }

  if (algo === 'LocalBeam') {
    let activeK = 4;
    let currentStates = [start];
    const parent = new Map<string, Cell>();
    let found = false;
    let done = false;
    let pathLen = 0;
    let message = "";
    const visitedBeamStates = new Set<string>();
    const cellPaths = new Map<string, Cell[]>();
    cellPaths.set(cellKey(start), [start]);

    const beamStateKey = (states: Cell[]) => {
      return [...states]
        .map(s => `${s.row},${s.col}`)
        .sort()
        .join(';');
    };

    const selectTopKRandomized = (candidates: { cell: Cell; parentCell: Cell; scent: number; path?: Cell[] }[], k: number) => {
      const grouped = new Map<number, typeof candidates>();
      for (const item of candidates) {
        if (!grouped.has(item.scent)) {
          grouped.set(item.scent, []);
        }
        grouped.get(item.scent)!.push(item);
      }
      const sortedKeys = Array.from(grouped.keys()).sort((a, b) => b - a);
      const shuffledAll: typeof candidates = [];
      for (const key of sortedKeys) {
        const group = grouped.get(key)!;
        // Simple Fisher-Yates shuffle
        for (let i = group.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [group[i], group[j]] = [group[j], group[i]];
        }
        shuffledAll.push(...group);
      }
      const selected = shuffledAll.slice(0, k);
      const nextKeys = new Set(selected.map(s => cellKey(s.cell)));
      const unselected = shuffledAll.filter(s => !nextKeys.has(cellKey(s.cell)));
      return { selected, unselected };
    };

    const getInitialNeighbors = (c: Cell): Cell[] => {
      const nbs: Cell[] = [];
      for (const [dr, dc] of dirs) {
        const r = c.row + dr;
        const col = c.col + dc;
        if (r >= 0 && r < h && col >= 0 && col < w && grid[r][col] !== 1) {
          nbs.push({ row: r, col });
        }
      }
      if (c.row === 1 && c.col === 1) {
        if (grid[2][2] !== 1) nbs.push({ row: 2, col: 2 });
      } else if (c.row === 1 && c.col === w - 2) {
        if (grid[2][w - 3] !== 1) nbs.push({ row: 2, col: w - 3 });
      } else if (c.row === h - 2 && c.col === 1) {
        if (grid[h - 3][2] !== 1) nbs.push({ row: h - 3, col: 2 });
      } else if (c.row === h - 2 && c.col === w - 2) {
        if (grid[h - 3][w - 3] !== 1) nbs.push({ row: h - 3, col: w - 3 });
      }
      return nbs;
    };

    return () => {
      steps++;
      if (done) {
        return {
          done: true,
          found,
          steps,
          visited: currentStates.length,
          path: pathLen,
          message,
          agents: [
            ...fakeGoals.map(f => ({ row: f.row, col: f.col, type: 'x' as const })),
            ...currentStates.map(s => ({ row: s.row, col: s.col, type: 'beam-agent' as const }))
          ]
        };
      }

      if (steps === 1) {
        // Step 1: Immediately spawn the K initial neighbors around start, keeping character at start
        const initialNbs = getInitialNeighbors(start);
        const sortedNbs = initialNbs.map(nb => ({
          cell: nb,
          parentCell: start,
          scent: getScent(nb, goal, fakeGoals)
        }));
        
        const { selected, unselected } = selectTopKRandomized(sortedNbs, 4);
        activeK = selected.length;
        currentStates = [];
        for (const nb of selected) {
          parent.set(cellKey(nb.cell), start);
          cellPaths.set(cellKey(nb.cell), [start, nb.cell]);
          currentStates.push(nb.cell);
        }
        visitedBeamStates.add(beamStateKey(currentStates));

        if (grid[start.row][start.col] !== 1) grid[start.row][start.col] = 2; // visited start

        for (const s of currentStates) {
          if (grid[s.row][s.col] !== 1 && grid[s.row][s.col] !== 2) {
            grid[s.row][s.col] = 3; // frontier
          }
        }

        let reachedGoal = false;
        let winningState: Cell | null = null;
        for (const s of currentStates) {
          if (s.row === goal.row && s.col === goal.col) {
            reachedGoal = true;
            winningState = s;
          }
        }

        if (reachedGoal && winningState) {
          done = true;
          found = true;
          parent.clear();
          const winPath = cellPaths.get(cellKey(winningState)) || [];
          for (let i = 1; i < winPath.length; i++) {
            parent.set(cellKey(winPath[i]), winPath[i - 1]);
          }
          pathLen = drawPath(parent);
          const coords = getPathCoords(parent, goal);
          message = `Đã chạm goal!\nĐường đi:\n${formatPath(coords)}`;
        }

        return {
          current: start,
          done: reachedGoal,
          found: reachedGoal,
          steps,
          visited: currentStates.length,
          path: reachedGoal ? pathLen : 0,
          message: reachedGoal ? message : undefined,
          agents: [
            ...fakeGoals.map(f => ({ row: f.row, col: f.col, type: 'x' as const })),
            ...currentStates.map(s => ({ row: s.row, col: s.col, type: 'beam-agent' as const })),
            ...unselected.map(s => ({ row: s.cell.row, col: s.cell.col, type: 'highlight' as const }))
          ]
        };
      }

      // Step 2 and subsequent steps: move character to currentStates[0], others as beam-agents
      for (const state of currentStates) {
        if (grid[state.row][state.col] !== 1) grid[state.row][state.col] = 2;
        if (state.row === goal.row && state.col === goal.col) {
          found = true;
          done = true;
        }
      }

      if (done) {
        let winningState: Cell | null = null;
        for (const s of currentStates) {
          if (s.row === goal.row && s.col === goal.col) {
            winningState = s;
            break;
          }
        }
        if (winningState) {
          parent.clear();
          const winPath = cellPaths.get(cellKey(winningState)) || [];
          for (let i = 1; i < winPath.length; i++) {
            parent.set(cellKey(winPath[i]), winPath[i - 1]);
          }
        }
        pathLen = drawPath(parent);
        const coords = getPathCoords(parent, goal);
        message = `Đã chạm goal!\nĐường đi:\n${formatPath(coords)}`;
        return {
          done: true,
          found: true,
          steps,
          visited: currentStates.length,
          path: pathLen,
          message,
          agents: [
            ...fakeGoals.map(f => ({ row: f.row, col: f.col, type: 'x' as const })),
            ...currentStates.map(s => ({ row: s.row, col: s.col, type: 'beam-agent' as const }))
          ]
        };
      }

      const nextNbsMap = new Map<string, { cell: Cell; parentCell: Cell; scent: number; path: Cell[] }>();
      for (const state of currentStates) {
        const statePath = cellPaths.get(cellKey(state)) || [state];
        const stateNbs = neighbors(state);
        for (const nb of stateNbs) {
          const key = cellKey(nb);
          if (statePath.some(c => c.row === nb.row && c.col === nb.col)) {
            continue;
          }
          const scent = getScent(nb, goal, fakeGoals);
          nextNbsMap.set(key, { cell: nb, parentCell: state, scent, path: [...statePath, nb] });
        }
      }

      const allNbs = Array.from(nextNbsMap.values());
      if (allNbs.length === 0) {
        done = true;
        message = "Đã bị kẹt!";
        return {
          done: true,
          found: false,
          steps,
          visited: currentStates.length,
          path: 0,
          message,
          agents: fakeGoals.map(f => ({ row: f.row, col: f.col, type: 'x' }))
        };
      }

      const { selected, unselected } = selectTopKRandomized(allNbs, activeK);

      currentStates = [];
      const newCellPaths = new Map<string, Cell[]>();
      for (const nb of selected) {
        parent.set(cellKey(nb.cell), nb.parentCell);
        if (nb.path) {
          newCellPaths.set(cellKey(nb.cell), nb.path);
        }
        currentStates.push(nb.cell);
      }
      cellPaths.clear();
      for (const [k, p] of newCellPaths.entries()) {
        cellPaths.set(k, p);
      }

      const stateKey = beamStateKey(currentStates);
      if (visitedBeamStates.has(stateKey)) {
        done = true;
        message = "Đã bị kẹt!";
        return {
          done: true,
          found: false,
          steps,
          visited: currentStates.length,
          path: 0,
          message,
          agents: [
            ...fakeGoals.map(f => ({ row: f.row, col: f.col, type: 'x' as const })),
            ...currentStates.map(s => ({ row: s.row, col: s.col, type: 'beam-agent' as const }))
          ]
        };
      }
      visitedBeamStates.add(stateKey);

      for (const state of currentStates) {
        if (grid[state.row][state.col] !== 1 && grid[state.row][state.col] !== 2) {
          grid[state.row][state.col] = 3;
        }
      }

      let reachedGoal = false;
      for (const state of currentStates) {
        if (state.row === goal.row && state.col === goal.col) {
          reachedGoal = true;
        }
      }

      if (reachedGoal) {
        done = true;
        found = true;
        let winningState: Cell | null = null;
        for (const s of currentStates) {
          if (s.row === goal.row && s.col === goal.col) {
            winningState = s;
            break;
          }
        }
        if (winningState) {
          parent.clear();
          const winPath = cellPaths.get(cellKey(winningState)) || [];
          for (let i = 1; i < winPath.length; i++) {
            parent.set(cellKey(winPath[i]), winPath[i - 1]);
          }
        }
        pathLen = drawPath(parent);
        const coords = getPathCoords(parent, goal);
        message = `Đã chạm goal!\nĐường đi:\n${formatPath(coords)}`;
      }

      return {
        current: currentStates[0],
        done: reachedGoal,
        found: reachedGoal,
        steps,
        visited: currentStates.length,
        path: reachedGoal ? pathLen : 0,
        message: reachedGoal ? message : undefined,
        agents: [
          ...fakeGoals.map(f => ({ row: f.row, col: f.col, type: 'x' as const })),
          ...currentStates.map(s => ({ row: s.row, col: s.col, type: 'beam-agent' as const })),
          ...unselected.map(s => ({ row: s.cell.row, col: s.cell.col, type: 'highlight' as const }))
        ]
      };
    };
  }

  if (algo === 'SimulatedAnnealing') {
    let curr = start;
    let temp = 100.0;
    const coolingRate = 0.95;
    const parent = new Map<string, Cell>();
    let done = false;
    let found = false;
    const pathTrace: Cell[] = [start];

    return () => {
      steps++;
      if (done) return { done: true, found, steps, visited: steps, path: 0, temp };

      if (grid[curr.row][curr.col] !== 1) grid[curr.row][curr.col] = 2;

      if (curr.row === goal.row && curr.col === goal.col) {
        found = true;
        done = true;
        parent.clear();
        for (let i = 1; i < pathTrace.length; i++) {
          parent.set(cellKey(pathTrace[i]), pathTrace[i - 1]);
        }
        const pLen = drawPath(parent);
        const coords = getPathCoords(parent, goal);
        const message = `Đã chạm goal!\nĐường đi:\n${formatPath(coords)}`;
        return { current: curr, done: true, found: true, steps, visited: steps, path: pLen, temp, message };
      }

      const nbs = neighbors(curr);
      if (nbs.length === 0 || temp < 0.005) {
        done = true;
        return { current: curr, done: true, found: false, steps, visited: steps, path: 0, temp };
      }

      const randNb = nbs[Math.floor(Math.random() * nbs.length)];
      const currentScent = getScent(curr, goal, fakeGoals);
      const nextScent = getScent(randNb, goal, fakeGoals);
      const dE = nextScent - currentScent;

      if (dE > 0 || Math.random() < Math.exp(dE / temp)) {
        const idx = pathTrace.findIndex(c => c.row === randNb.row && c.col === randNb.col);
        if (idx !== -1) {
          pathTrace.splice(idx + 1);
        } else {
          pathTrace.push(randNb);
        }
        parent.set(cellKey(randNb), curr);
        curr = randNb;
      }

      temp *= coolingRate;

      return {
        current: curr,
        done: false,
        found: false,
        steps,
        visited: steps,
        path: 0,
        temp,
        agents: fakeGoals.map(f => ({ row: f.row, col: f.col, type: 'x' }))
      };
    };
  }

  // ── CHAPTER 4: UNCERTAINTY ──

  if (algo === 'SensorlessSearch') {
    let beliefState: Cell[] = initialBelief || [];
    if (beliefState.length === 0) {
      const walkable: Cell[] = [];
      for (let r = 0; r < h; r++) {
        for (let c = 0; c < w; c++) {
          if (originalGrid[r][c] !== 1 && originalGrid[r][c] !== 7 && !(r === goal.row && c === goal.col)) {
            walkable.push({ row: r, col: c });
          }
        }
      }
      const shuffled = [...walkable].sort(() => 0.5 - Math.random());
      beliefState = shuffled.slice(0, Math.min(3, shuffled.length));
    }

    const getBeliefKey = (belief: Cell[]) => {
      const keys = belief.map(cellKey);
      keys.sort();
      return keys.join('|');
    };

    const applyAction = (belief: Cell[], action: [number, number]): Cell[] => {
      const nextBelief: Cell[] = [];
      for (const b of belief) {
        const nr = b.row + action[0];
        const nc = b.col + action[1];
        if (nr >= 0 && nr < h && nc >= 0 && nc < w && originalGrid[nr][nc] !== 1 && originalGrid[nr][nc] !== 7) {
          nextBelief.push({ row: nr, col: nc });
        } else {
          nextBelief.push({ ...b });
        }
      }
      return nextBelief;
    };

    const heuristic = (belief: Cell[]) => {
      let sumH = 0;
      for (const b of belief) {
        sumH += Math.abs(b.row - goal.row) + Math.abs(b.col - goal.col);
      }
      return sumH;
    };

    const pq: { belief: Cell[]; g: number; f: number; path: [number, number][]; lastActionStr?: string }[] = [];
    pq.push({ belief: beliefState, g: 0, f: heuristic(beliefState), path: [] });
    
    const reached = new Map<string, number>();
    reached.set(getBeliefKey(beliefState), 0);

    const insertSorted = (arr: any[], item: any) => {
      let low = 0, high = arr.length;
      while (low < high) {
        let mid = (low + high) >>> 1;
        if (arr[mid].f < item.f) low = mid + 1;
        else high = mid;
      }
      arr.splice(low, 0, item);
    };

    let done = false;
    let found = false;

    return () => {
      steps++;
      if (done) {
        return { done: true, found, steps, visited: reached.size, path: 0, beliefState };
      }

      if (pq.length === 0) {
        done = true;
        return { done: true, found: false, steps, visited: reached.size, path: 0, beliefState };
      }

      const curr = pq.shift()!;
      beliefState = curr.belief;

      for (const b of beliefState) {
        if (grid[b.row][b.col] !== 1 && grid[b.row][b.col] !== 7) {
          grid[b.row][b.col] = 2; // visited color
        }
      }

      const isGoal = curr.belief.every(b => b.row === goal.row && b.col === goal.col);
      if (isGoal) {
        found = true;
        done = true;
        return { done: true, found: true, steps, visited: reached.size, path: curr.path.length, beliefState, action: curr.lastActionStr };
      }

      for (const action of dirs) {
        const nextBelief = applyAction(curr.belief, action as [number, number]);
        
        let equal = true;
        for (let idx = 0; idx < nextBelief.length; idx++) {
          if (nextBelief[idx].row !== curr.belief[idx].row || nextBelief[idx].col !== curr.belief[idx].col) {
            equal = false;
            break;
          }
        }
        if (equal) continue;

        const key = getBeliefKey(nextBelief);
        const newG = curr.g + 1;
        if (!reached.has(key) || newG < reached.get(key)!) {
          reached.set(key, newG);
          const newF = newG + heuristic(nextBelief);

          let actionStr = "";
          if (action[0] === -1) actionStr = "LÊN";
          else if (action[0] === 1) actionStr = "DƯỚI";
          else if (action[1] === -1) actionStr = "TRÁI";
          else if (action[1] === 1) actionStr = "PHẢI";

          insertSorted(pq, { 
            belief: nextBelief, 
            g: newG, 
            f: newF, 
            path: [...curr.path, action as [number, number]],
            lastActionStr: actionStr 
          });

          for (const b of nextBelief) {
            if (grid[b.row][b.col] !== 1 && grid[b.row][b.col] !== 7 && grid[b.row][b.col] !== 2) {
              grid[b.row][b.col] = 3; // frontier color
            }
          }
        }
      }

      return {
        done: false,
        found: false,
        steps,
        visited: reached.size,
        path: 0,
        beliefState,
        action: curr.lastActionStr
      };
    };
  }

  if (algo === 'OnlineSearch') {
    const fogState = new Set<string>();
    let curr = { ...start };
    let done = false;
    let found = false;
    const trail: Cell[] = [{ ...start }];
    let plannedPath: Cell[] = [];

    const revealFog = (pos: Cell) => {
      const radius = 2;
      for (let dr = -radius; dr <= radius; dr++) {
        for (let dc = -radius; dc <= radius; dc++) {
          const r = pos.row + dr;
          const c = pos.col + dc;
          if (r >= 0 && r < h && c >= 0 && c < w) {
            fogState.add(`${r},${c}`);
          }
        }
      }
    };

    revealFog(curr);

    const aStarAssumedEmpty = (startNode: Cell): Cell[] | null => {
      const pq: { cell: Cell; g: number; f: number; path: Cell[] }[] = [];
      const heuristic = (c: Cell) => Math.abs(c.row - goal.row) + Math.abs(c.col - goal.col);
      pq.push({ cell: startNode, g: 0, f: heuristic(startNode), path: [startNode] });
      const visited = new Set<string>();
      visited.add(cellKey(startNode));

      while (pq.length > 0) {
        pq.sort((a, b) => a.f - b.f);
        const { cell: c, g, path } = pq.shift()!;
        if (c.row === goal.row && c.col === goal.col) return path;

        for (const [dr, dc] of dirs) {
          const nr = c.row + dr;
          const nc = c.col + dc;
          if (nr >= 0 && nr < h && nc >= 0 && nc < w) {
            const key = `${nr},${nc}`;
            if (fogState.has(key) && (originalGrid[nr][nc] === 1 || originalGrid[nr][nc] === 7)) continue;
            
            if (!visited.has(key)) {
              visited.add(key);
              pq.push({ cell: { row: nr, col: nc }, g: g + 1, f: g + 1 + heuristic({ row: nr, col: nc }), path: [...path, { row: nr, col: nc }] });
            }
          }
        }
      }
      return null;
    };

    const aStarNearestUnexplored = (startNode: Cell): Cell[] | null => {
      const pq: { cell: Cell; dist: number; path: Cell[] }[] = [];
      pq.push({ cell: startNode, dist: 0, path: [startNode] });
      const visited = new Set<string>();
      visited.add(cellKey(startNode));

      while (pq.length > 0) {
        const { cell: c, dist, path } = pq.shift()!;
        if (!fogState.has(cellKey(c))) return path;

        for (const [dr, dc] of dirs) {
          const nr = c.row + dr;
          const nc = c.col + dc;
          if (nr >= 0 && nr < h && nc >= 0 && nc < w) {
            const key = `${nr},${nc}`;
            if (fogState.has(key) && (originalGrid[nr][nc] === 1 || originalGrid[nr][nc] === 7)) continue;
            
            if (!visited.has(key)) {
              visited.add(key);
              pq.push({ cell: { row: nr, col: nc }, dist: dist + 1, path: [...path, { row: nr, col: nc }] });
            }
          }
        }
      }
      return null;
    };

    return () => {
      steps++;
      if (done) return { current: curr, done: true, found, steps, visited: fogState.size, path: trail.length, fogState };

      if (curr.row === goal.row && curr.col === goal.col) {
        found = true;
        done = true;
        for (const tCell of trail) {
          if (grid[tCell.row][tCell.col] !== 1 && grid[tCell.row][tCell.col] !== 7) grid[tCell.row][tCell.col] = 4;
        }
        return { current: curr, done: true, found: true, steps, visited: fogState.size, path: trail.length, fogState };
      }

      if (grid[curr.row][curr.col] !== 1 && grid[curr.row][curr.col] !== 7) grid[curr.row][curr.col] = 2;

      let pathValid = plannedPath.length > 1;
      if (pathValid) {
        const nextCell = plannedPath[1];
        if (fogState.has(cellKey(nextCell)) && (originalGrid[nextCell.row][nextCell.col] === 1 || originalGrid[nextCell.row][nextCell.col] === 7)) {
          pathValid = false;
        }
      }

      if (!pathValid) {
        plannedPath = aStarAssumedEmpty(curr) || [];
        if (plannedPath.length === 0) {
          plannedPath = aStarNearestUnexplored(curr) || [];
        }
      }

      if (plannedPath.length > 1) {
        curr = plannedPath[1];
        plannedPath.shift();
        trail.push({ ...curr });
        revealFog(curr);
      } else {
        done = true;
      }

      const isFound = curr.row === goal.row && curr.col === goal.col;
      if (isFound) {
        found = true;
        done = true;
        for (const tCell of trail) {
          if (grid[tCell.row][tCell.col] !== 1 && grid[tCell.row][tCell.col] !== 7) grid[tCell.row][tCell.col] = 4;
        }
      }

      return {
        current: curr,
        done,
        found: isFound,
        steps,
        visited: fogState.size,
        path: done && found ? trail.length : 0,
        fogState
      };
    };
  }

  if (algo === 'AndOrSearch') {
    let visitedCount = 0;
    let done = false;
    let found = false;
    let firstBranchReached = false;
    
    // completedPlans maps cellKey to the path from that cell to the goal
    const completedPlans = new Map<string, Cell[]>(); 
    const inProgress = new Set<string>();
    
    let currentAgentPos = start;
    let currentBelief = [start];
    let currentMessage = "Bắt đầu AndOrSearch";
    
    function* andOrDFS(state: Cell, path: Cell[]): Generator<any, Cell[] | null, unknown> {
      visitedCount++;
      const sKey = cellKey(state);
      
      currentAgentPos = state;
      currentBelief = path;
      yield { 
        current: state, 
        beliefState: path, 
        message: "Duyệt trạng thái: [" + state.row + "," + state.col + "]" 
      };
      
      if (state.row === goal.row && state.col === goal.col) {
        if (!firstBranchReached) {
          firstBranchReached = true;
          // In xanh dương cho nhánh đầu tiên chạm đích
          for (const c of path) {
             if (grid[c.row][c.col] !== 1 && grid[c.row][c.col] !== 7) {
                grid[c.row][c.col] = 4;
             }
          }
          if (grid[state.row][state.col] !== 1 && grid[state.row][state.col] !== 7) {
             grid[state.row][state.col] = 4;
          }
          yield { 
            current: state, 
            beliefState: path, 
            message: "Nhánh đầu tiên chạm đích!", 
            action: "In xanh dương" 
          };
        } else {
          // Các nhánh khác chỉ di chuyển agent tới đích
          yield { 
            current: state, 
            beliefState: path, 
            message: "Một nhánh khác chạm đích!", 
            action: "Không in xanh" 
          };
        }
        completedPlans.set(sKey, [state]);
        return [state];
      }
      
      if (inProgress.has(sKey)) {
        // "coi là circle mà bỏ đi"
        yield { 
          current: state, 
          message: "Phát hiện Circle, bỏ qua", 
          action: "Bỏ đi" 
        };
        return null;
      }
      
      if (completedPlans.has(sKey)) {
        // "nếu nó có plan hoàn thiện thì mình lấy plan của trạng thái này thêm vào plan của nhánh này luôn"
        currentAgentPos = state;
        yield { 
          current: state, 
          message: "Sử dụng Plan hoàn thiện", 
          action: "Tái sử dụng Plan" 
        };
        return [state, ...completedPlans.get(sKey)!];
      }
      
      inProgress.add(sKey);
      
      // "sinh ra 4 trạng thái ở 4 góc"
      const outcomes: Cell[] = [];
      for (const [dr, dc] of dirs) {
        const nr = state.row + dr;
        const nc = state.col + dc;
        if (nr >= 0 && nr < h && nc >= 0 && nc < w && originalGrid[nr][nc] !== 1 && originalGrid[nr][nc] !== 7) {
          outcomes.push({ row: nr, col: nc });
        }
      }
      
      // "có hiển thị trạng thái đó đã từng được sinh"
      for (const out of outcomes) {
         if (grid[out.row][out.col] !== 1 && grid[out.row][out.col] !== 7 && grid[out.row][out.col] !== 4) {
            grid[out.row][out.col] = 3; // marked as generated/visited visual
         }
      }
      if (outcomes.length > 0) {
        yield { 
          current: state, 
          message: "Sinh các trạng thái kế tiếp", 
          action: "Hiển thị trạng thái sinh" 
        };
      }
      
      // "rồi random 1 trạng thái để duyệt DFS"
      for (let i = outcomes.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [outcomes[i], outcomes[j]] = [outcomes[j], outcomes[i]];
      }
      
      let allSucceeded = true;
      let combinedPlan: Cell[] = [state];
      
      for (const out of outcomes) {
         const plan = yield* andOrDFS(out, [...path, state]);
         if (!plan) {
            // Outcome này là circle (hoặc deadend), user yêu cầu circle thì bỏ đi.
            // Nên ta không đánh fail toàn bộ state trừ khi không có outcome nào thành công.
            // Tức là bỏ qua nhánh này.
            continue;
         }
         combinedPlan.push(...plan);
      }
      
      inProgress.delete(sKey);
      
      // Chỉ cần có đường đi tới đích (combinedPlan > 1 vì có chứa state hiện tại)
      if (combinedPlan.length > 1 || (state.row === goal.row && state.col === goal.col)) {
        completedPlans.set(sKey, combinedPlan);
        return combinedPlan;
      }
      
      return null;
    }

    const iterator = andOrDFS(start, []);
    let finalResult: StepResult | null = null;
    
    return () => {
      steps++;
      if (finalResult) {
         finalResult.steps = steps;
         return finalResult;
      }
      
      const res = iterator.next();
      if (res.done) {
        const success = res.value !== null;
        finalResult = {
          current: start, // Final agent pos can just be start or goal
          done: true,
          found: success,
          steps,
          visited: visitedCount,
          path: success ? completedPlans.size : 0,
          beliefState: [],
          agents: []
        };
        return finalResult;
      }
      
      const stateYielded = res.value;
      return {
         current: stateYielded.current,
         done: false,
         found: false,
         steps,
         visited: visitedCount,
         path: 0,
         beliefState: stateYielded.beliefState,
         message: stateYielded.message,
         action: stateYielded.action
      };
    };
  }

  // ── CHAPTER 5: CONSTRAINT SATISFACTION (CSP) ──

  if (algo === 'BacktrackingSearch') {
    let done = false;
    let found = false;
    
    const getShortestPathLength = (): number => {
      const queue: { cell: Cell; dist: number }[] = [{ cell: start, dist: 1 }];
      const visited = new Set<string>([`${start.row},${start.col}`]);
      while (queue.length > 0) {
        const { cell, dist } = queue.shift()!;
        if (cell.row === goal.row && cell.col === goal.col) return dist;
        for (const [dr, dc] of dirs) {
          const nr = cell.row + dr;
          const nc = cell.col + dc;
          if (nr >= 0 && nr < h && nc >= 0 && nc < w && grid[nr][nc] !== 1 && grid[nr][nc] !== 7) {
            const key = `${nr},${nc}`;
            if (!visited.has(key)) {
              visited.add(key);
              queue.push({ cell: { row: nr, col: nc }, dist: dist + 1 });
            }
          }
        }
      }
      return 0;
    };

    const S = getShortestPathLength();
    if (S === 0) {
      return () => ({ done: true, found: false, steps: 0, visited: 0, path: 0 });
    }
    const K = h > 10 ? Math.max(S, 35) : S;

    const isThreatCell = (cell: Cell, t: number, currentGrid: Grid): boolean => {
      if (currentGrid[cell.row][cell.col] === 7) return true;
      if (isUnderMonsterVision(cell, t, currentGrid)) return true;
      for (let r = 0; r < h; r++) {
        for (let c = 0; c < w; c++) {
          if (currentGrid[r][c] === 7) {
            if (Math.abs(r - cell.row) <= 1 && Math.abs(c - cell.col) <= 1) return true;
          }
        }
      }
      return false;
    };

    const assignment: Cell[] = Array(K);
    assignment[0] = start;

    const candidatesStack: Cell[][] = Array(K).fill(null).map(() => []);
    let varIdx = 1;
    let finalPath: Cell[] = [];
    const visitedSet = new Set<string>();

    return () => {
      steps++;
      if (done) return { done: true, found, steps, visited: visitedSet.size, path: finalPath.length };

      const monsters = getMonstersAtTime(steps, grid);
      const monsterAgents = monsters.map(m => ({ row: m.row, col: m.col, type: 'monster' as const }));
      for (let r = 0; r < h; r++) {
        for (let c = 0; c < w; c++) {
          if (grid[r][c] === 7) {
            monsterAgents.push({ row: r, col: c, type: 'monster' as const });
          }
        }
      }

      if (steps >= 10000) {
        done = true;
        found = false;
        return { done: true, found: false, steps, visited: visitedSet.size, path: 0, agents: monsterAgents };
      }

      for (let r = 0; r < h; r++) {
        for (let c = 0; c < w; c++) {
          if (grid[r][c] === 2 || grid[r][c] === 3 || grid[r][c] === 4) {
            grid[r][c] = 0;
          }
        }
      }

      if (varIdx === K) {
        if (assignment[K - 1].row === goal.row && assignment[K - 1].col === goal.col) {
          done = true;
          found = true;
          finalPath = [...assignment];
          for (const p of finalPath) {
            if (grid[p.row][p.col] !== 1 && grid[p.row][p.col] !== 7) grid[p.row][p.col] = 4;
          }
          return { current: assignment[K - 1], done: true, found: true, steps, visited: visitedSet.size, path: finalPath.length, agents: monsterAgents };
        } else {
          varIdx--;
        }
      }

      if (varIdx === 0) {
        done = true;
        found = false;
        return { done: true, found: false, steps, visited: visitedSet.size, path: 0, agents: monsterAgents };
      }

      if (candidatesStack[varIdx].length === 0) {
        const prev = assignment[varIdx - 1];
        const nbs = neighbors(prev).filter(nb => {
          if (grid[nb.row][nb.col] === 1 || grid[nb.row][nb.col] === 7) return false;
          if (isThreatCell(nb, varIdx, grid)) return false;
          for (let i = 0; i < varIdx; i++) {
            if (assignment[i].row === nb.row && assignment[i].col === nb.col) return false;
          }

          if (varIdx + 1 < K) {
            let hasValidNext = false;
            const nextNbs = neighbors(nb);
            for (const nnb of nextNbs) {
              if (grid[nnb.row][nnb.col] !== 1 && grid[nnb.row][nnb.col] !== 7 && !isThreatCell(nnb, varIdx + 1, grid)) {
                let duplicate = false;
                for (let i = 0; i < varIdx; i++) {
                  if (assignment[i].row === nnb.row && assignment[i].col === nnb.col) {
                    duplicate = true; break;
                  }
                }
                if (!duplicate && !(nb.row === nnb.row && nb.col === nnb.col)) {
                  hasValidNext = true;
                  break;
                }
              }
            }
            if (!hasValidNext) return false; // Forward Checking pruned this node
          }
          return true;
        });

        nbs.sort((a, b) => {
          const distA = Math.abs(a.row - goal.row) + Math.abs(a.col - goal.col);
          const distB = Math.abs(b.row - goal.row) + Math.abs(b.col - goal.col);
          return distB - distA; 
        });

        candidatesStack[varIdx] = nbs;
      }

      if (candidatesStack[varIdx].length > 0) {
        const nextCell = candidatesStack[varIdx].pop()!;
        assignment[varIdx] = nextCell;
        visitedSet.add(`${nextCell.row},${nextCell.col}`);
        varIdx++;
      } else {
        candidatesStack[varIdx] = [];
        varIdx--;
      }

      for (let i = 1; i < varIdx; i++) {
        const p = assignment[i];
        if (grid[p.row][p.col] !== 1 && grid[p.row][p.col] !== 7) {
          grid[p.row][p.col] = 2;
        }
      }

      return {
        current: assignment[varIdx - 1] || start,
        done: false,
        found: false,
        steps,
        visited: visitedSet.size,
        path: varIdx,
        agents: monsterAgents
      };
    };
  }

  if (algo === 'AC3') {
    let done = false;
    let found = false;
    
    const getShortestPathLength = (): number => {
      const queue: { cell: Cell; dist: number }[] = [{ cell: start, dist: 1 }];
      const visited = new Set<string>([`${start.row},${start.col}`]);
      while (queue.length > 0) {
        const { cell, dist } = queue.shift()!;
        if (cell.row === goal.row && cell.col === goal.col) return dist;
        
        for (const [dr, dc] of dirs) {
          const nr = cell.row + dr;
          const nc = cell.col + dc;
          if (nr >= 0 && nr < h && nc >= 0 && nc < w && grid[nr][nc] !== 1 && grid[nr][nc] !== 7) {
            const key = `${nr},${nc}`;
            if (!visited.has(key)) {
              visited.add(key);
              queue.push({ cell: { row: nr, col: nc }, dist: dist + 1 });
            }
          }
        }
      }
      return 0;
    };
    
    const S = getShortestPathLength();
    if (S === 0) {
      return () => ({ done: true, found: false, steps: 0, visited: 0, path: 0 });
    }
    let K = h > 10 ? Math.max(S, 35) : S;
    
    const isThreatCell = (cell: Cell, t: number, currentGrid: Grid): boolean => {
      if (currentGrid[cell.row][cell.col] === 7) return true;
      if (isUnderMonsterVision(cell, t, currentGrid)) return true;
      for (let r = 0; r < h; r++) {
        for (let c = 0; c < w; c++) {
          if (currentGrid[r][c] === 7) {
            if (Math.abs(r - cell.row) <= 1 && Math.abs(c - cell.col) <= 1) {
              return true;
            }
          }
        }
      }
      return false;
    };

    let domains: Set<string>[] = Array.from({ length: K }, (_, stepIdx) => {
      if (stepIdx === 0) return new Set([`${start.row},${start.col}`]);
      if (stepIdx === K - 1) return new Set([`${goal.row},${goal.col}`]);
      
      const dom = new Set<string>();
      for (let r = 0; r < h; r++) {
        for (let c = 0; c < w; c++) {
          if (grid[r][c] !== 1 && grid[r][c] !== 7 && !isThreatCell({ row: r, col: c }, stepIdx, grid)) {
            dom.add(`${r},${c}`);
          }
        }
      }
      return dom;
    });

    const arcQueue: [number, number][] = [];
    for (let i = 0; i < K - 1; i++) {
      arcQueue.push([i, i + 1]);
      arcQueue.push([i + 1, i]);
    }

    let finalPath: Cell[] = [];

    return () => {
      steps++;
      if (done) return { done: true, found, steps, visited: K, path: finalPath.length };

      const monsters = getMonstersAtTime(steps, grid);
      const monsterAgents = monsters.map(m => ({ row: m.row, col: m.col, type: 'monster' as const }));
      for (let r = 0; r < h; r++) {
        for (let c = 0; c < w; c++) {
          if (grid[r][c] === 7) {
            monsterAgents.push({ row: r, col: c, type: 'monster' as const });
          }
        }
      }

      for (let r = 0; r < h; r++) {
        for (let c = 0; c < w; c++) {
          if (grid[r][c] === 2 || grid[r][c] === 3 || grid[r][c] === 4) {
            grid[r][c] = 0;
          }
        }
      }

      if (arcQueue.length > 0 && steps < 1500) {
        let ops = 50; 
        let anyEmpty = false;
        
        while (arcQueue.length > 0 && ops > 0) {
          ops--;
          const [xi, xj] = arcQueue.shift()!;
          let revised = false;
          
          const nextDom = domains[xj];
          for (const key of Array.from(domains[xi])) {
            const [r, c] = key.split(',').map(Number);
            let hasValidArc = false;
            for (const [dr, dc] of dirs) {
              const nr = r + dr;
              const nc = c + dc;
              if (nextDom.has(`${nr},${nc}`)) {
                hasValidArc = true;
                break;
              }
            }
            if (!hasValidArc) {
              domains[xi].delete(key);
              revised = true;
            }
          }
          
          if (revised) {
            if (domains[xi].size === 0) {
              anyEmpty = true;
              break;
            }
            if (xi > 0 && (xi - 1) !== xj) arcQueue.push([xi - 1, xi]);
            if (xi < K - 1 && (xi + 1) !== xj) arcQueue.push([xi + 1, xi]);
          }
        }
        
        if (anyEmpty) {
          done = true;
          found = false;
          return { done: true, found: false, steps, visited: K, path: 0, agents: monsterAgents };
        }

        const allDomCells = new Set<string>();
        for (const dom of domains) {
          for (const key of dom) allDomCells.add(key);
        }
        for (const key of allDomCells) {
          const [r, c] = key.split(',').map(Number);
          if (grid[r][c] !== 1 && grid[r][c] !== 7) {
            grid[r][c] = 3;
          }
        }

        return {
          done: false,
          found: false,
          steps,
          visited: allDomCells.size,
          path: 0,
          agents: monsterAgents
        };
      } else {
        let anyEmpty = false;
        for (const dom of domains) {
          if (dom.size === 0) anyEmpty = true;
        }
        if (anyEmpty) {
          done = true;
          found = false;
          return { done: true, found: false, steps, visited: K, path: 0, agents: monsterAgents };
        }

        const findPath = (stepIdx: number, curr: Cell, currentPath: Cell[]): Cell[] | null => {
          if (stepIdx === K - 1) {
            if (curr.row === goal.row && curr.col === goal.col) {
              return currentPath;
            }
            return null;
          }

          const nextDom = domains[stepIdx + 1];
          const nbs = neighbors(curr).sort((a, b) => {
            const distA = Math.abs(a.row - goal.row) + Math.abs(a.col - goal.col);
            const distB = Math.abs(b.row - goal.row) + Math.abs(b.col - goal.col);
            return distA - distB;
          });

          for (const nb of nbs) {
            if (nextDom.has(`${nb.row},${nb.col}`)) {
              const res = findPath(stepIdx + 1, nb, [...currentPath, nb]);
              if (res) return res;
            }
          }
          return null;
        };

        const path = findPath(0, start, [start]);
        const pathFound = path !== null;

        done = true;
        found = pathFound;
        if (found && path) {
          finalPath = path;
          for (const p of finalPath) {
            if (grid[p.row][p.col] !== 1 && grid[p.row][p.col] !== 7) grid[p.row][p.col] = 4;
          }
        }

        return {
          done: true,
          found,
          steps,
          visited: K,
          path: finalPath.length,
          agents: monsterAgents
        };
      }
    };
  }

  if (algo === 'MinConflicts') {

    let done = false;
    let found = false;
    
    const getBFSPath = (): Cell[] => {
      const queue: { cell: Cell; path: Cell[] }[] = [{ cell: start, path: [start] }];
      const visited = new Set<string>([`${start.row},${start.col}`]);
      while (queue.length > 0) {
        const { cell, path } = queue.shift()!;
        if (cell.row === goal.row && cell.col === goal.col) return path;
        
        for (const [dr, dc] of dirs) {
          const nr = cell.row + dr;
          const nc = cell.col + dc;
          if (nr >= 0 && nr < h && nc >= 0 && nc < w && grid[nr][nc] !== 1 && grid[nr][nc] !== 7) {
            const key = `${nr},${nc}`;
            if (!visited.has(key)) {
              visited.add(key);
              queue.push({ cell: { row: nr, col: nc }, path: [...path, { row: nr, col: nc }] });
            }
          }
        }
      }
      return [];
    };

    const bfsPath = getBFSPath();
    const S = bfsPath.length;
    if (S === 0) {
      return () => ({ done: true, found: false, steps: 0, visited: 0, path: 0 });
    }
    const K = h > 10 ? Math.max(S, 35) : S;
    
    let pathList: Cell[] = [];
    if (S > 0) {
      for (let i = 0; i < K; i++) {
        const idx = Math.min(S - 1, Math.round(i * (S - 1) / (K - 1)));
        pathList.push({ ...bfsPath[idx] });
      }
    } else {
      for (let i = 0; i < K; i++) {
        const ratio = i / (K - 1);
        const r = Math.round(start.row + (goal.row - start.row) * ratio);
        const c = Math.round(start.col + (goal.col - start.col) * ratio);
        pathList.push({ row: r, col: c });
      }
    }

    const isThreatCell = (cell: Cell, t: number, currentGrid: Grid): boolean => {
      if (currentGrid[cell.row][cell.col] === 7) return true;
      if (isUnderMonsterVision(cell, t, currentGrid)) return true;
      for (let r = 0; r < h; r++) {
        for (let c = 0; c < w; c++) {
          if (currentGrid[r][c] === 7) {
            if (Math.abs(r - cell.row) <= 1 && Math.abs(c - cell.col) <= 1) {
              return true;
            }
          }
        }
      }
      return false;
    };

    const getCellConflict = (cell: Cell, idx: number, currentPath: Cell[]): number => {
      let score = 0;
      if (grid[cell.row][cell.col] === 1) score += 10;
      if (grid[cell.row][cell.col] === 7) score += 10;
      if (isThreatCell(cell, idx, grid)) score += 8;
      
      if (idx > 0) {
        const prev = currentPath[idx - 1];
        const dist = Math.abs(cell.row - prev.row) + Math.abs(cell.col - prev.col);
        if (dist !== 1) score += 5;
      }
      if (idx < K - 1) {
        const next = currentPath[idx + 1];
        const dist = Math.abs(cell.row - next.row) + Math.abs(cell.col - next.col);
        if (dist !== 1) score += 5;
      }
      return score;
    };

    const getTotalConflicts = (currentPath: Cell[]): number => {
      let sum = 0;
      for (let i = 1; i < K - 1; i++) {
        sum += getCellConflict(currentPath[i], i, currentPath);
      }
      return sum;
    };

    let attempts = 0;

    return () => {
      steps++;
      attempts++;
      if (done) return { done: true, found, steps, visited: attempts, path: pathList.length };

      const monsters = getMonstersAtTime(steps, grid);
      const monsterAgents = monsters.map(m => ({ row: m.row, col: m.col, type: 'monster' as const }));
      for (let r = 0; r < h; r++) {
        for (let c = 0; c < w; c++) {
          if (grid[r][c] === 7) {
            monsterAgents.push({ row: r, col: c, type: 'monster' as const });
          }
        }
      }

      for (let r = 0; r < h; r++) {
        for (let c = 0; c < w; c++) {
          if (grid[r][c] === 2 || grid[r][c] === 3 || grid[r][c] === 4) {
            grid[r][c] = 0;
          }
        }
      }

      const totalConflicts = getTotalConflicts(pathList);
      if (totalConflicts === 0 || attempts > 300) {
        done = true;
        found = totalConflicts === 0;
        for (const p of pathList) {
          if (grid[p.row][p.col] !== 1 && grid[p.row][p.col] !== 7) grid[p.row][p.col] = 4;
        }
        return { done: true, found, steps, visited: attempts, path: pathList.length, agents: monsterAgents };
      }

      const conflictedIndices: number[] = [];
      for (let i = 1; i < K - 1; i++) {
        if (getCellConflict(pathList[i], i, pathList) > 0) {
          conflictedIndices.push(i);
        }
      }

      if (conflictedIndices.length > 0) {
        const idx = conflictedIndices[Math.floor(Math.random() * conflictedIndices.length)];
        const currCell = pathList[idx];

        let bestCell = currCell;
        let minConf = getTotalConflicts(pathList);

        const candidateCells: Cell[] = [currCell];
        for (let r = 0; r < h; r++) {
          for (let c = 0; c < w; c++) {
            if (Math.abs(r - currCell.row) <= 3 && Math.abs(c - currCell.col) <= 3) {
              if (grid[r][c] !== 1 && grid[r][c] !== 7) {
                candidateCells.push({ row: r, col: c });
              }
            }
          }
        }

        for (const cand of candidateCells) {
          const testPath = [...pathList];
          testPath[idx] = cand;
          const conf = getTotalConflicts(testPath);
          if (conf < minConf) {
            minConf = conf;
            bestCell = cand;
          }
        }

        pathList[idx] = bestCell;
      }

      for (const p of pathList) {
        if (grid[p.row][p.col] !== 1 && grid[p.row][p.col] !== 7) {
          grid[p.row][p.col] = 3;
        }
      }

      return {
        done: false,
        found: false,
        steps,
        visited: attempts,
        path: pathList.length,
        agents: monsterAgents
      };
    };
  }

  // ── CHAPTER 6: ADVERSARIAL SEARCH ──

  if (algo === 'Minimax') {
    // --- Minimax implementation with unified tree, 3x3 catch range, and Astro as MIN player ---
  }
  if (['Minimax', 'AlphaBeta', 'Expectimax'].includes(algo)) {
    let monsterPos = { row: 18, col: 10 };
    let astroPos = { row: start.row, col: start.col };
    let done = false;
    let found = false;
    const astroTrail: Cell[] = [{ ...start }];

    const evalMonster = (m: Cell, a: Cell): number => {
      return -(Math.abs(a.row - m.row) + Math.abs(a.col - m.col)) * 2 + (Math.abs(a.row - goal.row) + Math.abs(a.col - goal.col));
    };

    // --- MONSTER SEARCH TREE ---
    const minimaxMonster = (mPos: Cell, aPos: Cell, depth: number, isMax: boolean): number => {
      if (Math.abs(mPos.row - aPos.row) <= 1 && Math.abs(mPos.col - aPos.col) <= 1) return 1000 - (4 - depth);
      if (aPos.row === goal.row && aPos.col === goal.col) return -1000 + (4 - depth);
      if (depth === 0) return evalMonster(mPos, aPos);

      if (isMax) {
        let maxVal = -Infinity;
        const nbs = neighbors(mPos);
        const candidates = nbs.length > 0 ? nbs : [mPos];
        for (const nb of candidates) {
          maxVal = Math.max(maxVal, minimaxMonster(nb, aPos, depth - 1, false));
        }
        return maxVal;
      } else {
        let minVal = Infinity;
        const nbs = neighbors(aPos);
        const candidates = nbs.length > 0 ? nbs : [aPos];
        for (const nb of candidates) {
          minVal = Math.min(minVal, minimaxMonster(mPos, nb, depth - 1, true));
        }
        return minVal;
      }
    };

    const alphabetaMonster = (mPos: Cell, aPos: Cell, depth: number, alpha: number, beta: number, isMax: boolean): number => {
      if (Math.abs(mPos.row - aPos.row) <= 1 && Math.abs(mPos.col - aPos.col) <= 1) return 1000 - (4 - depth);
      if (aPos.row === goal.row && aPos.col === goal.col) return -1000 + (4 - depth);
      if (depth === 0) return evalMonster(mPos, aPos);

      if (isMax) {
        let maxVal = -Infinity;
        const nbs = neighbors(mPos);
        const candidates = nbs.length > 0 ? nbs : [mPos];
        for (const nb of candidates) {
          maxVal = Math.max(maxVal, alphabetaMonster(nb, aPos, depth - 1, alpha, beta, false));
          alpha = Math.max(alpha, maxVal);
          if (beta <= alpha) break;
        }
        return maxVal;
      } else {
        let minVal = Infinity;
        const nbs = neighbors(aPos);
        const candidates = nbs.length > 0 ? nbs : [aPos];
        for (const nb of candidates) {
          minVal = Math.min(minVal, alphabetaMonster(mPos, nb, depth - 1, alpha, beta, true));
          beta = Math.min(beta, minVal);
          if (beta <= alpha) break;
        }
        return minVal;
      }
    };

    const expectimaxMonster = (mPos: Cell, aPos: Cell, depth: number, isMax: boolean): number => {
      if (Math.abs(mPos.row - aPos.row) <= 1 && Math.abs(mPos.col - aPos.col) <= 1) return 1000 - (4 - depth);
      if (aPos.row === goal.row && aPos.col === goal.col) return -1000 + (4 - depth);
      if (depth === 0) return evalMonster(mPos, aPos);

      if (isMax) {
        let maxVal = -Infinity;
        const nbs = neighbors(mPos);
        const candidates = nbs.length > 0 ? nbs : [mPos];
        for (const nb of candidates) {
          maxVal = Math.max(maxVal, expectimaxMonster(nb, aPos, depth - 1, false));
        }
        return maxVal;
      } else {
        const nbs = neighbors(aPos);
        const candidates = nbs.length > 0 ? nbs : [aPos];
        let sum = 0;
        for (const nb of candidates) {
          sum += expectimaxMonster(mPos, nb, depth - 1, true);
        }
        return sum / candidates.length;
      }
    };

    const getBestMonsterMove = (): Cell => {
      const nbs = neighbors(monsterPos);
      if (nbs.length === 0) return monsterPos;
      let bestMove = monsterPos;
      let bestVal = -Infinity;

      for (const nb of nbs) {
        let val = 0;
        if (algo === 'Minimax') {
          val = minimaxMonster(nb, astroPos, 3, false);
        } else if (algo === 'AlphaBeta') {
          val = alphabetaMonster(nb, astroPos, 3, -Infinity, Infinity, false);
        } else if (algo === 'Expectimax') {
          val = expectimaxMonster(nb, astroPos, 3, false);
        }

        if (val > bestVal) {
          bestVal = val;
          bestMove = nb;
        }
      }
      return bestMove;
    };

    return () => {
      steps++;
      if (done) return { done: true, found, steps, visited: steps, path: astroTrail.length };

      monsterPos = getBestMonsterMove();

      if (Math.abs(monsterPos.row - astroPos.row) <= 1 && Math.abs(monsterPos.col - astroPos.col) <= 1) {
        done = true;
        found = false;
        return { done: true, found: false, steps, visited: steps, path: 0, agents: [{ row: monsterPos.row, col: monsterPos.col, type: 'monster' }] };
      }

      const astroNbs = neighbors(astroPos);
      let bestAstroMove = astroPos;
      if (astroNbs.length > 0) {
        if (algo === 'Expectimax') {
          bestAstroMove = astroNbs[Math.floor(Math.random() * astroNbs.length)];
        } else {
          let bestVal = Infinity;
          for (const nb of astroNbs) {
            let val = 0;
            if (algo === 'Minimax') {
              val = minimaxMonster(monsterPos, nb, 3, true);
            } else if (algo === 'AlphaBeta') {
              val = alphabetaMonster(monsterPos, nb, 3, -Infinity, Infinity, true);
            }

            if (val < bestVal) {
              bestVal = val;
              bestAstroMove = nb;
            }
          }
        }
      }

      astroPos = bestAstroMove;
      astroTrail.push({ ...astroPos });

      // Paint astro trail
      for (const p of astroTrail) {
        if (grid[p.row][p.col] !== 1 && grid[p.row][p.col] !== 7) grid[p.row][p.col] = 4;
      }

      if (astroPos.row === goal.row && astroPos.col === goal.col) {
        done = true;
        found = true;
      }

      if (Math.abs(monsterPos.row - astroPos.row) <= 1 && Math.abs(monsterPos.col - astroPos.col) <= 1) {
        done = true;
        found = false;
      }

      return {
        current: astroPos,
        done,
        found,
        steps,
        visited: steps,
        path: done && found ? astroTrail.length : 0,
        agents: [{ row: monsterPos.row, col: monsterPos.col, type: 'monster' }]
      };
    };
  }

  return () => ({ done: true, found: false, steps: 0, visited: 0, path: 0 });
}
