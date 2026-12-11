# Triển khai và khôi phục

## Staging trên loopback

Sao chép cấu hình vào một file môi trường staging riêng. Đặt `DATABASE_URL` trỏ tới `postgres:5432`, `SITE_HOST=localhost`, `SITE_URL=http://127.0.0.1:3100` và mật khẩu độc lập với production. Các lệnh dưới đây chạy với project riêng để tách database và media.

```sh
docker compose --env-file .env.staging -p huyhoang-staging -f docker-compose.yml -f docker-compose.staging.yml run --rm migrate
docker compose --env-file .env.staging -p huyhoang-staging -f docker-compose.yml -f docker-compose.staging.yml up -d --build app
```

Mở `http://127.0.0.1:3100/admin` để tạo tài khoản đầu tiên trong staging. Cấu hình override dùng loopback, để Caddy ngoài profile mặc định và cho phép cookie trên HTTP local.

## Staging riêng trên Linux

1. Chuẩn bị PostgreSQL và media trên các volume bền vững. Tạo `.env` từ `.env.example` với quyền đọc giới hạn, thêm `SITE_HOST`, đặt `SITE_URL=https://<tên-miền-staging>` và sửa `DATABASE_URL` để kết nối máy chủ `postgres:5432`. Tạo hai bí mật độc lập đủ mạnh. Dùng URL encode nếu mật khẩu có ký tự dành riêng.
2. Build trên máy riêng nếu VPS ít tài nguyên. Chạy `docker compose build app migrate`. Có thể đặt `APP_IMAGE` thành image từ registry của dự án sau khi đã chuyển image bằng kênh được phép.
3. Chạy `docker compose up -d --wait postgres`, sau đó `docker compose run --rm migrate`. Chạy `docker compose up -d app` trong mạng riêng. Thiết lập tài khoản đầu tiên qua đường hầm SSH hoặc bind cổng loopback tạm thời trong cấu hình staging. Thực hiện trước khi bật Caddy.
4. Đưa dữ liệu đã duyệt vào bằng bản sao lưu từ môi trường chuẩn bị, hoặc dùng container tooling gắn mirror ở chế độ chỉ đọc và volume media chung. Chạy import dry-run trước lần nạp đầu. Cấp quyền sở hữu volume cho UID của ứng dụng nếu volume được tạo ngoài Compose.
5. Sau khi thông qua staging và được phép mở trang, chạy `docker compose up -d caddy`. Caddy tự phát hành và gia hạn chứng thư Let's Encrypt. Giữ cấu hình và dữ liệu ACME qua mỗi lần đổi container. Không mở cổng PostgreSQL ra Internet.
6. Xác minh `/api/health`, `/admin`, `/sitemap.xml`, sản phẩm có giá số và giá liên hệ, tìm kiếm, ảnh, form và các chuyển hướng trước khi đưa người dùng vào.

## Sao lưu và phục hồi

- Lên lịch cửa sổ bảo trì ngắn, chặn lưu CMS và form trong khi chụp PostgreSQL cùng media để tránh lệch dữ liệu.
- Chạy `sh scripts/backup/backup.sh /đường-dẫn-bản-sao-độc-lập`. Sao lưu vào volume riêng hoặc chuyển thư mục backup đã xác thực SHA-256 sang nơi lưu trữ độc lập. Mã hóa tại nơi lưu trữ và hạn chế quyền đọc vì database có thể chứa thông tin tư vấn.
- Kiểm tra phục hồi trên Compose project mới bằng cách đặt `COMPOSE_PROJECT_NAME` khác rồi chạy `sh scripts/backup/restore.sh /đường-dẫn/bản-sao --into-empty-stack`. Script từ chối database và thư mục media đã có dữ liệu. Xác minh thử trên staging trước khi dùng trong sự cố thật.
- Nếu hỏng giữa hai bước phục hồi, điều tra lỗi và tiếp tục trong một stack trống riêng. Giữ lại bản backup ban đầu.

## Trước khi chuyển production

- Có xác nhận của chủ website về nội dung, ảnh, giá, chính sách và thông tin liên hệ.
- Có backup đã thử phục hồi, tài khoản Super Admin đã khởi tạo, kiểm thử phân quyền Editor và kiểm tra cookie an toàn.
- Cấu hình email gửi khôi phục mật khẩu trước khi bật tính năng đó cho đội vận hành. Môi trường local chưa cấu hình mail.
- Xác minh quy mô dữ liệu, thời gian build, dung lượng media, nhật ký và tài nguyên VPS dưới tải thực tế.
- Có quyền quản lý DNS và phương án quay lại. Bản chuyển DNS chỉ thực hiện khi người dùng cho phép.
