# Hoa Quả Ngũ Hành

**Chơi ngay:** https://dvdung90-svg.github.io/hoa-qua-ngu-hanh/

| Thư mục | Nội dung |
|---|---|
| `game/js/data.js` | Nhân vật, quái, Boss, 60 màn. Sửa số ở đây để cân bằng |
| `game/js/battle.js` | Lõi Auto Battle, hàm thuần có seed, chạy được trên server Node.js |
| `game/js/logic.js` | Nâng cấp, trang bị, nhiệm vụ, cửa hàng, lưu game |
| `game/js/art.js` | Hình vẽ; khai báo tranh riêng trong `A.CUSTOM` |
| `game/js/fight.js`, `ui.js`, `sound.js` | Phát trận đấu, các màn hình, âm thanh |
| `android/` | Dự án Android Studio, tự lấy mã từ `game/` |

## Chơi thử trên máy tính
`node tools/chay-thu.js` rồi mở http://localhost:8123

## Kiểm tra sau khi sửa số
- `node tools/kiem-thu.js`: kiểm thử luật game
- `node tools/mo-phong.js 20`: tự chơi cả chiến dịch 20 lần, báo số lần thử mỗi màn

## Tạo file APK
Mở thư mục `android/` bằng Android Studio, đợi tải xong, chọn Build > Generate App Bundles or APKs > Generate APKs.
File nằm ở `android/app/build/outputs/apk/debug/app-debug.apk`.
Trước khi lên Google Play cần đổi `applicationId` theo tên của bạn và ký bản phát hành.

## Làm việc trên nhiều máy tính
Lần đầu trên máy mới: cài Git, Node.js và GitHub CLI, chạy `gh auth login`, rồi:

    gh repo clone dvdung90-svg/hoa-qua-ngu-hanh

Trước khi sửa, lấy bản mới nhất:

    git pull

Sau khi sửa (ví dụ `game/js/data.js`), chạy `node tools/kiem-thu.js`, rồi lưu và đẩy lên:

    git add -A
    git commit -m "Mô tả thay đổi"
    git push

Tiến trình chơi (cấp, nhân vật đã có) lưu riêng trên từng máy, không nằm trong kho này.

## Bản web
Mỗi lần `git push`, GitHub tự chạy kiểm thử rồi cập nhật trang web (file `.github/workflows/web.yml`).
Muốn tạm ngừng tự cập nhật web: đổi biến `WEB` của kho thành `off` (Settings > Secrets and variables > Actions > Variables).

Mang tiến trình chơi sang máy khác: Cài đặt > Mã tiến trình > Sao chép, rồi dán vào máy kia.
