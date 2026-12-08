// frontend/src/pages/BookingSuccess.tsx
import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  Box,
  Typography,
  Button,
  Paper,
  Avatar,
  Divider,
  Stack,
  CircularProgress,
} from '@mui/material';
import {
  CheckCircle as CheckCircleIcon,
  Print as PrintIcon,
  Home as HomeIcon,
  DirectionsCar as CarIcon,
} from '@mui/icons-material';

export default function BookingSuccessPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const bookingId = searchParams.get('booking_id') || '';
  const queryDiff = searchParams.get('diff'); // 📌 ตรวจสอบว่าเป็นเคสชำระส่วนต่างมัดจำเปลี่ยนรถหรือไม่

  const [bookingData, setBookingData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const API_BASE_URL = 'http://localhost:8080';

  useEffect(() => {
    async function processSuccess() {
      try {
        // 1. ดึงข้อมูล Booking
        const res = await fetch(`${API_BASE_URL}/api/v1/bookings/${bookingId}`);
        const json = await res.json();
        const data = json.data || json;
        if (data) {
          setBookingData(data);
        }

        // 2. 📌 ถ้าเข้ามาด้วยเคสชำระส่วนต่าง (queryDiff) ให้บันทึกคำร้อง ChangeCar ลง Database ทันที (ถ้ายังไม่เคยบันทึก)
        if (queryDiff && bookingId) {
          const reasonText = `ขอเปลี่ยนรถ | ชำระส่วนต่างมัดจำเพิ่มเรียบร้อยแล้ว: ฿${Number(queryDiff).toFixed(2)}`;
          
          // ตรวจสอบก่อนว่ามีคำร้องค้างอยู่หรือยัง เพื่อป้องกันการสร้างซ้ำ
          const reqRes = await axios.get(`${API_BASE_URL}/api/booking-requests`).catch(() => ({ data: { data: [] } }));
          const allReqs = reqRes.data?.data || reqRes.data || [];
          const exists = allReqs.some((r: any) => 
            String(r.booking_id || r.BookingID).toUpperCase() === String(bookingId).toUpperCase() &&
            String(r.request_type || r.RequestType).trim() === 'ChangeCar'
          );

          if (!exists) {
            await axios.post(`${API_BASE_URL}/api/booking-requests`, {
              booking_id: bookingId,
              request_type: 'ChangeCar',
              request_reason: reasonText,
            });
          }
        }
      } catch (err) {
        console.error('Failed to process booking success or submit request:', err);
      } finally {
        setLoading(false);
      }
    }

    processSuccess();
  }, [bookingId, queryDiff]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress color="error" />
      </Box>
    );
  }

  const carInfo = bookingData?.car || bookingData?.Car || {};
  const carModelInfo = bookingData?.car_model || bookingData?.CarModel || carInfo?.car_model || carInfo?.CarModel || {};

  const brand = carModelInfo.brand || carModelInfo.Brand || '';
  const modelName = carModelInfo.model_name || carModelInfo.ModelName || '';
  const carTitle = brand && modelName ? `${brand} ${modelName}` : 'Subaru BRZ';
  const plateNo = carInfo.license_plate || carInfo.LicensePlate || '5ศศ-1111';

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f8fafc', py: 6, fontFamily: 'Kanit, sans-serif' }}>
      <Box sx={{ maxWidth: 700, mx: 'auto', px: 2 }}>
        
        {/* Success Header Card */}
        <Paper
          elevation={0}
          sx={{
            p: 4,
            borderRadius: 4,
            bgcolor: '#ffffff',
            border: '1px solid #e2e8f0',
            textAlign: 'center',
            boxShadow: '0 10px 25px rgba(0,0,0,0.03)',
            mb: 3,
          }}
        >
          <Avatar sx={{ width: 64, height: 64, bgcolor: queryDiff ? '#fef3c7' : '#dcfce7', color: queryDiff ? '#d97706' : '#16a34a', mx: 'auto', mb: 2 }}>
            <CheckCircleIcon sx={{ fontSize: 40 }} />
          </Avatar>

          <Typography variant="h4" sx={{ fontWeight: 900, color: '#0f172a', mb: 1, fontFamily: 'Kanit, sans-serif' }}>
            {queryDiff ? 'ชำระเงินสำเร็จ รอพิจารณา' : 'จองรถและชำระเงินมัดจำสำเร็จ!'}
          </Typography>
          <Typography variant="body1" sx={{ color: '#64748b', mb: 3, fontFamily: 'Kanit, sans-serif' }}>
            {queryDiff 
              ? 'ระบบได้บันทึกการชำระเงินส่วนต่างมัดจำของคุณเรียบร้อยแล้ว คำร้องขอเปลี่ยนรถคันใหม่กำลังรอผู้จัดการอนุมัติ' 
              : 'ระบบได้บันทึกการจองและล็อกคิวรถให้ท่านเรียบร้อยแล้ว โปรดใช้รหัสการจองด้านล่างนี้เพื่อติดต่อรับรถ'}
          </Typography>

          {/* Booking ID Box */}
          <Box
            sx={{
              p: 3,
              borderRadius: 3,
              bgcolor: queryDiff ? '#fffbeb' : '#f0fdf4',
              border: '2px dashed',
              borderColor: queryDiff ? '#fde68a' : '#bbf7d0',
              display: 'inline-block',
              mb: 3,
              px: 5,
            }}
          >
            <Typography variant="caption" sx={{ color: queryDiff ? '#b45309' : '#166534', fontWeight: 700, display: 'block', mb: 0.5 }}>
              BOOKING ID (รหัสการจองสำหรับรับรถ)
            </Typography>
            <Typography variant="h3" sx={{ fontWeight: 900, color: queryDiff ? '#d97706' : '#16a34a', fontFamily: 'Inter, sans-serif', letterSpacing: '1px' }}>
              #{bookingId}
            </Typography>
          </Box>

          <Divider sx={{ my: 3 }} />

          <Stack spacing={2} sx={{ textAlign: 'left', mb: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <CarIcon sx={{ color: '#e11d48', fontSize: 24 }} />
              <Box>
                <Typography variant="caption" sx={{ color: '#94a3b8' }}>รถยนต์ที่จอง (คันใหม่)</Typography>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0f172a' }}>{carTitle} ({plateNo})</Typography>
              </Box>
            </Box>

            {/* แสดงยอดเงินมัดจำที่ลูกค้าชำระแล้ว */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box sx={{ width: 24, textAlign: 'center', color: '#e11d48', fontWeight: 900 }}>
                ฿
              </Box>
              <Box>
                <Typography variant="caption" sx={{ color: '#94a3b8' }}>สถานะการชำระเงิน</Typography>
                {queryDiff ? (
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#d97706' }}>
                    ชำระส่วนต่างมัดจำแล้ว (Pending Approval)
                  </Typography>
                ) : (
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#16a34a' }}>
                    ชำระเงินมัดจำแล้ว (Paid)
                  </Typography>
                )}
              </Box>
            </Box>
          </Stack>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Button
              fullWidth
              variant="outlined"
              startIcon={<PrintIcon />}
              onClick={() => window.print()}
              sx={{ py: 1.2, fontWeight: 700, borderRadius: 2.5, textTransform: 'none', borderColor: '#cbd5e1', color: '#334155' }}
            >
              พิมพ์ใบยืนยันการจอง
            </Button>

            <Button
              fullWidth
              variant="contained"
              startIcon={<HomeIcon />}
              onClick={() => navigate(queryDiff ? '/change-car' : '/')}
              sx={{ py: 1.2, fontWeight: 700, borderRadius: 2.5, textTransform: 'none', bgcolor: '#e11d48', '&:hover': { bgcolor: '#be123c' } }}
            >
              {queryDiff ? 'กลับสู่หน้าจัดการเปลี่ยนรถ' : 'กลับสู่หน้าหลัก / จองรถเพิ่ม'}
            </Button>
          </Stack>
        </Paper>
      </Box>
    </Box>
  );
}