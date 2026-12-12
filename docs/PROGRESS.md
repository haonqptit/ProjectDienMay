# Tiến độ

## Bản production 97a83dc

- Đã build image Linux amd64 ngoài VPS và kiểm thử image với dữ liệu production qua cổng loopback trước khi cập nhật container web. Bản đang chạy tại `http://165.101.46.86/`. PostgreSQL và các container của website BBHome được đối chiếu theo ID trước và sau khi cập nhật.
- Playwright qua địa chỉ công khai xác nhận trang chủ, hai hàng logo, 16 liên kết thương hiệu, banner mới, trang Aqua và Liên hệ. Healthcheck, tìm kiếm và sitemap đều trả HTTP 200. PostgreSQL vẫn có 109 sản phẩm và 16 thương hiệu.
- Bản trước được giữ tại tag `dienmayhuyhoang-web:rollback-before-97a83dc`. Banner Payload ID 1 dùng media ID 116 và ảnh trước đó vẫn ở media ID 2. Gói mã nguồn và image đã xác thực được lưu trong thư mục release `/opt/dienmayhuyhoang/releases/97a83dc`.

## Logo thương hiệu và chuyển động storefront

- Khối thương hiệu lấy tên và liên kết từ Payload, ưu tiên trường `logo` và dùng ảnh dự phòng tại [public/images/brands](../public/images/brands). Đã đối chiếu 14 ảnh với liên kết gốc trên `index.html` của Wget. CMS staging có 16 thương hiệu và chưa gắn logo. JBA và Phong Lan hiển thị tên.
- Hai hàng logo chạy ngược hướng bằng CSS transform. Hàng dừng khi rê chuột, nhận focus hoặc rời khung nhìn. Chế độ giảm chuyển động và nút tạm dừng cho phép cuộn thủ công. Các bản sao phục vụ vòng lặp được ẩn khỏi trình đọc màn hình và thứ tự Tab.
- [motion.css](../src/app/(frontend)/motion.css) dùng chung thời lượng và easing cho điều hướng, CTA, thẻ, gallery và danh sách. IntersectionObserver kích hoạt hiệu ứng một lần ở các khối dưới màn hình. Gallery dùng dialog gốc và giữ liên kết ảnh gốc. Bộ lọc mobile dùng điều khiển HTML gốc để tránh dịch bố cục khi hydrate.
- Lint, typecheck, production build, hai test trích xuất, test tích hợp CMS và chín test Playwright đều đạt. Ảnh của 14 tuyến ở các bề rộng 1920, 1440, 1280, 768 và 390 px nằm tại `artifacts/storefront/motion`. Kiểm thử HTTP đối chiếu 176 URL công khai và 176 alias Wget.
- Một lượt Chromium cục bộ sau khi làm ấm server ghi nhận LCP trang chủ khoảng 0,82 giây ở 1440 px và 0,63 giây ở 390 px. CLS trang danh sách tại 390 px khoảng 0,0001. Đã mở trang Aqua từ logo trên trang chủ khi tắt JavaScript. CMS thử nghiệm chưa có bộ ảnh nhiều góc để kiểm thử đổi thumbnail với dữ liệu thật.
- Đã build lại image Docker và chạy bản storefront mới trên staging cục bộ tại `http://127.0.0.1:3103`. Healthcheck đạt. Playwright xác nhận hai hàng logo, đủ 16 liên kết, banner mới và các trang Aqua, Liên hệ.

## Hero và danh mục trang chủ

- Hero trang chủ dùng ảnh lifestyle minh họa tạo bằng công cụ ImageGen tích hợp và lưu dưới dạng WebP tại [public/images/home/appliance-lifestyle.webp](../public/images/home/appliance-lifestyle.webp).
- Bốn thẻ mặc định gồm tủ lạnh, máy giặt, điều hòa và gia dụng nổi bật. Thẻ gia dụng mở danh mục nồi cơm điện và hiển thị tên danh mục để người dùng biết đích. Khi biên tập viên chọn danh mục trong Homepage, trang lấy tối đa bốn mục theo cấu hình đó rồi bổ sung từ danh mục mặc định.
- Ảnh thẻ ưu tiên ảnh danh mục và ảnh sản phẩm Payload. Khi thiếu cả hai, thẻ dùng biểu tượng để giữ bố cục. Ảnh hero có TV mang tính minh họa cho không gian sống.
- Production build, lint, typecheck và cả 5 bài Playwright đã đạt. Hero cao 740 px tại bề rộng 1440 px và 680 px tại 1280 px. Ảnh chụp đủ bốn bề rộng nằm trong `artifacts/homepage`.

<details>
<summary>Prompt ảnh hero</summary>

Create one original premium appliance retailer homepage hero PHOTOGRAPH, widescreen 3:2 landscape. This is the right-hand artwork for a Vietnamese electronics retailer, entirely original, no reference brand identity. A believable contemporary home atelier at morning, light gray-white seamless plaster walls, satin pale concrete floor, a hint of natural ash wood and softly lit window at the far right. Art direction soft cool daylight with subtle blue-gray shadows, restrained high-end architecture magazine photography, rich realistic details, commercial product clarity. Stage a graphite brushed-steel French-door refrigerator as the tallest anchor on the left-middle of the picture; a front-loading steel washer whose whole circular door is visible in front and to its right; a wall mounted slim white air conditioner clearly visible above; a thin unbranded television on the right wall displaying an abstract blue landscape; a compact charcoal rice cooker on the low light-oak cabinet beneath it. Each appliance recognizably distinct, beautifully proportioned, no duplicates. The group sits comfortably inside the central 77% width and height, ample margin around all appliances including the mounted air conditioner, clear floor space below for visual balance. Calm and bright edge on the left 12% so image can blend into an off-white webpage. No people, no writing or characters, no logos or brand marks, no numbers, no labels, no watermarks, no user interface, no posters. Realistic photograph, restrained palette, subtle depth versus white cutouts.

</details>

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
- Đo tài nguyên và Core Web Vitals tại staging/VPS với tải thực tế. Chọn cấu hình mail trước khi bật khôi phục mật khẩu.
- Kết nối tên miền và HTTPS khi có yêu cầu chuyển DNS. Bản production hiện phục vụ theo địa chỉ IP của VPS.
