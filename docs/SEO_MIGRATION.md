# Di trú SEO

- [URL inventory](../data/processed/url-map.json) ghi 176 đường dẫn đã lưu với tệp gốc, loại trang và URL đích. Tất cả đường dẫn công khai được giữ dạng slug theo metadata `og:url`, kể cả đường dẫn `/chinh`.
- Các tên file Wget `*.html` và `*@p=*.html` được chuyển 301 về URL public. `?p=0` và `?p=1` cùng trỏ ngữ nghĩa trang đầu. Trang hiện tại đọc số trang theo truy vấn `p`. Thứ tự và phân nhóm bản mới có thể làm thay đổi sản phẩm trên mỗi trang.
- Slug nội dung được kiểm tra giữa các collection công khai và các đường dẫn dành riêng. Khi thay slug đã xuất bản, thêm Redirects để trả 301.
- Canonical, Open Graph, Twitter và sitemap dùng `SITE_URL`. Sitemap chỉ lấy slug đã xuất bản và không liệt kê bộ lọc hoặc alias. Robots chặn khu vực admin, API và trang tìm kiếm.
- Breadcrumb JSON-LD dựng từ quan hệ trong CMS. Product JSON-LD chỉ xuất khi có giá số và ảnh. LocalBusiness dùng thông tin đã di trú trong CMS.
- Một URL bài tin và một ảnh chưa có tệp trong mirror. Giữ khả năng trả 404 và trường ảnh thiếu cho tới khi có nguồn xác nhận. Đối chiếu các URL ngoài bản Wget với nguồn đã được phép trước cutover.
