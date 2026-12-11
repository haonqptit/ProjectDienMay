# Kiểm kê website cũ Điện máy Huy Hoàng

Nguồn là bản Wget tại `D:\Clone_DienMayHuyHoang`. Thống kê loại trừ thư mục Git. Mọi lần quét đọc từ đĩa, không gửi yêu cầu tới website cũ. Tệp [kiểm kê](../data/processed/audit-inventory.json) chứa số liệu, kiểu form, tên endpoint, host ngoài và các trang tham chiếu tài nguyên bị thiếu. [Danh sách URL](../data/processed/url-map.json) ghi nguồn, URL công khai và loại trang cho từng HTML.

| Chỉ số | Số lượng |
| --- | ---: |
| Tệp ngoài Git | 462 |
| Tổng dung lượng | 100.686.908 byte |
| Trang HTML | 176 |
| Tệp font WOFF2 được Wget gắn đuôi HTML | 18 |
| CSS / JavaScript | 1 / 1 |
| Ảnh raster JPG, PNG, GIF, WebP | 198 |
| SVG trong thư mục extension, gồm tài nguyên font | 12 |

| Vị trí | Tệp | Nội dung |
| --- | ---: | --- |
| Thư mục gốc | 177 | 176 trang phẳng và robots.txt |
| extensions | 97 | CSS/JS bundle, fonts, ảnh giao diện |
| thumbnail | 177 | Các kích cỡ crop theo chức năng từ 20×20 đến banner 1366×466 |
| upload | 11 | Tài nguyên biên tập, chủ yếu trong filemanage |

## Sitemap và template

| Template | Số URL | Dấu hiệu |
| --- | ---: | --- |
| Trang chủ | 1 | Slider, danh mục, danh sách sản phẩm và tin |
| Sản phẩm | 109 | `.grid-pro-detail`, breadcrumb, ảnh, giá và tab chi tiết |
| Danh mục | 18 | Menu `.second-menu`, breadcrumb qua Sản phẩm |
| Thương hiệu | 16 | Liên kết từ chi tiết hoặc trang lưới sản phẩm |
| Danh sách | 3 | /san-pham, /flash-sale, /tin-tuc |
| Trang phân trang | 18 | /san-pham?p=0–9, /aqua?p=0–3, /sato?p=0–3 |
| Bài tin | 5 | Liên kết từ trang tin, nội dung và ngày đăng nếu nguồn có |
| Chính sách | 4 | Trang nhóm và ba đường dẫn ở chân trang |
| Liên hệ / sửa chữa | 2 | Một form POST, một trang có thông báo chưa có dữ liệu |

Header dùng logo, menu desktop/mobile, danh mục và tìm kiếm. Footer có thông tin doanh nghiệp, chính sách, nhúng bản đồ, fanpage và nút liên hệ. Bản mirror không có trang giới thiệu độc lập. Một số trang nhóm vẫn hợp lệ khi lưới rỗng, gồm Bóng sưởi và Máy sưởi gốm. Một số trang phân trang cuối cũng rỗng.

`og:url` cho thấy URL công khai thường không có đuôi HTML. Canonical trong bản lưu đã được Wget viết lại, nên URL map ưu tiên `og:url`. Giữ đường dẫn /chinh cho chính sách đổi trả. JSON-LD Organization mang tên nhà cung cấp WEBVPS và địa chỉ không phù hợp, cần tạo lại từ thông tin đã xác minh của doanh nghiệp. robots.txt chặn /cgi-bin/ và /admin/. Không có sitemap.xml được lưu.

## Phân loại phục hồi

| Trạng thái | Hạng mục |
| --- | --- |
| Có thể khôi phục trực tiếp | URL, nội dung chữ nhìn thấy, ảnh hiện có, giá niêm yết công khai, bố cục menu, thông tin liên hệ công khai và danh mục đã lưu |
| Có thể xây lại từ dữ liệu công khai | Trang chủ, lưới sản phẩm, trang thương hiệu, tin, bộ lọc, tìm kiếm, phân trang, trang bảo hành và các đường dẫn SEO |
| Cần backend mới | Tìm kiếm qua /tim-kiem?keyword=…, phân trang và bộ lọc dùng `ajax/product2.php` và `ajax/statusfilter.php`, tiếp nhận form, quản trị nội dung và tải ảnh |
| Thiếu dữ liệu gốc | Cơ sở dữ liệu, quản trị viên cũ, lịch sử yêu cầu tư vấn, mã PHP, dữ liệu bình luận, định danh backend và nội dung chưa xuất bản |
| Cần xác minh | Nội dung dịch vụ, quyền dùng ảnh/bài, giá trước khi xuất bản, điều khoản chính sách, dữ liệu còn thiếu và các tích hợp bên thứ ba |

Form liên hệ lưu phương thức POST cùng họ tên, điện thoại, địa chỉ, email, tiêu đề, nội dung và đính kèm. Bản lưu cho thấy reCAPTCHA v3 và phụ thuộc máy chủ cũ. JavaScript có thêm `ajax/addons.php` và `ajax/comment.php`. Google, Facebook và Zalo xuất hiện dưới dạng script, iframe hoặc đường dẫn.

Bundle có jQuery 1.9.1. DOM và CSS có dấu hiệu Bootstrap, Owl Carousel, Fancybox, Font Awesome, Magic Zoom, WOW/Animate.css và Elfsight. Tệp font có các biến thể như duotone và light, cần đối chiếu giấy phép trước khi tái sử dụng. Có thể nhận diện các thành phần này từ bundle và tên file. Phiên bản và giấy phép của phần lớn plugin chưa được xác thực. jQuery 1.9.1 nằm trong dải ảnh hưởng của CVE-2020-11022. [Thông báo của dự án jQuery](https://github.com/jquery/jquery/security/advisories/GHSA-gxr4-xjj5-5px2)

Có một bài được liên kết nhưng vắng mặt trong bản lưu và một đường dẫn ảnh raster được tham chiếu từ HTML nhưng thiếu. Nguồn tham chiếu và tên đầy đủ nằm trong kiểm kê JSON. Tình trạng trên máy chủ cũ chưa được kiểm tra.
