# PLAN.md — Kế Hoạch Sửa DISCREPANCIES.md

> Word spec: `Game AI.docx` | HTML: `phan-tich-thuat-toan.html` | Code: `src/step_fn.ts` (1620 dòng)

---

## 🎯 Chiến Lược Chung

**Thứ tự triển khai:** CRITICAL → HIGH → MEDIUM → (LOW skip)
**Nguyên tắc:** Mỗi fix là 1 atomic change, không refactor lan man.
**File ảnh hưởng chính:** `src/step_fn.ts` (tất cả), `src/App.tsx` (pseudocode), `phan-tich-thuat-toan.html` (documentation)

---

## 🔴 CRITICAL (4 items — bắt buộc sửa)

### C1. getScent() — Scent function sai (Discrepancy #1 + #2 gộp)

**File:** `src/step_fn.ts` lines 18-29

**Problem:**
- `getScent()` dùng max-of-(base - distance) — sai spec
- fake goal base = 108 > 100 (real goal) — sai spec: phải bằng nhau
- Spec: trả về **khoảng cách đến bait gần nhất** (càng nhỏ = càng gần bait). Nếu đang đứng trên bait → exclude bait đó.

**Fix — rewrite getScent():**
```typescript
const getScent = (c: Cell, goal: Cell, fakes: Cell[]): number => {
  const allBaits = [goal, ...fakes];
  let minDist = Infinity;
  for (const bait of allBaits) {
    // If standing ON this bait, skip it
    if (c.row === bait.row && c.col === bait.col) continue;
    const dist = Math.abs(c.row - bait.row) + Math.abs(c.col - bait.col);
    minDist = Math.min(minDist, dist);
  }
  // Fallback: if no bait to measure (shouldn't happen), return large dist
  return minDist === Infinity ? 999 : minDist;
};
```

**Impact — 3 thuật toán cần đảo chiều comparison:**

1. **HillClimbing** (dòng 342-387): `getScent()` giờ trả về khoảng cách (NHỎ = tốt)
   - `bestScent = -Infinity` → `bestScent = Infinity`
   - `if (sVal > bestScent)` → `if (sVal < bestScent)`
   - `if (bestNb && bestScent > currScent)` → `if (bestNb && bestScent < currScent)`

2. **SimulatedAnnealing** (dòng 490-498): SA dùng `dE = nextScent - currentScent`
   - Trước: dE > 0 = next tốt hơn (scent CAO hơn)
   - Sau: dE < 0 = next tốt hơn (distance NGẮN hơn)
   - Fix: `const dE = currentScent - nextScent;` (đảo ngược)
   - `if (dE > 0 || ...)` giữ nguyên vì đã đảo dE

3. **LocalBeam** (dòng 439): sort descending scent
   - `allNbs.sort((a, b) => b.scent - a.scent)` → `allNbs.sort((a, b) => a.scent - b.scent)`

---

### C2. Monster Attack Range 3×3 (Discrepancy #3)

**File:** `src/step_fn.ts` 5 locations

**Problem:** Các catch condition chỉ check `row === row && col === col`, không có range 3×3.

**Fix locations:**

| Line | Code hiện tại | Fix |
|------|---------------|-----|
| 1380 | `mPos.row === aPos.row && mPos.col === aPos.col` | `catchCondition(mPos, aPos)` |
| 1404 | same | same |
| 1432 | same | same |
| 1457 | same | same |
| 1481 | same | same |
| 1509 | same | same |
| 1562 | `monsterPos.row === astroPos.row && monsterPos.col === astroPos.col` | `catchCondition(monsterPos, astroPos)` |
| 1602 | same | same |

**Helper function** (thêm vào step_fn.ts, sau dòng 17):
```typescript
const catchCondition = (m: Cell, a: Cell): boolean => {
  return Math.abs(m.row - a.row) <= 1 && Math.abs(m.col - a.col) <= 1;
};
```

2 cặp eval function hiện tại dùng `row===row && col===col` ở terminal condition → đổi thành `catchCondition()`.

---

### C3. AND-OR Search Proper (Discrepancy #4 + #10)

**File:** `src/step_fn.ts` lines 697-787

**Problem:**
- Action sequence cố định `[[0,1],[1,0],[0,1],[1,0]]` lặp vô hạn
- Không có OR_Search / AND_Search tree
- Cần contingent plan cho outcomes ngẫu nhiên (ice/slip)

**Fix — Full rewrite AND-OR-GRAPH-SEARCH:**

Pseudocode thuật toán:
```
OR_Search(beliefState, goal, path, depthLimit):
  if beliefState chứa goal → return success

  for mỗi action possible:
    outcomes = AND_Search(action, beliefState, goal, path, depthLimit)
    if outcomes hợp lệ → return action (contingent plan)

  return failure

AND_Search(action, beliefState, goal, path, depthLimit):
  nextBeliefs = simulate(action, beliefState)
  for mỗi belief trong nextBeliefs:
    plan = OR_Search(belief, goal, path + [action], depthLimit - 1)
    if plan === failure → return failure (AND node này fail)
  return success (tất cả outcomes đều có plan)
```

