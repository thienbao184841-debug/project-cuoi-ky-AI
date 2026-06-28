# 🌌 STARPATH AI — PROJECT SOUL

File này là **"linh hồn"** của dự án. Mọi bản AI nâng cấp sau này ĐỀU PHẢI đọc file này và đối chiếu với `.codegraph` trước khi thực hiện bất kỳ thay đổi nào để đảm bảo không đi lệch khỏi tầm nhìn cốt lõi.

## 1. Core Vision (Tầm nhìn cốt lõi)
**Starpath AI** không chỉ là một ứng dụng trực quan hóa thuật toán khô khan, nó là một **Trò chơi giả lập Không gian (Space Simulation Game)**.
Người dùng đóng vai trò là một Phi hành gia bị lạc trong không gian, cần sử dụng các thuật toán AI (từ cơ bản đến nâng cao) để dò tìm đường về Trạm Không Gian, né tránh các chướng ngại vật (Thiên thạch, lỗ đen...).

## 2. UI/UX Taste (Phong cách Thiết kế)
- **Premium & Glossy:** Không sử dụng các thiết kế phẳng nhàm chán. Mọi panel, nút bấm phải có độ nổi, viền sáng (glow/neon) và hiệu ứng kính mờ (Glassmorphism).
- **Typography:** 
  - Tiêu đề (Headers/Titles): Sử dụng font **Outfit** (tròn trịa, hiện đại, dày).
  - Nội dung/Số liệu: Sử dụng font **Inter** (sạch, rõ ràng).
  - Code/Thuật toán: Sử dụng font **Fira Code** (monospace).
- **Colors:** Tone màu chủ đạo là Không gian sâu thẳm: Midnight Blue (`#020617`, `#0f172a`), điểm nhấn (Accent) bằng màu Cyan neon (`#38bdf8`), Xanh lá huỳnh quang (`#4ade80`), Tím (`#818cf8`).
- **Micro-interactions:** Các thẻ bài (Cards), nút bấm (Buttons) phải có hiệu ứng nảy (transform scale) và phát sáng khi đưa chuột qua (hover).

## 3. Game Architecture (Kiến trúc 6 Chặng)
Trò chơi được chia thành 6 Chặng (Chapters). Mỗi chặng mang một nhóm thuật toán chuyên biệt. Người chơi vào Chặng, sau đó mới tự do vẽ (edit) bản đồ (Map).

| Chặng | Tên Chặng (Theme) | Nhóm Thuật Toán | Các thuật toán cụ thể |
|---|---|---|---|
| **Chặng 1** | Bóng Đêm Vô Tận | Uninformed Search (Tìm kiếm mù) | BFS, DFS, IDS |
| **Chặng 2** | Ánh Sáng Dẫn Lối | Informed Search (Heuristic) | UCS (TBD), Greedy, A* |
| **Chặng 3** | Đỉnh Cao Không Gian | Local Search | Hill Climbing, Local Beam, Simulated Annealing (Sắp ra mắt) |
| **Chặng 4** | Ẩn Số Vũ Trụ | Uncertainty (Bất định) | Sensorless, Online Search, AND-OR Search (Sắp ra mắt) |
| **Chặng 5** | Ràng Buộc Sinh Tồn | Constraint Satisfaction | AC3, Backtracking, Min-Conflicts (Sắp ra mắt) |
| **Chặng 6** | Đối Kháng Vô Cực | Adversarial Search | Minimax, Alpha-Beta, Expectimax (Sắp ra mắt) |

## 4. Code Structure Guidelines
- **`App.tsx`:** Quản lý State chính và Screen Routing (`menu` ➔ `chapters` ➔ `game`). Ở các bản cập nhật tương lai, cần cân nhắc tách component.
- **`game.ts`:** Nơi định nghĩa các Type cốt lõi (`Grid`, `Cell`, `AlgoType`) và các hằng số. Thuật toán hiện tại đang chạy Generator qua `createStepFn` bên trong `App.tsx` để dễ thao tác với React State.
- **Canvas API:** Render lưới (grid), phi hành gia, trạm mục tiêu và các hiệu ứng trực quan.

## 5. Luật Lệ Bất Di Bất Dịch
- **KHÔNG** làm hỏng các tính năng cốt lõi đang chạy (Play, Pause, Step, Tốc độ).
- **LUÔN LUÔN** giữ phong cách thiết kế UI bóng bẩy. Nếu thêm một nút mới, nó phải đẹp!
- Mọi chỉnh sửa về UI/UX phải được làm cẩn thận để không phá vỡ tính responsive cơ bản của canvas.
