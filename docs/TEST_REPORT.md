# Báo cáo kiểm thử

## Kiểm thử thiết kế storefront

`pnpm test:ui` chụp trang chủ, danh mục, phân loại, thương hiệu, ưu đãi, sản phẩm, tìm kiếm, trang rỗng, tin tức, bài viết, chính sách, sửa chữa, liên hệ và 404 tại 1440, 1280, 768 và 390 px. Bộ kiểm tra xác nhận trạng thái HTTP, tràn ngang, ảnh sản phẩm, liên kết ảnh của sản phẩm liên quan, mega menu bằng bàn phím, tìm kiếm, lọc giá liên hệ và phân trang.

Ảnh ở `artifacts/storefront`, theo thư mục bề rộng. Chạy `pnpm exec playwright install chromium --only-shell` để cài browser. Đặt `STOREFRONT_URL` theo địa chỉ preview khi chạy `pnpm test:ui`. Build standalone Windows có cấu hình trace hai thư viện DLL đi cùng Sharp. Đã dùng bản build này cho kiểm thử storefront.

Kết quả lần cuối đạt cả 5 bài Playwright với 64 ảnh. Đã kiểm tra riêng 176 URL và 176 chuyển hướng Wget trên cùng build. Lint, typecheck, unit test, kiểm thử phân quyền PostgreSQL và production build đều đạt. Dữ liệu hiện tại chưa có gallery sản phẩm nhiều ảnh để thử đổi thumbnail bằng bản ghi thật.

| Kiểm tra | Kết quả |
| --- | --- |
| Kiểm kê và extraction dry-run | 176 trang, 462 tệp, 0 lỗi xử lý |
| Lint, typecheck và build Windows | Đều đạt trên mã Next.js/Payload cuối |
| Unit test | Giá liên hệ, giá số 0 và thiếu dữ liệu được giữ riêng. URL Wget query và tiếng Việt được chuẩn hóa |
| Migration | Hai migration Payload chạy thành công trên PostgreSQL 17 |
| Import mới và chạy lại | Lần đầu tạo 109 sản phẩm, 18 danh mục, 16 thương hiệu, 5 bài tin và 115 media được nội dung sử dụng. Lần chạy lại không tạo bản ghi trùng |
| Quyền | Guest không đọc được draft hoặc Contacts. Editor đọc và xuất bản draft, không sửa Theme hoặc tạo Super Admin. Kiểm tra slug trùng giữa hai collection |
| HTTP | 176 URL gốc trả 200, 176 alias Wget trả 301 đúng đích, URL không tồn tại trả 404 |
| Form tư vấn | Form HTML hoạt động không cần JavaScript, dữ liệu sai bị từ chối, 4 yêu cầu hợp lệ và lần thứ năm bị giới hạn. Bản ghi thử đã được dọn |
| Media | Logo, ảnh hero và ảnh sản phẩm trả đúng kiểu ảnh qua tuyến tối ưu |
| Sao lưu và phục hồi | PostgreSQL custom dump phục hồi sang database riêng với 109 sản phẩm, 5 bài viết, 109 quan hệ Flash sale và 115 bản ghi media. 230 tệp media khớp SHA-256 sau khi phục hồi |
| Dependency audit | 0 mức high hoặc critical. Còn 4 cảnh báo moderate trong esbuild qua Drizzle CLI và css-what qua Cheerio |
| Docker | Image Linux cuối build thành công, Caddyfile hợp lệ và app cùng PostgreSQL healthy tại Compose staging trên loopback |
| Backup/restore trên Compose | Hai script chạy thành công qua hai project độc lập. Database phục hồi đủ 109 sản phẩm, 5 bài, 109 quan hệ Flash sale, 115 bản ghi media và 230 tệp media |

Các lệnh có thể chạy lại gồm `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`, `pnpm test:http --base http://127.0.0.1:3103`, `pnpm build`, `pnpm audit --prod`, `docker build --target runtime` và `docker compose config --quiet`. Kiểm thử sao lưu đã chạy cả với công cụ PostgreSQL native trên Windows và hai script shell dùng Compose.

Cần thêm kiểm thử trực quan trên trình duyệt, đo tải/Core Web Vitals trên môi trường staging, và xác nhận mail khôi phục mật khẩu sau khi chọn cấu hình SMTP được phép.
