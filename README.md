# 🌴 Primordial AI — Amazon Jungle Adventure

Ứng dụng giả lập trực quan hóa các thuật toán trí tuệ nhân tạo (AI Search Algorithms) lấy bối cảnh cuộc phiêu lưu sinh tồn của Thổ dân trong rừng rậm Amazon hoang dã. Dự án cung cấp cái nhìn trực quan sinh động về cách hoạt động của các thuật toán tìm kiếm từ cơ bản đến nâng cao.

## 🌌 Các Chặng Thuật Toán (6 Chapters)

### Chặng 1: Bóng Đêm Vô Tận (Uninformed Search)
* **Thuật toán:** BFS (Tìm kiếm theo chiều rộng), DFS (Tìm kiếm theo chiều sâu), IDS (Tìm kiếm sâu dần).
* **Môi trường:** Bản đồ rừng thường với chi phí mỗi bước đi = 1.

### Chặng 2: Ánh Sáng Dẫn Lối (Informed Search)
* **Thuật toán:** UCS (Dijkstra), Greedy Best-First, A* (A-Star).
* **Cơ chế đặc biệt: Đầm lầy Vũ trụ (Swamp).** Đi vào đầm lầy tiêu tốn **3 năng lượng**, đi đường nhựa thường tốn **1 năng lượng**.
  * UCS và A* sẽ tính toán đường tối ưu đi vòng tránh đầm lầy.
  * Greedy sử dụng Heuristic khoảng cách hình học nên sẽ đâm thẳng qua đầm lầy.

### Chặng 3: Đỉnh Cao Không Gian (Local Search)
* **Thuật toán:** Leo dốc (Hill Climbing), Luyện kim mô phỏng (Simulated Annealing), Local Beam Search.
* **Cơ chế đặc biệt:** Tận dụng "mùi hương thức ăn" để định vị mục tiêu cục bộ.

### Chặng 4: Ẩn Số Vũ Trụ (Uncertainty)
* **Thuật toán:** Sensorless Search (Tìm kiếm không cảm biến), Online Search (Thám hiểm sương mù), AND-OR Search.
* **Cơ chế đặc biệt:**
  * **Sương mù rừng rậm (Fog of War):** Online Search sẽ mở sương mù theo bán kính di chuyển của nhân vật.
  * **Đá trơn trượt (Ice):** Có 50% cơ hội trượt thêm 1 ô theo hướng đi. AND-OR Search sẽ lập kế hoạch dự phòng (contingency plan).

### Chặng 5: Ràng Buộc Sinh Tồn (Constraint Satisfaction - CSP)
* **Thuật toán:** AC-3 (Arc Consistency), Backtracking Search, Min-Conflicts.
* **Cơ chế đặc biệt: Quái vật tuần tra & Quái vật tĩnh.**
  * Người chơi có thể vẽ thêm quái vật tĩnh (`Quái vật`) trên bản đồ. Ô quái vật và 8 ô xung quanh tạo thành Vùng nguy hiểm.
  * Thuật toán sẽ giải bài toán thỏa mãn ràng buộc (CSP) để tìm đường đi độ dài K = 35 tránh quái vật.
  * `Min-Conflicts` thể hiện hiệu ứng đường đi "uốn lượn" co giãn trong thời gian thực để sửa lỗi xung đột.

### Chặng 6: Đối Kháng Vô Cực (Adversarial Search)
* **Thuật toán:** Minimax, Alpha-Beta Pruning, Expectimax.
* **Cơ chế đặc biệt:** Cuộc đuổi bắt sinh tử giữa Thổ dân (Astro) và Quái vật (Monster).
  * Expectimax: Quái vật giả định Astro di chuyển ngẫu nhiên (Chance node).
  * Minimax/Alpha-Beta: Quái vật giả định Astro di chuyển tối ưu né quái vật.

---

## 🛠️ Công Nghệ & Khởi Chạy

### Stack Công Nghệ
- **Core:** React 19 + TypeScript + Vite
- **Rendering:** Canvas 2D API (vẽ mượt mà ở tốc độ 60fps)
- **Styling:** CSS Glassmorphism & Forest Green Space Theme

### Cài đặt & Chạy dưới local

```bash
# Cài đặt thư viện
npm install

# Khởi chạy dev server
npm run dev

# Chạy unit tests
npm run test

# Biên dịch sản phẩm
npm run build
```

Mở trình duyệt truy cập: `http://localhost:5173` (hoặc cổng hiển thị trong terminal).

---

## 🎮 Cách sử dụng & Điều khiển

1. **Chọn chặng phiêu lưu:** Tại menu chính, bấm "Bắt đầu phiêu lưu" và chọn một trong 6 Chặng.
2. **Vẽ bản đồ:**
   - Sử dụng **Sidebar Trái** để chọn cọ vẽ (`Cây rậm`, `Đầm lầy`, `Quái vật`).
   - Nhấp và kéo chuột trên canvas để vẽ. Giữ phím `Shift` kết hợp kéo chuột để xóa.
   - Thao tác nhanh qua các nút: `LÀM MỚI` (reset trạng thái đường đi), `NGẪU NHIÊN` (đổi vị trí Start/Goal), `XÓA TOÀN BỘ` (dọn sạch bản đồ).
3. **Mô phỏng chạy thuật toán (Thanh Action Bar dưới cùng):**
   - **TỰ ĐỘNG:** Chạy tự động tìm kiếm đường đi (Bấm lại để dừng).
   - **LÙI / TIẾN:** Xem mô phỏng từng bước đi của thuật toán theo cách thủ công.
   - **TỐC ĐỘ:** Kéo thanh trượt để chỉnh tốc độ chạy mô phỏng.
4. **Chế độ đua (Race Mode):** Nhấp nút "Chế độ đua" ở header góc phải để so sánh đồng thời tất cả thuật toán trong chặng trên cùng một bản đồ.
