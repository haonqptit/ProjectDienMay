# Kiến trúc

Next.js App Router chứa hai nhóm tuyến. Nhóm storefront dựng HTML phía máy chủ và đọc Payload Local API với `overrideAccess: false`. Nhóm Payload cung cấp CMS tại `/admin` và REST API tại `/api`. PostgreSQL dùng adapter chính thức của Payload và migration được lưu trong Git. Sharp xử lý ảnh và Payload lưu tệp trên volume riêng.

Luồng di trú bắt đầu từ mirror chỉ đọc, phân tích Cheerio, kiểm tra ảnh Sharp, tạo các JSON có nguồn xác thực, kiểm tra cấu trúc bằng Zod rồi nạp media và các collection theo quan hệ. Mỗi media được định danh bằng SHA-256. Sản phẩm và nội dung được nhận diện theo slug. Giá liên hệ là trạng thái riêng và giá bằng 0 vẫn là giá hợp lệ.

Catalog ưu tiên Server Components và một số truy vấn có index. Tìm kiếm, lọc và phân trang chạy ở cơ sở dữ liệu. Mỗi yêu cầu tái sử dụng truy vấn lặp bằng React cache và đọc trạng thái xuất bản mới nhất. Chưa có cache dùng chung giữa các request. Form dùng Server Action, kiểm tra trường, giới hạn tần suất và một điểm ghi đặc quyền dành riêng cho Contacts.

Website chạy một ứng dụng, một database và một volume media cho mỗi khách hàng. Các trường Site Settings, Theme, Header, Footer và Homepage có thể đổi thương hiệu mà không sửa cấu trúc dữ liệu cốt lõi.
