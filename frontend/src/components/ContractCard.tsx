// frontend/src/components/ContractCard.tsx
import { Box, Typography, Card, Divider } from '@mui/material';
import LocalGasStationOutlinedIcon from '@mui/icons-material/LocalGasStationOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import DirectionsCarOutlinedIcon from '@mui/icons-material/DirectionsCarOutlined';
import { useNavigate } from 'react-router-dom';

interface ContractCardProps {
  id: string;
  bookingId?: string;
  name: string;
  carName: string;
  carColor?: string;
  licensePlate?: string;
  dailyRate?: number;
  fuelType?: string;
  transmission?: string;
  seats?: number;
  bodyType?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  carImage?: string;
  pendingRequest?: any;
  cancelledInfo?: any;
}

export default function ContractCard({
  id,
  bookingId,
  name = 'ไม่ระบุชื่อ',
  carName = 'Civic',
  carColor = 'White',
  licensePlate = '1กข-9999',
  dailyRate,
  fuelType = 'Gasoline',
  transmission = 'Auto',
  seats = 5,
  bodyType = 'Sedan',
  status = 'PENDING',
  startDate,
  endDate,
  carImage = 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=500',
  pendingRequest,
  cancelledInfo,
}: ContractCardProps) {
  const navigate = useNavigate();

  const displayDailyRate = Number(dailyRate) > 0 ? Number(dailyRate) : 1500;

  const isApprovedWaitingPayment = 
    pendingRequest && 
    (pendingRequest.approval_status || '').toLowerCase() === 'approved';

  const isPendingReview = 
    pendingRequest && 
    (pendingRequest.approval_status || '').toLowerCase() === 'pending';

  // 📌 ตรวจสอบสถานะว่าถ้าเป็น COMPLETE หรือเสร็จสิ้นแล้ว ให้ใช้สถานะนี้ทันทีเพื่อป้องกันการถูกทับ
  const cleanIncomingStatus = (status || '').trim().toUpperCase();
  const isCompletedStatus = ['COMPLETE', 'COMPLETED', 'SUCCESS', 'COMPLETE'].includes(cleanIncomingStatus);

  const effectiveStatus = isCompletedStatus 
    ? 'COMPLETE' 
    : (isApprovedWaitingPayment ? 'PENDING' : status);

  const getStatusConfig = (currentStatus?: string) => {
    const cleanStatus = (currentStatus || '').trim().toUpperCase();
    switch (cleanStatus) {
      case 'PENDING':
        return {
          label: 'รอดำเนินการ',
          color: '#f59e0b',
          borderColor: '#fcd34d',
        };
      case 'COMPLETE':
      case 'COMPLETED':
      case 'SUCCESS':
        return {
          label: 'เสร็จสิ้น',
          color: '#059669',
          borderColor: '#6ee7b7',
        };
      case 'ACTIVE':
        return {
          label: 'ใช้งานอยู่',
          color: '#2563eb',
          borderColor: '#93c5fd',
        };
      case 'CANCELLED':
      case 'CANCEL':
        return {
          label: 'ยกเลิก',
          color: '#dc2626',
          borderColor: '#fca5a5',
        };
      default:
        return {
          label: currentStatus || 'ไม่ระบุ',
          color: '#6b7280',
          borderColor: '#d1d5db',
        };
    }
  };

  const statusConfig = getStatusConfig(effectiveStatus);

  const formatThaiDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    try {
      return new Date(dateStr).toLocaleDateString('th-TH', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const isDateUpdated = Boolean(
    status?.toUpperCase() === 'ACTIVE' &&
    pendingRequest &&
    (pendingRequest.request_type === 'Change' || pendingRequest.request_type === 'ChangeDate') &&
    ['completed', 'success', 'approved', 'complete'].includes((pendingRequest.approval_status || '').toLowerCase())
  );

  return (
    <Card
      sx={{
        width: '100%',
        backgroundColor: '#ffffff',
        borderRadius: '24px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.03)',
        border: '1px solid #f0f0f0',
        mb: 3,
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          px: { xs: 2.5, md: 4 },
          pt: 2.5,
          pb: 2,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1.5,
        }}
      >
        <Box>
          <Typography sx={{ fontSize: '0.9rem', fontWeight: 600, color: '#9ca3af', letterSpacing: '0.5px' }}>
            #{bookingId || id}
          </Typography>
          <Typography sx={{ fontSize: { xs: '1.3rem', md: '1.5rem' }, fontWeight: 700, color: '#111827', mt: 0.3 }}>
            {name}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, flexWrap: 'wrap' }}>
          {pendingRequest && (isPendingReview || isApprovedWaitingPayment) && (
            <Box
              sx={{
                px: 2,
                py: 0.6,
                borderRadius: '12px',
                border: '1.5px solid',
                borderColor: '#fcd34d', // ขอบสีเหลืองส้ม
                bgcolor: 'transparent',   // พื้นหลังโปร่งใส (โล่ง)
                color: '#f59e0b',         // ตัวหนังสือสีเหลืองเข้ม/ส้ม
                fontSize: '0.9rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 0.5,
              }}
            >
              {isApprovedWaitingPayment
                ? '✓ อนุมัติแล้ว (รอจ่ายส่วนต่าง)'
                : (pendingRequest.request_type || '').toLowerCase() === 'changecar'
                ? ' มีคำร้องขอเปลี่ยนรถ'
                : pendingRequest.request_type === 'Change' || pendingRequest.request_type === 'ChangeDate'
                ? ' มีคำร้องขอเลื่อนเวลา'
                : ' มีคำร้องขอยกเลิก'}
            </Box>
          )}

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {cancelledInfo && (
              <Typography
                sx={{
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  color: cancelledInfo.refund_amount > 0 ? '#059669' : '#dc2626',
                  bgcolor: cancelledInfo.refund_amount > 0 ? '#ecfdf5' : '#fef2f2',
                  px: 1.5,
                  py: 0.6,
                  borderRadius: '12px',
                  border: '1.5px solid',
                  borderColor: cancelledInfo.refund_amount > 0 ? '#a7f3d0' : '#fca5a5',
                }}
              >
                {cancelledInfo.refund_amount > 0 
                  ? `คืนค่ามัดจำ: ฿${Number(cancelledInfo.refund_amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}` 
                  : 'ไม่คืนค่ามัดจำ'}
              </Typography>
            )}

            <Box
              sx={{
                px: 2.5,
                py: 0.6,
                borderRadius: '12px',
                border: `1.5px solid ${statusConfig.borderColor}`,
                color: statusConfig.color,
                fontSize: '0.95rem',
                fontWeight: 600,
                textAlign: 'center',
                bgcolor: '#ffffff',
              }}
            >
              {statusConfig.label}
            </Box>
          </Box>
        </Box>
      </Box>

      <Divider sx={{ borderColor: '#e5e7eb' }} />

      <Box
        sx={{
          px: { xs: 2.5, md: 4 },
          py: 2.5,
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1.2fr 1.3fr 0.9fr' },
          gap: 2,
          alignItems: 'center',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
          <Box sx={{ width: 22, height: 22, borderRadius: '50%', border: '1.5px solid #10b981', flexShrink: 0 }} />
          <Box>
            <Typography sx={{ fontSize: { xs: '1.2rem', md: '1.35rem' }, fontWeight: 600, color: '#1f2937', lineHeight: 1.2, mb: 0.5 }}>
              {carName}
            </Typography>
            <Typography sx={{ fontSize: '0.85rem', color: '#6b7280' }}>
              สี : {carColor} &nbsp; ป้ายทะเบียน : {licensePlate}
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <Typography sx={{ fontSize: { xs: '1.3rem', md: '1.45rem' }, fontWeight: 700, color: '#111827', mb: 1 }}>
            {displayDailyRate.toLocaleString()}฿/วัน
          </Typography>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
              <LocalGasStationOutlinedIcon sx={{ color: '#dc2626', fontSize: 18 }} />
              <Typography sx={{ fontSize: '0.85rem', color: '#1f2937', fontWeight: 500 }}>{fuelType}</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
              <SettingsOutlinedIcon sx={{ color: '#dc2626', fontSize: 18 }} />
              <Typography sx={{ fontSize: '0.85rem', color: '#1f2937', fontWeight: 500 }}>{transmission}</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
              <DirectionsCarOutlinedIcon sx={{ color: '#dc2626', fontSize: 18 }} />
              <Typography sx={{ fontSize: '0.85rem', color: '#1f2937', fontWeight: 500 }}>{bodyType}</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
              <PersonOutlinedIcon sx={{ color: '#dc2626', fontSize: 18 }} />
              <Typography sx={{ fontSize: '0.85rem', color: '#1f2937', fontWeight: 500 }}>{seats}</Typography>
            </Box>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', justifyContent: { xs: 'center', md: 'flex-end' }, alignItems: 'center', height: 95 }}>
          <Box component="img" src={carImage} alt={carName} sx={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', display: 'block' }} />
        </Box>
      </Box>

      <Divider sx={{ borderColor: '#e5e7eb' }} />

      <Box
        sx={{
          px: { xs: 2.5, md: 4 },
          py: 2,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1.5,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
          <Typography
            sx={{
              fontSize: '0.875rem',
              color: isDateUpdated ? '#059669' : '#374151',
              fontWeight: isDateUpdated ? 700 : 500,
            }}
          >
            {formatThaiDate(startDate)} – {formatThaiDate(endDate)}
          </Typography>

          {isDateUpdated && (
            <Box
              component="span"
              sx={{
                bgcolor: '#ecfdf5',
                color: '#059669',
                border: '1px solid #a7f3d0',
                px: 1,
                py: 0.2,
                borderRadius: '6px',
                fontSize: '0.75rem',
                fontWeight: 800,
                letterSpacing: '0.5px',
              }}
            >
              New
            </Box>
          )}
        </Box>

        <Box
          onClick={() => navigate(`/create-contract?id=${id}`)}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            cursor: 'pointer',
            transition: '0.2s',
            color: '#111827',
            '&:hover': {
              color: '#0088ff',
              '& .circle-icon': {
                borderColor: '#0088ff',
              },
            },
          }}
        >
          <Typography sx={{ fontSize: '0.9rem', fontWeight: 500, color: 'inherit' }}>View Detail</Typography>
          <Box className="circle-icon" sx={{ width: 16, height: 16, borderRadius: '50%', border: '1.5px solid #10b981', transition: '0.2s' }} />
        </Box>
      </Box>
    </Card>
  );
}