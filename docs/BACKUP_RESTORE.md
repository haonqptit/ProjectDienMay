# Sao lưu và khôi phục

`scripts/backup/backup.sh` tạo PostgreSQL custom dump và tar media trong một thư mục có thời gian UTC, đi kèm SHA256SUMS. Chạy trong cửa sổ không ghi dữ liệu, lưu bản sao vào nơi độc lập và giữ quyền truy cập hạn chế.

`scripts/backup/restore.sh` kiểm tra tổng kiểm, từ chối ghi vào database có bảng hoặc volume media đã có file, rồi phục hồi database trong một giao dịch và giải nén media. Chạy trên stack riêng, kiểm tra số bản ghi, ảnh và luồng CMS trước khi chuyển lưu lượng.

Cấu hình Compose staging tách project name, cấu hình môi trường, cổng và volumes. Tham khảo [Triển khai](DEPLOYMENT.md) để chuẩn bị một stack staging độc lập.

Đã chạy thử hai script trên hai Compose project local. Stack phục hồi có 109 sản phẩm, 5 bài tin và 230 tệp media. Xem [báo cáo kiểm thử](TEST_REPORT.md) để đối chiếu thêm.
