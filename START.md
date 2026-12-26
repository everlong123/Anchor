# Quick Start

> 📖 **Đọc `LOCAL_DEV.md` trước** — nó là source of truth cho mọi thứ liên quan đến
> setup, troubleshooting, và quyết định local vs Docker.

## 1 lệnh để chạy local

```powershell
# Từ D:\School\kltn\stock-lakehouse-ai
.\start-all.bat
```

MySQL + MinIO + Airflow trong WSL, backend :8000 và frontend :5173 được khởi động.
Backend dùng MinIO kể cả khi `.env.local` đang chọn local. Bấm `start-all.bat` lần
nữa để restart web/backend và kiểm tra lại hạ tầng, không tạo bản chạy trùng.
Nếu WSL phản hồi chậm, launcher thử lại và báo lỗi trước khi dừng ứng dụng đang chạy.

Web tự mở tại **http://127.0.0.1:5173** khi các dịch vụ đã sẵn sàng.
Xem nhật ký tại `backend/logs/dev-backend.log` và `backend/logs/dev-frontend.log`.

## Khi nào web có giá và dự báo mới?

Trong Airflow, `lakehouse_daily` kiểm tra dữ liệu ở bước `quality_gate`.
Khi `commit_snapshot` thành công, web nhận giá của các mã đạt kiểm tra.
Sau đó `universe_forecast` công bố dự báo theo từng mã. Trong lúc chờ,
web có thể hiển thị dự báo đã lưu của phiên trước cùng giá tham chiếu ban đầu.
Tab đang xem kiểm tra giá và dự báo mới mỗi phút.

## Dừng ứng dụng

- Dùng `.\stop-all.bat -DevOnly` để dừng web và API trong khi Airflow tiếp tục chạy.
- Dùng `.\stop-all.bat` để dừng cả ứng dụng, container và WSL. Lệnh này ngắt
  các tác vụ Airflow đang chạy và giữ lại dữ liệu đã lưu.

## Khi nào dùng Docker

Code đã ổn định (≥ 1 ngày không regress) thì mới chạy Docker. Xem
`LOCAL_DEV.md` mục "Từ local sang Docker" để biết chi tiết.
