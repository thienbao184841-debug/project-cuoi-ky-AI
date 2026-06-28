# REVIEW-OF-PLAN.md — Self-Review PLAN.md từ 3 Góc Nhìn

> Người review: Sisyphus (self) — 2026-06-27

---

## 👁️ Góc Nhìn 1: Game Design (Spec Fidelity)

Focus: PLAN.md có fix đúng những gì Word spec yêu cầu không? Có thiếu spec nào không?

### ✅ C1. getScent() — ĐÚNG SPEC
- "mồi giả giá trị hơn mồi thật phải cho giá trị nó bằng nhau" → fakeScent base = 100, không dùng 108 nữa. ✅
- "hàm đánh giá tính khoảng cách lý tưởng để ta hướng về phía mồi gần nhất, khi ta đang ở ngay mồi giả thì hàm đánh giá này tính khoảng cách tới mồi khác gần nhất" → min-dist approach + exclude current bait. ✅
- Cần verify: Spec nói "khoảng cách lý tưởng" — cần confirm đây là Manhattan distance không phải Euclidean. PLAN dùng Manhattan. ✅

### ✅ C2. Monster Attack Range 3×3 — ĐÚNG SPEC
- "tấn công agent trong phạm vi 3x3" → `Math.abs <= 1` cho cả row và col. ✅
- "vì khi chỉ có thể tấn công về 4 hướng, agent chỉ cần đi qua ô xéo là không bị tấn công" → 3×3 bao gồm diagonal. ✅

### ⚠️ C3. AND-OR Search — CẦN LÀM RÕ
- PLAN đề xuất proper AND-OR-GRAPH-SEARCH với contingent plan. Đúng hướng.
- **Thiếu chi tiết:** Spec có 2 random outcomes (ice slip 50%). PLAN chỉ đề cập depthLimit nhưng không nói rõ:
  - Cần bao nhiêu depth? 
  - Khi nào fallback?
  - Có caching subproblem results không (quan trọng vì performance)?
- ⚠️ Spec không cho pseudocode cụ thể cho AND-OR-GRAPH-SEARCH, chỉ nói "MỌI outcome phải có plan". PLAN cần chặt chẽ hơn.

### ✅ H1-H4 — ĐÚNG SPEC
- K=4, reached set, unified minimax, sensorless all cells — tất cả đều khớp Word spec. ✅

### ⚠️ M1. BFS → A* — ĐÚNG NHƯNG CẦN LƯU Ý
- "A* Trên Map Đã Biết" đúng spec. ✅
- Nhưng cần confirm: heuristic là Manhattan distance, và fogState đã reveal. OK.

### 🟢 Game Design Verdict: 
**2 findings cần refine** (C3 thiếu depth limit & caching spec, M1 cần confirm heuristic).

---

## 👁️ Góc Nhìn 2: Engineering (Implementation Feasibility)

Focus: Code có implement được không? Có bug tiềm ẩn? Dependencies?

### 🔴 C1. getScent() Impact Chưa Được Phân Tích Đầy Đủ

**Vấn đề:** PLAN chỉ đề cập đảo sort ở LocalBeam line 439, nhưng `getScent()` được dùng ở **3 thuật toán**:

1. **HillClimbing** (dòng ~345-385) — dùng `getScent()` để so sánh neighbor → chọn neighbor tốt nhất. Sau khi đổi thành min-dist:
   - Trước: chọn neighbor có scent CAO nhất
   - Sau: chọn neighbor có scent THẤP nhất (khoảng cách ngắn = gần bait)
   - **Cần đảo comparison operator ở HillClimbing!**
   
2. **SimulatedAnnealing** (dòng ~475-510) — dùng `getScent()` trong acceptance probability
   - Trước: scent CAO = tốt → xác suất chấp nhận neighbor dựa trên scent diff
   - Sau: scent THẤP = tốt → **cần đảo chiều comparison** hoặc đổi acceptance function
   
3. **LocalBeam** (dòng 439) — sort allNbs theo scent
   - PLAN đã ghi nhận: đảo sort từ `b.scent - a.scent` → `a.scent - b.scent` ✅

**Fix cần thêm:** phân tích impact cho HillClimbing và SimulatedAnnealing.

### 🔴 H3. Unified Minimax Tree — Thiếu Chi Tiết Critical

**Vấn đề:** Unified tree có sign convention issue:

Hiện tại code dùng 2 perspective khác nhau:
- `minimaxMonster`: monster=MAX (return dương khi monster thắng)
- `minimaxAstro`: astro=MAX (return dương khi astro thắng)

Khi merge thành 1 tree, monster luôn là MAX player, astro luôn là MIN player. Nhưng `getBestMonsterMove()` và code tìm bestAstroMove hiện tại dùng `bestVal = -Infinity` và `val > bestVal` cho **cả 2** — sai vì astro là MIN player (nên chọn val NHỎ nhất).

