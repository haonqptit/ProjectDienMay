# Kế hoạch triển khai

1. Kiểm kê toàn bộ mirror, cố định cách nhận diện template và tạo danh sách URL từ metadata.
2. Tách nội dung bằng Cheerio, xác thực ảnh bằng Sharp, đối chiếu trùng lặp và trường thiếu. Giữ file nguồn và mã băm để truy vết.
3. Tạo Payload CMS trong Next.js, tạo migration cho PostgreSQL và kiểm thử import hai lần trên database riêng. Áp dụng phân quyền Super Admin và Editor.
4. Dựng website catalog và tư vấn bằng dữ liệu CMS. Giữ URL cũ và kiểm tra bằng các tuyến sản phẩm, thương hiệu, danh mục, tìm kiếm, tin, chính sách và liên hệ.
5. Kiểm tra quyền, URL, SEO, form, lint, typecheck, build và dependency. Đối chiếu dữ liệu cần biên tập với chủ website trước staging.
6. Đóng gói Docker Compose, kiểm tra backup/restore, ghi runbook staging và checklist chuyển đổi.

Next.js App Router, Payload PostgreSQL adapter và Lexical theo dải tương thích chính thức. Môi trường local dùng PostgreSQL tách riêng, cổng loopback 55432. [Payload installation](https://payloadcms.com/docs/getting-started/installation) · [Payload PostgreSQL](https://payloadcms.com/docs/database/postgres) · [Next.js installation](https://nextjs.org/docs/app/getting-started/installation)