**Key thay đổi:**
- Không còn `actionSequence` cố định
- Mỗi step chọn action tốt nhất dựa trên OR search phía trước
- Contingent: nếu action có 2 outcomes (normal + slip), cả 2 phải có plan
- Depth limit tránh infinite loop

**Struct dữ liệu:**
```typescript
type ContingentPlan = {
  action: [number, number];
  fallback?: ContingentPlan; // nếu action fail → chạy fallback
};
```

**Implementation notes:**
- Dùng closure internal recursive function
- Caching kết quả subproblem tránh recompute
- Belief state vẫn dùng Map<string, Cell> như hiện tại

---

## 🟠 HIGH (4 items — nên sửa)

### H1. Local Beam K = 4 (Discrepancy #5)

**File:** `src/step_fn.ts` line 391

**Fix:** `const kBeam = 3;` → `const kBeam = 4;`

---

### H2. Local Beam + Reached Set (Discrepancy #6)

**File:** `src/step_fn.ts` lines 415-461

**Problem:** Chỉ có `visitedInStep` (dedup trong 1 step), thiếu reached toàn cục → có thể quay vòng.

**Fix:** Thêm `const reached = new Set<string>([cellKey(start)]);` ở dòng 393 (cạnh parent Map), và check trong loop:

```typescript
// Trong loop expand neighbors (dòng 417-432):
for (const nb of neighbors(state)) {
  const key = cellKey(nb);
  if (!visitedInStep.has(key) && !reached.has(key)) {
    reached.add(key);
    visitedInStep.add(key);
    allNbs.push({ cell: nb, parentCell: state, scent: getScent(nb, goal, fakeGoals) });
    ...
  }
}
```

---

### H3. Unified Minimax Tree (Discrepancy #7)

**File:** `src/step_fn.ts` lines 1378-1530

**Problem:** 6 functions riêng: `minimaxMonster` + `minimaxAstro`, `alphabetaMonster` + `alphabetaAstro`, `expectimaxMonster` + `expectimaxAstro`. Spec dùng 1 unified tree với `currentPlayer` flag (monster = MAX, astro = MIN).

**Fix:** Consolidate thành 3 functions (1 per algo), mỗi function dùng `currentPlayer` để swap perspective.

```
Minimax_Decision(state, currentPlayer, depth):
  if catch(state.monster, state.astro) → return 1000 - depth  (MAX thắng)
  if state.astro === goal → return -1000 + depth  (MIN thắng)
  if depth === 0 → return eval(state)

  if currentPlayer === MAX:
    // Monster turn
    for monsterMove in neighbors(state.monster):
      val = Min(state.monster=monsterMove, astro, MIN, depth-1)
  else:
    // Astro turn
    for astroMove in neighbors(state.astro):
      val = Min(monster, state.astro=astroMove, MAX, depth-1)
```

**Các hàm bị xóa:** `minimaxMonster`, `minimaxAstro`, `alphabetaMonster`, `alphabetaAstro`, `expectimaxMonster`, `expectimaxAstro`
**Các hàm thêm:** `minimaxSearch`, `alphabetaSearch`, `expectimaxSearch` (mỗi hàm 1 tree cho cả 2 player)

**Caller cần sửa:**
- `getBestMonsterMove()` (line 1532-1553): dùng unified tree
- Code tìm bestAstroMove (line 1568-1586): dùng unified tree

---

### H4. Sensorless Initial Belief (Discrepancy #8)

**File:** `src/step_fn.ts` lines 517-523

**Problem:** Belief state chỉ khởi tạo 7×7 quanh start (bán kính 3). Spec: "trạng thái niềm tin tốt nhất là agent giả định nó đang ở mọi vị trí" = ALL empty cells.

**Fix:**
```typescript
// Code hiện tại (dòng 517-523):
let beliefState: Cell[] = [];
const bSize = 3;
for (let r = Math.max(0, start.row - bSize); r <= Math.min(h - 1, start.row + bSize); r++) {
  for (let c = Math.max(0, start.col - bSize); c <= Math.min(w - 1, start.col + bSize); c++) {
    if (grid[r][c] !== 1) beliefState.push({ row: r, col: c });
  }
}

// Fix — toàn bộ grid, chỉ exclude obstacle (1) và monster (7):
let beliefState: Cell[] = [];
for (let r = 0; r < h; r++) {
  for (let c = 0; c < w; c++) {
    if (grid[r][c] !== 1 && grid[r][c] !== 7) {
      beliefState.push({ row: r, col: c });
    }
  }
}
```

---

## 🟡 MEDIUM (2 items — optional)

### M1. Online Search: BFS → A* (Discrepancy #9)

**File:** `src/step_fn.ts` lines 633-657

**Problem:** `getKnownPath()` dùng BFS trên fog-revealed area. Spec: "A* Trên Map Đã Biết".

