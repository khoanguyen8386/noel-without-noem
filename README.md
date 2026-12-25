# 🎄 Interactive 16-Bit Christmas Gift Web App (Vietnamese)

Ứng dụng web tặng quà Giáng Sinh phong cách **16-bit pixel art** ngọt ngào, chạy mượt trên **iPhone (iOS Safari), Android Chrome, iPad/Tablet (dọc & ngang) và Desktop**, không cần backend và sẵn sàng deploy tĩnh lên **Vercel / GitHub Pages / Netlify**.

## ✨ Các tính năng nổi bật
- **Lâu đài tuyết pixel trắng** ("Lâu Đài Tuyết") kèm 4 chú người tuyết đội mũ đỏ/xanh và nền hồng chấm bi pixel.
- **Tuyết rơi toàn màn hình** với bông tuyết pixel đối xứng hồng nhạt & trắng sữa, tự điều chỉnh số lượng hạt theo thiết bị.
- **Gió thì thầm ngẫu nhiên** mỗi 14–24 giây (tự tạm dừng khi đang đếm ngược chụp Photobooth):
  - *Cơn gió giá tuyết:* `"anh iu Min Chou nhiều lắm"`
  - *Cơn gió nóng iu thương:* `"em mãi là cục cưng của a, đừng giận a nữa nhé."`
- **Cún Shiba Inu Chatbot tương tác** ("Cún") với hiệu ứng pixel từng khung hình, chạm vào Cún nhảy vui + thả tim + tiếng *"gâu!"* 8-bit, mini-chat 4 câu hỏi nhanh và nút thu gọn.
- **Hành trình mở quà 5 bước đa giác quan:** Chào mừng → Bão tuyết ập tới → Thổi micro (có nút nhấn giữ dự phòng) → Xoa ấm làm tan hộp kẹo đường → Pháo hoa tuyết & Lá thư tình đánh máy.
- **Photobooth Giáng Sinh & Chụp đôi từ xa (Remote Couple Mode):**
  - 3 bộ lọc sáng da (*Snowy Milk*, *Cream Pastel*, *Original Bright*)
  - Bố cục `1x4` (Life4Cuts) hoặc lưới `2x2`
  - 4 khung Noel pixel dễ thương + tải ảnh PNG (hỗ trợ nhấn giữ lưu ảnh trên iOS)
  - Ghép ảnh PNG tách nền của người ấy ngay trên camera (kéo thả, phóng to/thu nhỏ, lật ngang, chỉnh độ rõ)
- **Bốc thăm trúng thưởng Noel:** 3 hộp quà có xáo trộn, xuất **Phiếu quà PNG** kèm con dấu *"Đã xác nhận vô điều kiện ✓"* và nút mở nốt 2 hộp còn lại cực ngọt!
- **Khám phá Lâu đài Tuyết ("Bên Trong Lâu Đài Tuyết"):** Cổng vòm vàng tương tác ngay trên lâu đài pixel dẫn vào hành lang 8 ảnh kỷ niệm (vuốt trái/phải, mũi tên, phím ←/→) và **phòng bí mật cuối lâu đài** hé lộ lời hứa hẹn Tết Nha Trang kèm pháo hoa biển pixel & xuất **Vé Hẹn Tết PNG**.

## 📂 Cấu trúc thư mục
Tất cả cấu hình nằm gọn trong một file duy nhất:
- `src/config/giftConfig.js` — Tên người nhận/gửi, lá thư, lời thoại Cún, 2 câu gió thì thầm, âm thanh, ảnh người ấy, 8 ảnh kỷ niệm lâu đài & 3 phần thưởng.
- `assets/images/castle/memory-1.jpg` .. `memory-8.jpg` — 8 ảnh kỷ niệm hiển thị trong hành lang Lâu Đài Tuyết.
- `assets/images/partner-cutout.png` — Ảnh PNG tách nền của người gửi dùng trong chế độ chụp đôi từ xa.
- `assets/audio/` — Thư mục chứa `voice-note.mp3` (lời nhắn thoại) và tùy chọn `christmas-8bit-bgm.mp3`.

