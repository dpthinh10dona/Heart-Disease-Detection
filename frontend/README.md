# CardioScreen · Frontend (Next.js + Tailwind CSS)

Giao diện web sàng lọc nguy cơ bệnh tim dựa trên bộ dữ liệu **UCI Cleveland Heart Disease** (13 chỉ số lâm sàng), kết nối tới Backend **FastAPI** thông qua biến môi trường `NEXT_PUBLIC_API_URL`.

## Cấu trúc thư mục

```text
frontend/
├── src/
│   ├── app/
│   │   ├── globals.css               # Bảng màu 60-30-10, font tokens, skeleton & motion
│   │   ├── layout.tsx                # Newsreader, Plus Jakarta Sans, JetBrains Mono
│   │   └── page.tsx                  # Entry point
│   ├── components/
│   │   ├── HeartRiskWorkbench.tsx    # Form 13 chỉ số + validation + trạng thái API
│   │   └── PredictionPanel.tsx       # Panel hiển thị xác suất, mức nguy cơ & cold-start notice
│   ├── lib/
│   │   └── api.ts                    # Hàm predictHeartDisease() tách riêng, xử lý timeout/cold start
│   └── types/
│       └── heart.ts                  # Schema 13 trường UCI Cleveland & rules tham chiếu
├── .env.example                      # Mẫu biến môi trường
├── .env.local                        # Biến môi trường chạy local (gitignored)
└── package.json
```

## Cài đặt & Chạy thử ở Local

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Chạy Backend từ thư mục gốc bằng `uvicorn main:app --reload --port 7860`, sau đó mở trình duyệt tại `http://localhost:3000`. `NEXT_PUBLIC_API_URL` trong `.env.local` trỏ tới `http://127.0.0.1:7860`; khởi động lại Next.js nếu thay đổi biến này.

## Triển khai lên Vercel

1. Đẩy mã nguồn lên GitHub/GitLab/Bitbucket và chọn **Root Directory** là `frontend` khi import vào Vercel.
2. Trong **Settings → Environment Variables** trên Vercel, khai báo biến sau:

| Tên biến | Giá trị ví dụ | Môi trường |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `https://<ten-tai-khoan>-<ten-space>.hf.space` | Production, Preview, Development |

3. Lưu ý phía Backend FastAPI: cần bật **CORS (`CORSMiddleware`)** cho phép domain Vercel (ví dụ `https://<project>.vercel.app`) gọi `POST /predict` với `Content-Type: application/json`.
