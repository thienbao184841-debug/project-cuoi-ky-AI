# 🌌 STARPATH AI — PROJECT RULES & SYSTEM SPECIFICATIONS

File này chứa toàn bộ quy tắc thiết kế giao diện (UI/UX) và thông số kỹ thuật của các thuật toán trong dự án **Starpath AI**. Bất kỳ bản AI nâng cấp nào trong tương lai ĐỀU PHẢI đọc file này trước khi chỉnh sửa mã nguồn để đảm bảo tính nhất quán.

## 1. Tầm nhìn cốt lõi (Core Vision)
**Starpath AI** là một trò chơi giả lập không gian (Space Simulation Game). 
* Người dùng là Phi hành gia bị lạc trong vũ trụ.
* Mục tiêu là tìm đường về Trạm Không Gian, tránh các chướng ngại vật (Thiên thạch, lỗ đen, quái vật ngoài hành tinh).
* Trò chơi được chia làm 6 Chặng (Chapters) tương ứng với 6 nhóm thuật toán từ cơ bản đến nâng cao.

## 2. Quy tắc Thiết kế Giao diện (Space Aesthetic Rules)
* **Nebula Background:** Nền ứng dụng luôn sử dụng hệ thống tinh vân chuyển động chậm (`nebula-drift`) gồm các dải màu gradient tròn tím, xanh thiên thanh và xanh chàm trên nền không gian sâu thẳm `#020617`.
* **Typography (Tuyệt đối tuân thủ):**
  * Font chính: `'Inter', sans-serif` (cho toàn bộ văn bản, chỉ số, HUD). Tuyệt đối **KHÔNG** sử dụng font Serif như 'Times New Roman'.
  * Font tiêu đề: `'Outfit', sans-serif` (dày, hiện đại, high-tech).
  * Font mã nguồn/mã giả: `'Fira Code', monospace`.
* **Glassmorphism:** Mọi panel, Action Bar và Modal phải có hiệu ứng kính mờ cường độ cao:
  * `background: rgba(15, 23, 42, 0.65);`
  * `backdrop-filter: blur(20px) saturate(180%);`
  * `border: 1px solid rgba(255, 255, 255, 0.08);`
* **Neon Glow:** Các yếu tố tương tác (active, hover) phải phát sáng viền nhẹ bằng màu Cyan neon (`#38bdf8`) hoặc Emerald (`#34d399`).

## 3. Kiến trúc 6 Chặng & Thuật toán Cụ thể

### Chặng 1: Bóng Đêm Vô Tận (Uninformed Search)
* **Thuật toán:** BFS, DFS, IDS.
* **Môi trường:** Bản đồ trống hoặc mê cung thường, chi phí mỗi bước = 1.

### Chặng 2: Ánh Sáng Dẫn Lối (Informed Search)
* **Thuật toán:** UCS, Greedy Best-First, A* (A-Star).
* **Cơ chế đặc biệt:** **Đầm lầy Vũ trụ (Swamp - ô số 6)**. Đi vào đầm lầy tiêu tốn **3 năng lượng**, đi đường nhựa tốn **1 năng lượng**.
  * UCS & A* phải tính toán đúng chi phí và đi vòng quanh đầm lầy.
  * Greedy chỉ dùng Heuristic hình học nên sẽ đi thẳng xuyên qua đầm lầy.

### Chặng 3: Đỉnh Cao Không Gian (Local Search)
* **Thuật toán:** Hill Climbing (Leo dốc), Simulated Annealing (Luyện kim mô phỏng), Local Beam Search.
* **Môi trường:** Tận dụng "mùi hương thức ăn" (hàm heuristic khoảng cách) để di chuyển cục bộ.

### Chặng 4: Ẩn Số Vũ Trụ (Uncertainty)
* **Thuật toán:** Sensorless Search, Online Search (Thám hiểm có sương mù), AND-OR Search.
* **Cơ chế đặc biệt:**
  * **Sương mù vũ trụ (Fog of War):** Che phủ vùng chưa biết bằng màu đen bóng đêm (`rgba(0,0,0,0.95)`). Tác tử thám hiểm (Online Search) đi đến đâu sẽ mở sương mù đến đó.
  * **Băng trượt (Ice - ô số 5):** Đi vào ô băng có 50% cơ hội trượt thêm 1 ô theo hướng di chuyển (bất định). AND-OR Search sẽ tạo kế hoạch dự phòng (contingency plan).

### Chặng 5: Ràng Buộc Sinh Tồn (Constraint Satisfaction - CSP)
* **Thuật toán:** AC3, Backtracking Search, Min-Conflicts.
* **Cơ chế đặc biệt:** Tìm kiếm đường đi tối ưu thỏa mãn các ràng buộc (chiều dài đường đi = K).
  * Vẽ đường dẫn **Space Route Projection** nét đứt phát sáng (`rgba(56, 189, 248, 0.6)`) hiển thị sự co giãn và sửa lỗi đường đi thời gian thực.
  * Khởi tạo Min-Conflicts dạng cầu nối tuyến tính từ Start đến Goal để sửa lỗi nhanh.

### Chặng 6: Đối Kháng Vô Cực (Adversarial Search)
* **Thuật toán:** Minimax, Alpha-Beta Pruning, **Expectimax**.
* **Cơ chế đặc biệt:** Trận đấu rượt đuổi sinh tử giữa Phi hành gia (Astro) và Quái vật (Monster).
  * Quái vật đóng vai trò là nút MAX (muốn bắt Astro).
  * Trong Minimax/AlphaBeta: Quái vật giả định Astro đi tối ưu để chạy xa quái vật (Astro là MIN).
  * Trong Expectimax: Quái vật giả định Astro di chuyển ngẫu nhiên (Astro là CHANCE với xác suất chia đều cho các hướng đi hợp lệ).

## 4. Luật Lệ Kỹ Thuật Bất Di Bất Dịch
* Không làm hỏng bộ điều khiển thời gian (Play, Pause, Step, Speed).
* Đảm bảo chế độ Đua (Race Mode) hiển thị đầy đủ hiệu ứng sương mù (fogState) và đường dẫn nét đứt (beliefState).
* Mọi stats (bước chạy, ô duyệt, RAM, chiều dài đường đi) phải được hiển thị mượt mà trên bảng HUD lơ lửng của phi thuyền.