## 🛠️ Cách chỉnh sửa nhanh
1. Mở `src/config/giftConfig.js` để đổi:
   - `recipientName`, `senderName`, `letterTitle`, `letterBody`
   - `mascot.quotes` & `mascot.quickReplies`
   - `windWhispers.frostWind.text` & `windWhispers.warmWind.text`
   - `audio` (đường dẫn nhạc nền, file ghi âm, phụ đề lời nhắn thoại, mức hạ nhạc nền khi phát giọng nói)
   - `prizes` (3 phần thưởng)
2. Thay ảnh tách nền người ấy bằng cách ghi đè file `assets/images/partner-cutout.png` (nên dùng PNG nền trong suốt). Nếu chưa có hoặc xóa file, app sẽ tự động dùng nhân vật pixel dễ thương cầm nửa trái tim.

## 🎙️ Lời nhắn thoại cá nhân & Nhạc nền 8-Bit (`assets/audio/`)
Ứng dụng tích hợp bộ trộn âm thanh **3 kênh Web Audio API** (`bgmGain`, `voiceGain`, `sfxGain`) tự động hạ nhỏ nhạc nền (`0.38 → 0.10` trong `0.6s`) khi lời nhắn thoại cất lên và nâng lại nhẹ nhàng (`1.0s`) khi kết thúc:

- **Ghi âm lời nhắn (`assets/audio/voice-note.mp3`):**
  - Định dạng khuyến nghị: **MP3 / AAC (`.mp3`)**, tần số lấy mẫu **`44.1kHz`**, âm lượng chuẩn hóa (`-16 LUFS` để giọng nói rõ ràng, ấm áp trên loa điện thoại).
  - Sau khi thu âm (hoặc chuyển đổi bằng `ffmpeg -i input.m4a -af "highpass=f=75,loudnorm=I=-16:TP=-1.5:LRA=11" -ar 44100 -ac 1 -codec:a libmp3lame -b:a 192k assets/audio/voice-note.mp3`), chỉ cần đặt file vào `assets/audio/voice-note.mp3`.
  - Đổi phụ đề hiển thị dưới máy cassette ngay trong `giftConfig.audio.voiceSubtitle`.
  - Nếu chưa đặt file `voice-note.mp3`, giao diện vẫn hiển thị khung phụ đề cùng thông báo thân thiện mà không gây lỗi crash.
- **Nhạc nền Giáng Sinh 8-bit tùy chọn (`assets/audio/christmas-8bit-bgm.mp3`):**
  - Nếu đặt file `christmas-8bit-bgm.mp3` vào `assets/audio/`, app sẽ tự phát lặp lại mượt mà (loop).
  - Nếu bỏ trống, app tự động phát **liên khúc Chiptune 8-bit** (*Jingle Bells* & *We Wish You a Merry Christmas*) kèm bass tam giác được tổng hợp trực tiếp bằng Web Audio API.

## 🚀 Chạy thử trên máy tính
Do dùng Native ES Modules (`type="module"`), hãy chạy qua local server thay vì mở trực tiếp `file://`:

```bash
# Cách 1: Python
python -m http.server 8123

# Cách 2: Vite (không cần cấu hình)
npx vite
```

Sau đó mở trình duyệt tại `http://localhost:8123`.

## 🌐 Triển khai HTTPS (Bắt buộc để dùng Camera & Micro trên điện thoại)
iOS Safari và Android Chrome yêu cầu **HTTPS** để cấp quyền Camera (Photobooth) và Micro (Thổi tuyết).
- **Vercel:** Kéo thả thư mục vào [vercel.com/new](https://vercel.com/new) hoặc push GitHub rồi import repo (Framework preset: *Other*, không cần Build Command).
- **GitHub Pages:** Push toàn bộ file lên repo → `Settings` → `Pages` → Deploy from branch `main` (`/` root).
- **Netlify:** Kéo thả thư mục vào [app.netlify.com/drop](https://app.netlify.com/drop).

> 💡 Ngay cả khi không bật camera/micro, người nhận vẫn trải nghiệm trọn vẹn 100% bằng nút **Nhấn giữ để thổi hộ** và **Tải ảnh từ thư viện**!
