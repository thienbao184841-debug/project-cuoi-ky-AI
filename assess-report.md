# Giao diện mẫu hiện có

Source đã tìm: `Project/sống dai thành huyền thoại/giaodienmau.html`

Đây là mẫu quy chuẩn mockup cần theo. Cần so sánh theo hai chiều: (a) màu sắc/typography, (b) layout/các block UI.

## Màu sắc/typography (cần match)
- Font: `Orbitron` (tiêu đề, labels) + `Share Tech Mono` (body, log, controls)
- Nền: `#050a14`, panel: `#0a1628`, panel2: `#0d1e38`
- Viền: `#1a3a6e`, `#2a5aae`
- Màu nhấn: cyan `#00d4ff`, tím `#7c3aed`, xanh lá `#10b981`
- Cảnh báo: vàng `#f59e0b`, đỏ `#ef4444`
- Text chính: `#c8e6ff`, phụ: `#6b9ed4`
- HUD: `#00ff88`

Các biến hiện trong `App.css` đã gần đúng hướng này, nhưng cần kiểm tra sát từng khu vực UI.

## Layout chính cần match
- Top HUD bar: gradient dark, title STARPATH AI, subtitle PATHFINDING NAVIGATION SYSTEM, status pill
- Sidebar bên trái: ALGORITHM list + Controls + Speed + Stats + Legend
- Khu vực chính bên phải: Canvas + Log
- Các block đều có style HUD dark panel, border viền accent

## Mâu thuẫn với plan hiện tại
Plan gốc đề xuất:
- Tailwind CSS
- 2 mode: SOLO / SHOWDOWN
- 9 algorithms + 5 maps
- Component tách: ModeSelect, SoloView, ShowdownView, MapCanvas, ControlPanel...

Nhưng hiện project thực tế là:
- CSS thuần, không dùng Tailwind
- Chỉ 1 mode canvas đơn, không có SOLO/SHOWDOWN
- Chỉ 3 algorithms (BFS/DFS/IDS), hardcoded trong App.tsx + game.ts
- 3 map đơn giản, không có chapter/terrain
- Monolith 1 file App.tsx

## Kết luận
Hiện tại **không thể apply plan gốc "fast enough" mà không gây xung đột lớn với UI mẫu đã có** nếu chỉ tập trung vào lỗi runtime.

Hướng khả thi hơn: dùng `giaodienmau.html` làm **style source of truth**, refactor App.tsx/App.css theo từng khối trong mẫu, rồi tính năng mới thêm sau.

