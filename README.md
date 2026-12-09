# Team05
# Car Rental System

เว็บแอปพลิเคชันเช่ารถ พัฒนาโดยทีม 5 คน
เป็นโปรเจกต์ในรายวิชา System Analysis and Design ENG23 3031       
มหาวิทยาลัยเทคโนโลยีสุรนารี
## Team

| Name | Responsible subsystems |
| --- | --- |
| วรรณลักษณ์ ไชยเพ็ชร | ระบบการจัดการคลังรถและการจอง และ ระบบการจัดการข้อมูลลูกค้าและการตรวจสอบสิทธิ์ |
| ณัฐสิทธิ์ มามั่น | ระบบจัดการการเคลมและประกันภัยรถยนต์ และ ระบบจัดการนโยบายราคาและโปรโมชั่น |
| สายชล คำเพ็ง | ระบบจัดทำและแก้ไขสัญญาเช่ารถ และ ระบบบันทึกคำร้องขอปรับเปลี่ยน/ยกเลิกการจองและการอนุมัติ |
| พัชรดลย์ โพธิ์ชัย | ระบบจัดการข้อมูลรถยนต์ และ ระบบบันทึกและตรวจสอบสภาพรถยนต์ |
| ทิพย์สุคนธ์ ผ่อนกลาง | ระบบการเงินและรับชำระเงิน และ ระบบคืนรถและตรวจสภาพรถ |

## My contribution

ผมพัฒนา 2 ระบบย่อย ได้แก่

- **ระบบจัดการการเคลมและประกันภัย** - ระบบจัดการการเคลมและประกันภัยรถยนต: สามารถบันทึกเหตุการณ์ และ แสดงรายการอุบัติเหตุที่
บันทึกได้ และ เจ้าหน้าที่ประกันสามาถดูข้อมูลอุบัติเหตุและหลักฐาน กรมธรรม์ได้
- **ระบบจัดการนโยบายราคาและโปรโมชั่น** - ระบบจัดกาโปรโมชัน: สามารถเพิ่มแก้ไข และ นำไปคำนวณหน้าชำระค่ามัดจำและจ่ายเงินได้

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite |
| Backend | Go |
| Database | PostgreSQL 17 (Docker Compose), pgAdmin |
| File storage | Supabase Storage (optional) |



## Getting started

Requirements: Go, Node.js (LTS), Docker Desktop.

### 1. Database

```bash
cd backend
docker compose up -d
```

PostgreSQL runs on `localhost:5433`. pgAdmin is available at `http://localhost:8081`.
These credentials are for local development only.

### 2. Backend

```bash
cd backend
cp .env.example .env      # Windows: copy .env.example .env
go mod download
go run ./cmd/<folder>
```

The API listens on port `8080`. Sample cars and bookings are seeded on first run.
Set `JWT_SECRET` in `.env` to your own random string.
File upload features need your own Supabase project and a bucket named `car-rental`;
fill in `SUPABASE_URL` and `SUPABASE_SECRET_KEY` in `.env`. The rest runs without it.

### 3. Frontend

```bash
cd frontend
cp .env.example .env      # Windows: copy .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`.