**Fix:**
```typescript
const getKnownPath = (): Cell[] | null => {
  const pq: { cell: Cell; path: Cell[]; cost: number }[] = [];
  const gScore = new Map<string, number>();
  const startKey = cellKey(curr);
  gScore.set(startKey, 0);
  pq.push({ cell: curr, path: [curr], cost: manhattan(curr, goal) });
  
  while (pq.length > 0) {
    pq.sort((a, b) => a.cost - b.cost); // priority queue by f = g + h
    const { cell, path } = pq.shift()!;
    if (cell.row === goal.row && cell.col === goal.col) return path;

    for (const [dr, dc] of dirs) {
      const r = cell.row + dr;
      const c = cell.col + dc;
      if (r >= 0 && r < h && c >= 0 && c < w) {
        const nb = { row: r, col: c };
        const key = cellKey(nb);
        const isBlocked = fogState.has(key) && (grid[r][c] === 1 || grid[r][c] === 7);
        if (isBlocked) continue;
        
        const newG = gScore.get(cellKey(cell))! + 1;
        if (!gScore.has(key) || newG < gScore.get(key)!) {
          gScore.set(key, newG);
          pq.push({ cell: nb, path: [...path, nb], cost: newG + manhattan(nb, goal) });
        }
      }
    }
  }
  return null;
};
```

**Helper:** `const manhattan = (a: Cell, b: Cell) => Math.abs(a.row - b.row) + Math.abs(a.col - b.col);`

---

### M2. DFS Visited Khi Enqueue (Discrepancy #10)

**File:** `src/step_fn.ts` lines 189-226

**Quyết định:** **KHÔNG sửa code.** Đây là intentional design choice. DFS visited-when-popped là implementation chuẩn trong AI textbook (AIMA). Word spec viết visited-when-enqueued (giống BFS) nhưng behavior khác:

- Visited khi enqueue: ít visited hơn, frontier nhỏ hơn, nhưng implementation lạ (DFS với Set như BFS)
- Visited khi pop: visited nhiều hơn nhưng dễ implement, chuẩn textbook

**Chỉ sửa HTML:** Cập nhật `phan-tich-thuat-toan.html` Table 1 để ghi chú "implementation khác Word spec, dùng visited-when-pop theo AIMA textbook".

---

## 🟢 LOW (3 items — sửa HTML/documentation)

### L1. IDS: for vs while (Discrepancy #11)
- Code dùng `while(stack.length === 0) + depthLimit++` — behavior tương đương `for depth_limit = 0 to ∞`
- **Chỉ sửa HTML:** ghi chú sự khác biệt cosmetic

### L2. SA Cooling Function (Discrepancy #12)
- Code dùng `temp *= coolingRate` — cụ thể hóa của "Hàm_Giảm_Nhiệt_Độ(thời_gian_t)"
- **Không cần sửa gì cả**

### L3. K Calculation (Discrepancy #13)
- Code dùng BFS path length hoặc K=35 nếu unreachable — đúng spec
- **Không cần sửa gì cả**

---

## 📋 Tổng Hợp File & Thay Đổi

| STT | File | Changes | Severity | Dòng |
|-----|------|---------|----------|------|
| C1 | `src/step_fn.ts` | Rewrite `getScent()` function + đảo sort direction | CRITICAL | 18-29 (sửa), 439 (đảo sort) |
| C2 | `src/step_fn.ts` | Add `catchCondition()` + thay 8 terminal checks | CRITICAL | 1380,1404,1432,1457,1481,1509,1562,1602 |
| C3 | `src/step_fn.ts` | Rewrite AND-OR search (proper OR/AND tree) | CRITICAL | 697-787 (toàn bộ) |
| H1 | `src/step_fn.ts` | kBeam = 3 → 4 | HIGH | 391 |
| H2 | `src/step_fn.ts` | Add global reached Set + check | HIGH | 393-432 |
| H3 | `src/step_fn.ts` | Merge 6 fn → 3 unified fn | HIGH | 1345-1530 |
| H4 | `src/step_fn.ts` | Mở rộng beliefState khởi tạo | HIGH | 517-523 |
| M1 | `src/step_fn.ts` | getKnownPath BFS → A* | MEDIUM | 633-657 |
| M2 | `phan-tich-thuat-toan.html` | Ghi chú DFS visited order | MEDIUM | Table 1 |

**Tổng số dòng code bị ảnh hưởng:** ~250 dòng step_fn.ts (trên tổng 1620) + vài dòng HTML

---

## ⚠️ Rủi Ro & Phụ Thuộc

1. **C1 (getScent)** ảnh hưởng **HillClimbing, LocalBeam, SimulatedAnnealing** — cần verify cả 3 thuật toán đều correct sau khi đổi
2. **C3 (AND-OR)** là change lớn nhất — cần testing kỹ edge cases (grid 0 obstacle, full obstacle, ice cells)
3. **H3 (unified minimax)** đổi sign convention — terminal values (+/-1000) cần đồng bộ giữa monster và astro
4. **C2 (attack range)** đổi terminal condition → ảnh hưởng eval functions ở depth 0
5. C1 + C2 + H3 có thể merge chung 1 commit (cùng logic evaluation)
