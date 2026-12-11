# Mô hình dữ liệu

| Collection | Quan hệ và trường chính |
| --- | --- |
| Users | Payload Auth, vai trò Super Admin hoặc Editor |
| Media | Upload, alt, caption, kích thước, ảnh card WebP, đường dẫn nguồn và SHA-256 |
| Categories | Tên, slug, danh mục cha, ảnh, thứ tự, mô tả, SEO |
| Brands | Tên, slug, logo, mô tả, SEO |
| Products | Danh mục, thương hiệu, SKU, giá gốc, giá khuyến mãi, giá liên hệ, Lexical, ảnh chính, gallery, thông số, bảo hành, hàng liên quan, tồn kho và nổi bật |
| Posts và Post Categories | Bài viết, chuyên mục, ảnh, Lexical, SEO, ngày xuất bản và tác giả |
| Pages và Services | Nội dung, ảnh, ngày xuất bản và SEO |
| Banners | Ảnh và đích nhấp, thứ tự |
| Promotions | Nội dung và quan hệ nhiều sản phẩm |
| Contacts | Họ tên, điện thoại, email, nội dung, trạng thái xử lý và mã phục vụ giới hạn tần suất |
| Redirects | Đường dẫn nguồn duy nhất và đường dẫn đích nội bộ |

Các collection xuất bản hỗ trợ nháp và bản đã xuất bản. Sản phẩm giữ URL gốc, nguồn HTML và giá hiệu dụng tính khi lưu để sắp xếp. Các trường nguồn nội bộ có kiểm tra quyền đọc. Editor quản lý nội dung và ảnh. Đổi vai trò, thông tin nhạy cảm và xử lý Contacts thuộc Super Admin.

Globals gồm Site Settings, Header, Footer, Homepage, Contact Settings, SEO Settings và Theme Settings. Chỉ đưa trường có thể công khai vào Globals.
