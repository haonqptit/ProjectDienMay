# Điện máy Huy Hoàng

Ứng dụng Next.js và Payload CMS dùng PostgreSQL. Tài liệu nguồn bắt đầu ở [kiểm kê](docs/LEGACY_WEBSITE_AUDIT.md), [báo cáo dữ liệu](docs/DATA_MIGRATION_REPORT.md), [kế hoạch](docs/PROJECT_PLAN.md) và [tiến độ](docs/PROGRESS.md).

## Chạy local

Cần Node 24.22.3 trở lên trong nhánh 24, pnpm 10.34.5 và Docker Compose. Sao chép `.env.example` thành `.env`, tạo giá trị dài ngẫu nhiên cho `PAYLOAD_SECRET` và `POSTGRES_PASSWORD`, rồi cập nhật mật khẩu tương ứng trong `DATABASE_URL`.

```powershell
pnpm install --frozen-lockfile
docker compose -f docker-compose.dev.yml up -d --wait
pnpm migrate
pnpm dev
```

Website ở http://localhost:3000 và CMS ở http://localhost:3000/admin. Tài khoản đầu tiên được tạo từ màn hình setup ở local.

Có thể sử dụng PostgreSQL 17 cài trực tiếp khi Docker chưa sẵn sàng. Tạo database riêng và cấu hình `DATABASE_URL` tương ứng trước khi chạy migration. Xem [tiến độ](docs/PROGRESS.md) để dùng lại database đã chuẩn bị trên máy này.

## Kiểm kê và nạp dữ liệu

```powershell
pnpm audit:mirror --mirror 'D:\Clone_DienMayHuyHoang'
pnpm extract --mirror 'D:\Clone_DienMayHuyHoang' --dry-run
pnpm extract --mirror 'D:\Clone_DienMayHuyHoang'
pnpm import:legacy --mirror 'D:\Clone_DienMayHuyHoang' --dry-run
pnpm import:legacy --mirror 'D:\Clone_DienMayHuyHoang'
```

Extraction chỉ đọc mirror và viết JSON vào `data/processed`. Import dry-run kiểm tra cấu trúc record và mã băm của media qua đường dẫn local. Import thật tạo record chưa có trong CMS và giữ record đã chỉnh. Chạy import theo một tiến trình cho mỗi database. Các file ảnh được lưu vào thư mục media, lấy từ bản Wget gốc. Hãy duyệt quyền sử dụng nội dung trước khi công bố.

Repo chứa `data/processed/url-map.json` để phục vụ redirect. Chạy `pnpm extract` từ bản mirror cục bộ để tạo lại các JSON kiểm kê và nhập dữ liệu còn lại.

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm test:http --base http://localhost:3000
pnpm build
pnpm audit --prod
```

Xem thêm [hướng dẫn quản trị](docs/ADMIN_USER_GUIDE.md) và [triển khai](docs/DEPLOYMENT.md).