**PLAN cần chỉ rõ:**
- Monster turn: `val = minimaxSearch(state, depth, true)` → MAX → chọn val lớn nhất
- Astro turn: `val = minimaxSearch(state, depth, false)` → MIN → chọn val **nhỏ nhất**

### 🟡 H2. Reached Set — Cần Reset Logic

**Vấn đề:** Nếu reached Set toàn cục không bao giờ reset, thuật toán chỉ explore được mỗi ô 1 lần trong toàn bộ lifetime. Điều này **đúng** cho spec (tránh vòng lặp vô tận). Nhưng cần chắc chắn reached Set khởi tạo với tất cả obstacles luôn (không chỉ start).

**Fix:** `const reached = new Set<string>([cellKey(start)]);` — nên thêm luôn obstacle cells vào reached? Không, obstacle đã bị `neighbors()` filter rồi. OK.

### 🟢 M1. A* — Priority Queue Performance

Hiện tại PLAN dùng `pq.sort((a,b) => a.cost - b.cost)` mỗi lần pop. Đây là O(n log n) implementation đơn giản. Với mỗi Online Search step chỉ chạy 1 lần, performance không phải vấn đề. OK.

### 🟢 Engineering Verdict:
**3 findings:**
1. HillClimbing và SimulatedAnnealing cần đảo comparison operator (chưa có trong PLAN)
2. Unified minimax: astro là MIN player, cần chọn val NHỎ nhất (PLAN chưa chỉ rõ)
3. Reached Set khởi tạo: ổn rồi

---

## 👁️ Góc Nhìn 3: QA & Testing (Verification)

Focus: Làm sao verify từng fix đúng? Có test không? Edge cases?

### 🔴 C1. getScent() — Cần Test Cases

Cần verify các trường hợp:
1. Cell ở trên bait → exclude bait đó, tính đến bait khác gần nhất
2. Cell không ở trên bait → min distance đến bait gần nhất
3. Chỉ có 1 bait (goal, không fake) → distance đến goal
4. Grid không có bait → return 999 (fallback)
5. Cell ở xa tất cả baits → large distance

### 🔴 C2. Attack Range 3×3 — Cần Test

Cần verify catch condition các trường hợp:
1. Monster và Astro cùng ô → catch (0,0)
2. Monster và Astro cạnh nhau (lên/xuống/trái/phải/chéo) → catch (1,0), (0,1), (1,1), (-1,-1), etc
3. Monster và Astro cách 2 ô → không catch
4. Monster bên trái, Astro bên phải cách 2 → không catch

### 🔴 C3. AND-OR — Cần Integration Test

Đây là change lớn nhất. Cần verify:
1. Belief state chứa goal → success ngay
2. Không action nào khả thi → failure
3. Ice cells có slip → contingent plan tạo 2 outcomes
4. Depth limit reached → failure gracefully
5. Grid toàn obstacle → failure (nhưng behavior?)

### 🟡 H3. Unified Minimax — Cần Verify Score Consistency

Sau khi merge, cần verify:
1. Monster win → return POSITIVE score
2. Astro win → return NEGATIVE score  
3. Both can't reach goal → eval function balance
4. Depth 0 return consistent value

### 🟢 M1. A* — So Sánh Path Quality

So sánh BFS path và A* path trên cùng fog map:
- A* nên tìm path ngắn hơn (hoặc bằng) BFS
- A* nên explore ít node hơn BFS

### 🟢 QA Verdict:
**3 findings:**
1. Thiếu test cases cho getScent() rewrite (edge quan trọng nhất)
2. Thiếu integration test spec cho AND-OR (change lớn nhất)
3. Cần verify minimax score sign consistency

---

## 📊 Tổng Hợp Finding Cần Fix

| # | Perspective | Severity | Finding | Fix trong PLAN |
|---|------------|----------|---------|----------------|
| F1 | Engineering | 🔴 | HillClimbing + SA cần đảo comparison operator | Thêm vào C1 section |
| F2 | Engineering | 🔴 | Unified minimax: astro MIN chọn val nhỏ nhất | Thêm vào H3 section |
| F3 | Game Design | 🟡 | C3 chưa detail caching subproblem results | Thêm vào C3 section |
| F4 | QA | 🟡 | Thiếu test spec cho C1 edge cases | Add "Test Cases" subsection |
| F5 | QA | 🟡 | Thiếu integration test spec cho C3 | Add "Test Cases" subsection |
| F6 | QA | 🟢 | Cần verify minimax score sign | Add vào H3 section |

**Cần refine PLAN.md để fix 6 findings này trước khi implement.**
