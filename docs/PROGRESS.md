# Tiến độ

- Trang Liên hệ có Google Maps cho vị trí cửa hàng và nút chỉ đường. Địa chỉ ở chân trang cũng mở địa điểm này.

## Thiết kế lại storefront

- Thiết kế lại toàn bộ frontend công khai với Inter có hỗ trợ tiếng Việt, thanh điều hướng sticky, mega menu, danh mục trực quan, thẻ sản phẩm và điều hướng nhanh trên mobile. Dùng ảnh sản phẩm, banner và dữ liệu thật từ Payload.
- Bổ sung bố cục danh mục/tìm kiếm, phân trang theo số, gallery, khung tư vấn, trang tin, chính sách và các trạng thái tải/rỗng/lỗi. Các tuyến SEO và bộ lọc tiếp tục dùng logic cũ. Không có migration hoặc cập nhật dữ liệu phục vụ lần thiết kế lại.
- Tham khảo cách phân cấp thị giác, điều hướng danh mục và trình bày sản phẩm từ [Onsus](https://onsusnextjs.vercel.app/), [Harri](https://themepure.net/product/harri-electronics-ecommerce-react-next-js-template-admin-panel/), [Shofy](https://shofy-next-js-preview.netlify.app/), [Best Buy](https://www.bestbuy.com/), [Samsung](https://www.samsung.com/vn/), [Điện Máy Xanh](https://www.dienmayxanh.com/danh-muc-nhom-hang/) và [Nguyễn Kim](https://www.nguyenkim.com/chuong-trinh-khuyen-mai-dat-hang-online-nhan-ngay-uu-dai-NKTM6835.b).
- Kiểm tra trực quan theo các mức 1440, 1280, 768 và 390 px bằng Playwright. Ảnh chụp nằm trong `artifacts/storefront`. Chạy lại bằng `pnpm test:ui` khi storefront đang chạy ở `http://127.0.0.1:3105` hoặc đặt `STOREFRONT_URL` theo cổng preview.

## Hoàn thành

- Kiểm kê mirror chỉ đọc tại `D:\Clone_DienMayHuyHoang`. Đã xác định 176 trang và phân biệt 18 font WOFF2 mang tên HTML. [Kiểm kê](LEGACY_WEBSITE_AUDIT.md)
- Hoàn thành bộ trích xuất TypeScript/Cheerio, dữ liệu JSON và danh sách URL. Đã xác nhận 109 sản phẩm, 18 danh mục, 16 thương hiệu, 5 bài tin, 5 trang nội dung, 1 trang dịch vụ, 1 banner và 1 chương trình khuyến mãi. [Báo cáo dữ liệu](DATA_MIGRATION_REPORT.md)
- Tích hợp Next.js, Payload CMS tiếng Việt, PostgreSQL và migrations, nhập dữ liệu thành công trên database mới. Chạy lại import giữ nguyên dữ liệu đã nạp. 115 bản ghi media sử dụng trong CMS.
- Dựng storefront, danh mục, thương hiệu, sản phẩm, tin, chính sách, sửa chữa, tìm kiếm, lọc, phân trang, form và chuyển hướng. Kiểm tra 352 lượt URL gốc và alias, phân quyền và form.
- Đã build image Linux cuối, xác thực Caddyfile và chạy Compose staging trên loopback. Đã dùng hai script shell để sao lưu và phục hồi PostgreSQL cùng 230 tệp ảnh trên hai Compose project riêng. [Báo cáo kiểm thử](TEST_REPORT.md)

## Môi trường làm việc hiện tại

Compose staging chạy ở `http://127.0.0.1:3103` với cấu hình riêng được giữ trong `.tools/qa-compose.env`. PostgreSQL staging dùng volume riêng và không mở cổng ra ngoài Compose. Tài khoản quản trị đầu tiên có thể tạo tại `/admin` trên loopback.

Lần build Docker từng dừng vì ổ C: hết dung lượng. Đã tiếp tục kiểm thử trên PostgreSQL 17.12 native ở loopback 55433, rồi khởi động lại Docker và build thành công. Node 24, database native và media thử nghiệm ở `.tools` được loại khỏi Git. `.env` local trỏ tới database native, còn cấu hình Docker dev ban đầu nằm ở `.tools/docker-local.env`.

## Còn mở

- Duyệt giá, quyền sử dụng ảnh và bài viết, bổ sung mô tả/thông số/bảo hành, xác nhận nội dung sửa chữa và chính sách đổi trả.
- Kiểm thử hình ảnh trên trình duyệt, đo tài nguyên và Core Web Vitals tại staging. Chọn cấu hình mail trước khi bật khôi phục mật khẩu.
- Chuẩn bị chuyển production theo tài liệu sau khi được ủy quyền. DNS, hosting cũ và website thật chưa được thay đổi.
