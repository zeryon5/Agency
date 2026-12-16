# PSA AGENCY AGENTS

**Một công ty AI mô-đun trong một repository.** Starter kit gồm 18 phòng ban, 234 hồ sơ Agent chuyên môn, CLI để gọi từng chuyên gia, và workflow mẫu phối hợp nhiều vai trò.

> Đây là bộ khung điều phối AI, không phải 234 mô hình AI độc lập. Các Agent dùng chung mô hình/API đã cấu hình; chi phí phụ thuộc nhà cung cấp và mức sử dụng. Không có chế độ làm việc 24/7 tự động cho đến khi triển khai máy chủ, hàng đợi tác vụ, lịch chạy và giám sát.

## 18 phòng ban
- **Kỹ thuật** (`engineering`): 13 chuyên gia
- **Thiết kế** (`design`): 13 chuyên gia
- **Marketing** (`marketing`): 13 chuyên gia
- **Bán hàng** (`sales`): 13 chuyên gia
- **Tài chính** (`finance`): 13 chuyên gia
- **Phát triển game** (`game_dev`): 13 chuyên gia
- **Sản phẩm** (`product`): 13 chuyên gia
- **Dự án** (`project`): 13 chuyên gia
- **Kiểm thử** (`qa`): 13 chuyên gia
- **Nội dung** (`content`): 13 chuyên gia
- **Dữ liệu & AI** (`data`): 13 chuyên gia
- **Chăm sóc khách hàng** (`support`): 13 chuyên gia
- **Pháp lý & tuân thủ** (`legal`): 13 chuyên gia
- **Nghiên cứu thị trường** (`research`): 13 chuyên gia
- **Nhân sự** (`hr`): 13 chuyên gia
- **Vận hành** (`operations`): 13 chuyên gia
- **An ninh & độ tin cậy** (`security`): 13 chuyên gia
- **Cộng đồng & đối tác** (`community`): 13 chuyên gia

## Yêu cầu
- Node.js 20+
- API key của nhà cung cấp mô hình tương thích OpenAI
- Kết nối Internet

## Cài đặt
```bash
npm install
cp .env.example .env
# Mở .env và thêm OPENAI_API_KEY
npm run doctor
npm start
```

Windows PowerShell:
```powershell
npm install
Copy-Item .env.example .env
notepad .env
npm run doctor
npm start
```

## Gọi Agent
Trong CLI, nhập tên chuyên gia, ví dụ:
- `Frontend Engineer`
- `Backend Engineer`
- `QA Lead`
- `Reddit Specialist`
- `Financial Analyst`

Sau đó nhập nhiệm vụ. Agent nhận hồ sơ chuyên môn riêng gồm vai trò, chuyên môn, tính cách, quy trình, đầu ra và KPI.

## Danh sách
```bash
npm run agents
npm run departments
```

## Team workflow
Mẫu `workflows/product-launch.json` mô tả chuỗi phối hợp nghiên cứu → sản phẩm → kiến trúc → lập trình → QA → marketing → quản lý dự án. Bản starter hiện cho phép gọi Agent đơn lẻ hoặc nhóm demo qua `team`; workflow JSON là kế hoạch mẫu, chưa phải bộ điều phối song song tự động.

## Bảo mật và phê duyệt
- Không commit `.env`, API key hoặc dữ liệu khách hàng.
- Không cấp quyền shell, email, thanh toán, xuất bản hoặc xóa dữ liệu mặc định.
- Yêu cầu con người phê duyệt trước hành động có tác động bên ngoài hoặc phát sinh chi phí.
- Nội dung do AI tạo cần được kiểm tra; không xem đầu ra AI là sự thật đã xác minh.

## Chạy lâu dài / 24-7
Để hoạt động liên tục cần triển khai trên máy chủ có uptime, thêm queue (ví dụ Redis/BullMQ), database lưu trạng thái, scheduler, logging, retry, rate limit, cảnh báo và cơ chế human approval. Chưa bao gồm trong bản starter này.

## Giấy phép
MIT. Thư viện phụ thuộc giữ nguyên giấy phép riêng của chúng.
