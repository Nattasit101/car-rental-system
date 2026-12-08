// frontend/src/pages/CreateContract.tsx
import { useState, useEffect } from 'react';
import { Box, Typography, Paper, Button, IconButton, CircularProgress, Alert, Stack, Chip, TextField, Avatar, Divider } from '@mui/material';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';
import SendIcon from '@mui/icons-material/Send';
import DirectionsCarOutlinedIcon from '@mui/icons-material/DirectionsCarOutlined';
import LocalGasStationOutlinedIcon from '@mui/icons-material/LocalGasStationOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import SecurityIcon from '@mui/icons-material/Security';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import DiscountRoundedIcon from '@mui/icons-material/DiscountRounded';
import { useNavigate, useSearchParams } from 'react-router-dom';

const API_BASE_URL = 'http://localhost:8080';
const SUPABASE_PROJECT_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_BUCKET = 'car-rental';
const SUPABASE_STORAGE_URL = `${SUPABASE_PROJECT_URL}/storage/v1/object/public/${SUPABASE_BUCKET}`;

export default function CreateContract() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const contractId = (searchParams.get('id') || searchParams.get('booking_id') || '').replace(/^#/, '');

  const [contract, setContract] = useState<any | null>(null);
  const [fetchedCar, setFetchedCar] = useState<any | null>(null);
  const [paymentsList, setPaymentsList] = useState<any[]>([]);
  const [pendingChangeReq, setPendingChangeReq] = useState<any | null>(null);
  const [allRequestsList, setAllRequestsList] = useState<any[]>([]);
  const [cancelledRequestInfo, setCancelledRequestInfo] = useState<any | null>(null);
  const [isContractCancelled, setIsContractCancelled] = useState<boolean>(false);
  const [isContractCompleted, setIsContractCompleted] = useState<boolean>(false);
  const [isContractActive, setIsContractActive] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [drivingLicenseData, setDrivingLicenseData] = useState<any | null>(null);

  const [currentEmployee, setCurrentEmployee] = useState({ name: 'พนักงานบริการ', employeeId: 'EMP-001' });

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        const userObj = JSON.parse(storedUser);
        const fullName = `${userObj.first_name || userObj.FirstName || ''} ${userObj.last_name || userObj.LastName || ''}`.trim();
        const rawUserId = userObj.user_id || userObj.UserID || userObj.id;
        setCurrentEmployee({
          name: fullName !== '' ? fullName : (userObj.email || 'พนักงานบริการ'),
          employeeId: rawUserId ? `EMP${String(rawUserId).replace(/^U/, '')}` : 'EMP1743900'
        });
      }
    } catch (err) { console.error(err); }
  }, []);

  const formatSupabaseImageUrl = (imgUrl?: string) => {
    if (!imgUrl) return 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=600';
    if (imgUrl.startsWith('http')) return imgUrl;
    return `${SUPABASE_STORAGE_URL}/${imgUrl.startsWith('/') ? imgUrl.substring(1) : imgUrl}`;
  };

  useEffect(() => {
    if (!contractId) {
      setError('ไม่พบรหัสสัญญาเช่าหรือรหัสการจองในระบบ');
      setLoading(false);
      return;
    }

    const fetchContractAndRequests = async () => {
      try {
        setLoading(true);
        let contractJson = null;
        let bookingJsonData = null;

        const [contractRes, bookingRes, carsRes, paymentsRes, reqsRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/contracts/${contractId}`).then(res => res.ok ? res.json() : null).catch(() => null),
          fetch(`${API_BASE_URL}/api/v1/bookings/${contractId}`).then(res => res.ok ? res.json() : null).catch(() => null),
          fetch(`${API_BASE_URL}/api/v1/cars`).then(res => res.json()).catch(() => null),
          fetch(`${API_BASE_URL}/api/payments`).catch(() => null),
          fetch(`${API_BASE_URL}/api/booking-requests`).catch(() => null),
        ]);

        if (contractRes) contractJson = contractRes;
        if (bookingRes) {
          bookingJsonData = bookingRes.data || bookingRes;
          if (!contractJson) contractJson = { data: { booking_id: contractId, booking: bookingJsonData } };
          else if (contractJson.data) {
            contractJson.data.booking = bookingJsonData;
          }
        }

        if (!contractJson) throw new Error('ไม่พบข้อมูลสัญญาเช่าหรือรายการจองในฐานข้อมูล');

        setContract(contractJson);
        const rawData = contractJson.data || contractJson;
        const targetBookingId = rawData.booking_id || rawData.booking?.booking_id || contractId;

        const currentCarId = rawData.booking?.car_id || rawData.car_id || rawData.CarID;
        const allCars = carsRes?.data || carsRes || [];
        const matchedCar = Array.isArray(allCars) ? allCars.find((c: any) => 
          String(c.car_id || c.ID || '').trim().toLowerCase() === String(currentCarId || '').trim().toLowerCase()
        ) : null;

        setFetchedCar(matchedCar || rawData.booking?.car || rawData.car || null);

        let activePayments: any[] = [];
        if (paymentsRes && paymentsRes.ok) {
          const paymentsJson = await paymentsRes.json();
          const allPys = paymentsJson.data || paymentsJson || [];
          activePayments = allPys.filter((p: any) => 
            String(p.booking_id || p.BookingID || '').trim() === String(targetBookingId).trim() ||
            String(p.rental_contract_id || p.RentalContractID || '').trim() === String(rawData.rental_contract_id || '').trim()
          );
          setPaymentsList(activePayments);
        }

        const targetCustomerId = rawData?.customer_id || rawData?.customer?.customer_id || rawData?.booking?.customer_id;
        if (targetCustomerId) {
          fetch(`${API_BASE_URL}/api/driving-licenses/customer/${targetCustomerId}`)
            .then(res => res.json())
            .then(data => data.success && setDrivingLicenseData(data.data))
            .catch(err => console.error(err));
        }

        const contractStatus = (rawData?.contract_status || '').toLowerCase();
        if (contractStatus === 'cancelled') setIsContractCancelled(true);
        else if (contractStatus === 'complete' || contractStatus === 'completed') setIsContractCompleted(true);
        else if (contractStatus === 'active') setIsContractActive(true);

        if (reqsRes && reqsRes.ok) {
          const reqsJson = await reqsRes.json();
          const allReqs = reqsJson.data || [];
          setAllRequestsList(allReqs);

          const cancelReqs = allReqs.filter((r: any) => 
            (r.booking_id === targetBookingId || r.booking_id === rawData.booking_id) &&
            (r.request_type === 'Cancel' || r.request_type === 'Cancellation') &&
            ['completed', 'success', 'complete', 'approved'].includes((r.approval_status || '').toLowerCase())
          );

          if (cancelReqs.length > 0) {
            setIsContractCancelled(true);
            setCancelledRequestInfo({ ...cancelReqs[cancelReqs.length - 1], refund_amount: cancelReqs[cancelReqs.length - 1].approval_result?.refund_amount ?? cancelReqs[cancelReqs.length - 1].refund_amount ?? 0 });
          }

          const matchingReqs = allReqs.filter((r: any) => 
            (r.booking_id === targetBookingId || r.booking_id === rawData.booking_id) &&
            ['change', 'changedate', 'changecar', 'change_car'].includes((r.request_type || '').toLowerCase()) &&
            !['completed', 'success', 'complete'].includes((r.approval_status || '').toLowerCase())
          );
          matchingReqs.sort((a: any, b: any) => new Date(b.request_date).getTime() - new Date(a.request_date).getTime());
          if (matchingReqs.length > 0) setPendingChangeReq(matchingReqs[0]);
        }
      } catch (err: any) { setError(err.message || 'เกิดข้อผิดพลาดในการดึงข้อมูล'); } 
      finally { setLoading(false); }
    };

    fetchContractAndRequests();
  }, [contractId]);

  const rawData = contract?.data || contract;

  const calculateDays = (start?: string, end?: string) => {
    const startStr = start || rawData?.rental_start_date || rawData?.start_date_time || rawData?.booking?.start_date_time;
    const endStr = end || rawData?.rental_end_date || rawData?.end_date_time || rawData?.booking?.end_date_time;
    if (!startStr || !endStr) return 1;
    const diffDays = Math.ceil((new Date(endStr).getTime() - new Date(startStr).getTime()) / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 1;
  };

  const formatThaiDate = (dateStr?: string) => dateStr ? new Date(dateStr).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
  const formatDateOnly = (dateStr?: string) => dateStr ? String(dateStr).substring(0, 10) : '-';

  const originalStartDate = rawData?.rental_start_date || rawData?.start_date_time || rawData?.booking?.start_date_time;
  const originalEndDate = rawData?.rental_end_date || rawData?.end_date_time || rawData?.booking?.end_date_time;
  
  const effectivePendingChangeReq = pendingChangeReq && !['rejected', 'reject', 'cancelled'].includes((pendingChangeReq.approval_status || '').toLowerCase()) ? pendingChangeReq : null; 
  const effectiveStartDate = effectivePendingChangeReq?.req_new_start_date || originalStartDate;
  const effectiveEndDate = effectivePendingChangeReq?.req_new_end_date || originalEndDate;
  
  const rentalDays = effectivePendingChangeReq 
    ? calculateDays(effectiveStartDate, effectiveEndDate) 
    : Number(rawData?.rental_days ?? rawData?.booking?.rental_days ?? calculateDays(effectiveStartDate, effectiveEndDate));

  const activeCar = rawData?.booking?.car || fetchedCar || rawData?.car;
  const activeCarModel = rawData?.booking?.car_model || activeCar?.car_model || activeCar?.CarModel;

  // 📌 ปรับให้ดึงเรทราคาจาก Booking (ที่คำนวณตาม Pricing Policy ตอนจองแล้ว) มาเป็นอันดับแรก
  const carRateFromApi = Number(
    rawData?.booking?.rental_rate ||
    rawData?.rental_rate ||
    activeCar?.rental_rate_per_day ||
    activeCarModel?.rental_rate_per_day ||
    2500
  );
  const rentalRatePerDay = carRateFromApi;

  const baseRentalFee = rentalRatePerDay * rentalDays;
  const rentalDiscountRate = Number(rawData?.rental_discount_rate ?? rawData?.booking?.rental_discount_rate ?? 0);
  const rentalDiscountAmount = Number(rawData?.rental_discount_amount ?? rawData?.booking?.rental_discount_amount ?? 0);
  const finalRentalFee = Math.max(0, baseRentalFee - rentalDiscountAmount);

  const allPayments = [...(contract?.payments || rawData?.payments || rawData?.booking?.payments || []), ...paymentsList];
  
  const depositRate = Number(rawData?.deposit_rate ?? rawData?.booking?.deposit_rate ?? 30);
  const depositAmount = finalRentalFee * (depositRate / 100); 

  // 📌 แยกแยะเงื่อนไข 4 กรณี: หักลดเฉพาะ Case 2 (รถถูกลง/Approved) และ Case 3 (รถแพงขึ้น/จ่ายเพิ่ม/Rejected) เท่านั้น
  let overpaidDepositCredit = 0;
  
  // กรณีที่ 2: ได้รับอนุมัติและเปลี่ยนเป็นรถถูกลง (มีข้อความระบุให้นำไปหักค่ารถวันรับจริง)
  if (pendingChangeReq && !['rejected', 'reject', 'cancelled'].includes((pendingChangeReq.approval_status || '').toLowerCase())) {
    const reasonStr = pendingChangeReq.request_reason || '';
    if (reasonStr.includes('นำไปหักค่ารถวันรับจริง') || reasonStr.includes('ส่วนต่างที่จ่ายเกิน')) {
      const match = reasonStr.match(/฿\s*([\d,]+\.?\d*)/g);
      if (match && match.length > 0) {
        const lastVal = match[match.length - 1].replace(/[^\d.]/g, '');
        overpaidDepositCredit = parseFloat(lastVal) || 0;
      }
    }
  }

  // กรณีที่ 3: ขอเปลี่ยนรถแพงขึ้น จ่ายเงินส่วนต่างเพิ่มแล้ว แต่ถูก Reject -> นำยอดที่จ่ายเพิ่มมาหักลดวันจริงของรถเดิม
  if (overpaidDepositCredit === 0) {
    const targetBookingId = rawData?.booking_id || rawData?.booking?.booking_id || contractId;
    const rejectedChangeReqs = allRequestsList.filter((r: any) => 
      String(r.booking_id || '').trim() === String(targetBookingId).trim() &&
      ['change', 'changedate', 'changecar', 'change_car'].includes((r.request_type || '').toLowerCase()) &&
      ['rejected', 'reject'].includes((r.approval_status || '').toLowerCase())
    );

    if (rejectedChangeReqs.length > 0) {
      // ตรวจสอบว่ามีประวัติการจ่ายมัดจำส่วนต่างเพิ่มเข้ามาจริงหรือไม่ (มีรายการ Paid มากกว่า 1 รายการ)
      const paidDeposits = allPayments.filter((p: any) => {
        const type = String(p?.payment_type || p?.PaymentType || '').toLowerCase();
        const status = String(p?.payment_status || p?.PaymentStatus || '').toLowerCase();
        return type.includes('deposit') && ['paid', 'completed', 'success'].includes(status);
      });

      if (paidDeposits.length > 1) {
        // ตรวจสอบว่าคำร้องที่ถูก Reject นั้นเป็นกรณีที่ผู้ใช้จ่ายเงินเพิ่ม (ไม่ใช่เคสรถถูกลง)
        const matchedReq = rejectedChangeReqs[0];
        const reasonStr = matchedReq.request_reason || '';
        if (reasonStr.includes('ชำระส่วนต่างมัดจำเพิ่มเรียบร้อยแล้ว') || reasonStr.includes('จ่ายเพิ่ม')) {
          const sortedPys = [...paidDeposits].sort((a, b) => new Date(b.CreatedAt || b.created_at || 0).getTime() - new Date(a.CreatedAt || a.created_at || 0).getTime());
          overpaidDepositCredit = Number(sortedPys[0]?.total_amount || sortedPys[0]?.TotalAmount || 0);
        }
      }
    }
  }

  const totalCreditDiscount = overpaidDepositCredit;

  const paidRentalAmount = allPayments
    .filter((p: any) => {
      const pType = String(p?.payment_type || p?.PaymentType || '').toLowerCase();
      const pStatus = String(p?.payment_status || p?.PaymentStatus || '').toLowerCase();
      return (pType.includes('rental') || pType.includes('fee') || pType === 'full') && !pType.includes('deposit') && ['paid', 'completed', 'success'].includes(pStatus);
    })
    .reduce((sum, p) => sum + Number(p?.total_amount || p?.TotalAmount || 0), 0);

  const calculatedRemaining = (isContractCancelled || isContractCompleted) ? 0 : (finalRentalFee - paidRentalAmount - totalCreditDiscount);
  const remainingTotalAmount = Math.max(0, calculatedRemaining);

  const getStatusConfig = (status?: string) => {
    if (isContractCompleted || status?.toUpperCase() === 'COMPLETE' || status?.toUpperCase() === 'COMPLETED') return { label: 'เสร็จสิ้น', color: '#059669', borderColor: '#A7F3D0', bgColor: '#ECFDF5' };
    if (isContractCancelled || status?.toUpperCase() === 'CANCELLED') return { label: 'ยกเลิกสัญญาแล้ว', color: '#DC2626', borderColor: '#FECACA', bgColor: '#FEF2F2' };
    switch (status?.toUpperCase()) {
      case 'ACTIVE': return { label: 'ใช้งานอยู่', color: '#2563EB', borderColor: '#BFDBFE', bgColor: '#EFF6FF' };
      case 'PENDING': return { label: 'รอดำเนินการ', color: '#D97706', borderColor: '#FDE68A', bgColor: '#FFFBEB' };
      default: return { label: status || 'รอดำเนินการ', color: '#D97706', borderColor: '#FDE68A', bgColor: '#FFFBEB' };
    }
  };

  const getPaymentStatusConfig = () => {
    if (isContractCompleted) return { label: 'ชำระเงินครบแล้ว (เสร็จสิ้น)', color: '#059669', bgColor: '#ECFDF5' };
    if (isContractCancelled) return { label: 'สัญญาถูกยกเลิกแล้ว', color: '#DC2626', bgColor: '#FEF2F2' };
    if (remainingTotalAmount > 0) return { label: 'ยังชำระไม่ครบ (ค้างชำระ)', color: '#D97706', bgColor: '#FFFBEB' };
    return { label: 'ชำระเงินครบแล้ว', color: '#059669', bgColor: '#ECFDF5' };
  };

  const paymentStatusInfo = getPaymentStatusConfig();
  const statusInfo = getStatusConfig(rawData?.contract_status);

  const handleSaveContract = async () => {
    if (!contract || isContractCancelled || isContractCompleted) return;
    if (isContractActive && !effectivePendingChangeReq) return;

    if (remainingTotalAmount > 0) {
      alert('สัญญาเช่ายังมียอดค้างชำระ กรุณาชำระเงินให้ครบถ้วนก่อนบันทึกสัญญา');
      navigate(`/payment?contract_id=${rawData?.rental_contract_id || ''}&booking_id=${rawData?.booking_id || contractId}&tab=2`);
      return;
    }
    try {
      setIsSubmitting(true);
      const targetStartDate = effectivePendingChangeReq?.req_new_start_date || originalStartDate;
      const targetEndDate = effectivePendingChangeReq?.req_new_end_date || originalEndDate;
      let targetContractId = rawData?.rental_contract_id || `RC-2026-${Math.floor(100 + Math.random() * 900)}`;

      const createRes = await fetch(`${API_BASE_URL}/api/contracts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rental_contract_id: targetContractId,
          contract_date: new Date().toISOString(),
          rental_start_date: new Date(targetStartDate).toISOString(),
          rental_end_date: new Date(targetEndDate).toISOString(),
          base_rental_fee: finalRentalFee,
          deposit_amount: depositAmount,
          booking_id: rawData?.booking_id || rawData?.booking?.booking_id || contractId,
          customer_id: rawData?.customer_id || rawData?.customer?.customer_id || rawData?.booking?.customer_id || 'CUS-001',
          car_id: activeCar?.car_id || rawData?.booking?.car_id || 'CAR-001',
          employee_id: currentEmployee.employeeId,
        }),
      });

      if (!createRes.ok) throw new Error((await createRes.json()).error || 'ไม่สามารถสร้างสัญญาเช่าลงในระบบได้');

      if (effectivePendingChangeReq?.request_id) {
        await fetch(`${API_BASE_URL}/api/booking-requests/${effectivePendingChangeReq.request_id}/approval`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ decision: 'Completed', decision_reason: 'บันทึกสัญญาและชำระเงินเรียบร้อยแล้ว', manager_id: currentEmployee.employeeId }),
        }).catch(() => null);
      }

      await fetch(`${API_BASE_URL}/api/contracts/${targetContractId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contract_status: 'Active' }),
      });

      alert(`บันทึกและสร้างสัญญาเช่า ${targetContractId} เรียบร้อยแล้ว`);
      navigate('/contract', { state: { refresh: true }, replace: true });
    } catch (err: any) { alert(err.message || 'ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้'); } 
    finally { setIsSubmitting(false); }
  };

  const customer = rawData?.customer || rawData?.booking?.customer;
  const user = customer?.user;
  const customerFullName = user?.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : (drivingLicenseData?.full_name_on_license || 'Tony Stark');
  const nationalId = customer?.national_id || user?.national_id || '9876543210987';
  const phoneNumber = user?.phone_number || '0899998888';
  const email = user?.email || 'tony@example.com';

  const car = activeCar;
  const carModel = activeCarModel;
  const carTitle = carModel ? `${carModel.brand || ''} ${carModel.model_name || ''}`.trim() : 'Mazda CX-30';
  const carColor = car?.color || 'White';
  const licensePlate = car?.license_plate || '2กข-3669';
  const carImage = formatSupabaseImageUrl(car?.car_image || car?.image_url || carModel?.image_url || carModel?.car_image);

  const fuelType = car?.fuel_type || carModel?.fuel_type || 'Hybrid';
  const transmission = car?.transmission || carModel?.transmission || 'Auto';
  const bodyType = car?.body_type || carModel?.body_type || carModel?.category || 'SUV';
  const seats = car?.car_model?.capacity || car?.seats || carModel?.capacity || 5;

  const booking = rawData?.booking;
  const pickupBranch = booking?.pickup_location?.location_name || booking?.pickup_location?.name || rawData?.pickup_location?.name || 'สาขาหลัก (Main Branch)';
  const returnBranch = booking?.return_location?.location_name || booking?.return_location?.name || rawData?.return_location?.name || 'สาขาหลัก (Main Branch)';
  const displayBookingId = rawData?.booking_id || rawData?.booking?.booking_id || contractId;

  const isSaveDisabled = isSubmitting || isContractCancelled || isContractCompleted || (isContractActive && !effectivePendingChangeReq);

  return (
    <Box sx={{ bgcolor: '#F8F9FA', minHeight: '100vh', py: { xs: 3, md: 4.5 }, px: { xs: 2, md: 5 } }}>
      <Box sx={{ maxWidth: 1200, mx: 'auto', width: '100%' }}>
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: { sm: 'center' }, mb: 4, gap: 2.5 }}>
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
              <Typography variant="h5" sx={{ fontWeight: 900, color: '#0F172A', letterSpacing: -0.5 }}>สร้างสัญญาใหม่</Typography>
              <Chip label="ระบบจัดการสัญญา" size="small" sx={{ bgcolor: '#FEE2E2', color: '#CD0D13', fontWeight: 700, fontSize: '0.75rem', border: '1px solid #FECACA', borderRadius: '8px', px: 0.5 }} />
            </Box>
            <Typography variant="body2" sx={{ color: '#64748B', fontSize: '0.9rem' }}>ตรวจสอบข้อมูลผู้เช่า ยานพาหนะ และรายละเอียดค่าใช้จ่ายก่อนออกสัญญาเช่า</Typography>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Button
              variant="contained"
              startIcon={<SendIcon sx={{ fontSize: '1.05rem !important', transform: 'rotate(-25deg)', mb: 0.2 }} />}
              onClick={handleSaveContract}
              disabled={isSaveDisabled}
              sx={{ bgcolor: '#CD0D13', color: '#FFFFFF', borderRadius: '10px', px: 3, py: 0.8, fontWeight: 700, fontSize: '0.9rem', textTransform: 'none', boxShadow: '0 2px 8px rgba(205, 13, 19, 0.3)', '&:hover': { bgcolor: '#B00B10' }, '&.Mui-disabled': { bgcolor: '#E2E8F0', color: '#94A3B8', boxShadow: 'none' } }}
            >
              {isContractCompleted ? 'เสร็จสิ้นแล้ว' : isContractCancelled ? 'ยกเลิกแล้ว' : (isContractActive && !effectivePendingChangeReq) ? 'กำลังใช้งานอยู่' : (isSubmitting ? 'กำลังบันทึก...' : 'บันทึกสัญญา')}
            </Button>
          </Box>
        </Box>

        {loading && <Box sx={{ display: 'flex', justifyContent: 'center', py: 12 }}><CircularProgress sx={{ color: '#CD0D13' }} size={45} /></Box>}
        {error && <Alert severity="error" sx={{ mb: 4, borderRadius: '16px' }}>{error}</Alert>}

        {!loading && contract && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1.2fr' }, gap: 3.5 }}>
              <Paper elevation={0} sx={{ p: 3.5, borderRadius: '20px', border: '1px solid #E2E8F0', bgcolor: '#FFFFFF', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                      <IconButton onClick={() => navigate('/contract')} sx={{ bgcolor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', p: 0.9 }}>
                        <ArrowBackIosNewIcon sx={{ fontSize: 16, color: '#0F172A', ml: '3px' }} />
                      </IconButton>
                      <Typography variant="body2" sx={{ color: '#64748B', fontWeight: 700 }}>{rawData?.rental_contract_id ? `#${rawData.rental_contract_id}` : `(ยังไม่มีเลขสัญญา)`}</Typography>
                    </Box>
                    <Chip label={statusInfo.label} size="small" sx={{ bgcolor: statusInfo.bgColor, color: statusInfo.color, fontWeight: 700, fontSize: '0.75rem', border: `1px solid ${statusInfo.borderColor}`, borderRadius: '8px', px: 0.5 }} />
                  </Box>
                  <Typography variant="h4" sx={{ fontWeight: 900, color: '#0F172A', my: 1.5, letterSpacing: -0.5 }}>#{displayBookingId}</Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mt: 2, flexWrap: 'wrap' }}>
                    <Typography variant="body2" sx={{ color: '#475569', fontWeight: 600 }}>พนักงานที่ดูแล : {currentEmployee.name}</Typography>
                    <Chip label={currentEmployee.employeeId} size="small" sx={{ height: 22, fontSize: '11px', fontWeight: 700, bgcolor: '#F1F5F9', color: '#475569', borderRadius: '6px' }} />
                  </Box>
                </Box>
                <Box sx={{ mt: 3, pt: 2.5, borderTop: '1px solid #F1F5F9' }}>
                  <Typography variant="caption" sx={{ color: '#94A3B8', display: 'block', fontWeight: 500 }}>วันที่บันทึกร่างสัญญา</Typography>
                  <Typography variant="body2" sx={{ color: '#0F172A', fontWeight: 700, mt: 0.2 }}>{formatThaiDate(rawData?.contract_date || rawData?.rental_start_date)}</Typography>
                </Box>
              </Paper>

              <Paper elevation={0} sx={{ p: 3.5, borderRadius: '20px', border: '1px solid #E2E8F0', bgcolor: '#FFFFFF', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0F172A' }}>รายละเอียดค่าใช้จ่าย</Typography>
                  <Chip icon={<ReceiptLongOutlinedIcon sx={{ fontSize: '16px !important', color: `${paymentStatusInfo.color} !important` }} />} label={paymentStatusInfo.label} size="small" sx={{ bgcolor: paymentStatusInfo.bgColor, color: paymentStatusInfo.color, fontWeight: 700, fontSize: '0.75rem', borderRadius: '8px', px: 0.5, border: '1px solid rgba(0,0,0,0.05)' }} />
                </Box>
                
                <Stack spacing={1.5}>
                  <Box sx={{ p: 1.5, px: 2, borderRadius: '14px', bgcolor: '#F8FAFC', border: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                      <Avatar sx={{ bgcolor: '#EFF6FF', color: '#2563EB', width: 36, height: 36, borderRadius: '10px' }}><DirectionsCarIcon sx={{ fontSize: 20 }} /></Avatar>
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#0F172A' }}>ค่าเช่ารถยนต์ ({rentalDays} วัน)</Typography>
                        <Typography variant="caption" sx={{ color: '#64748B' }}>{isContractCancelled ? 'สัญญาถูกยกเลิก (งดเก็บค่าเช่า)' : `อัตราวันละ ฿${rentalRatePerDay.toLocaleString()}`}</Typography>
                      </Box>
                    </Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0F172A' }}>฿{baseRentalFee.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Typography>
                  </Box>

                  {rentalDiscountAmount > 0 && (
                    <Box sx={{ p: 1.5, px: 2, borderRadius: '14px', bgcolor: '#FEF2F2', border: '1px solid #FEE2E2', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                        <Avatar sx={{ bgcolor: '#FEE2E2', color: '#EF4444', width: 36, height: 36, borderRadius: '10px' }}><LocalOfferOutlinedIcon sx={{ fontSize: 20 }} /></Avatar>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#EF4444' }}>ส่วนลดค่าเช่า ({rentalDiscountRate}%)</Typography>
                      </Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#EF4444' }}>-฿{rentalDiscountAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Typography>
                    </Box>
                  )}

                  {/* 📌 แสดงรายการเครดิตเฉพาะ Case 2 และ Case 3 เท่านั้น */}
                  {overpaidDepositCredit > 0 && (
                    <Box sx={{ p: 1.5, px: 2, borderRadius: '14px', bgcolor: '#ECFDF5', border: '1px solid #A7F3D0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                        <Avatar sx={{ bgcolor: '#A7F3D0', color: '#059669', width: 36, height: 36, borderRadius: '10px' }}><DiscountRoundedIcon sx={{ fontSize: 20 }} /></Avatar>
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 700, color: '#059669' }}>เครดิตเงินมัดจำ / ส่วนต่างที่จ่ายไว้</Typography>
                          <Typography variant="caption" sx={{ color: '#047857' }}>นำมาหักลดจากค่าเช่าในวันรับรถจริง</Typography>
                        </Box>
                      </Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#059669' }}>-฿{overpaidDepositCredit.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Typography>
                    </Box>
                  )}

                  <Box sx={{ p: 1.5, px: 2, borderRadius: '14px', bgcolor: '#F8FAFC', border: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                      <Avatar sx={{ bgcolor: '#ECFDF5', color: '#059669', width: 36, height: 36, borderRadius: '10px' }}><SecurityIcon sx={{ fontSize: 20 }} /></Avatar>
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#0F172A' }}>เงินมัดจำความเสียหาย ({depositRate}%)</Typography>
                        <Typography variant="caption" sx={{ color: '#059669', fontWeight: 600 }}>ประกันความเสียหายเบื้องต้น (คืนเงินได้)</Typography>
                      </Box>
                    </Box>
                    <Box sx={{ textAlign: 'right' }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#059669' }}>฿{depositAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Typography>
                    </Box>
                  </Box>
                </Stack>

                <Box sx={{ mt: 2.5, p: 2, bgcolor: '#0F172A', color: '#FFFFFF', borderRadius: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)' }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#94A3B8' }}>ยอดคงเหลือที่ต้องชำระ:</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 900, color: remainingTotalAmount === 0 ? '#34D399' : '#FDA4AF' }}>฿{remainingTotalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Typography>
                </Box>
              </Paper>
            </Box>

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1.6fr' }, gap: 3.5, alignItems: 'stretch' }}>
              <Paper elevation={0} sx={{ p: 3.5, borderRadius: '20px', border: '1px solid #E2E8F0', bgcolor: '#FFFFFF', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0F172A', mb: 2.5 }}>ข้อมูลผู้เช่า</Typography>
                  <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mb: 3 }}>
                    <Avatar sx={{ bgcolor: '#FEE2E2', color: '#CD0D13', width: 48, height: 48, borderRadius: '14px' }}><PersonOutlinedIcon sx={{ fontSize: 26 }} /></Avatar>
                    <Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0F172A' }}>{customerFullName}</Typography>
                      <Chip label="Member #001" size="small" sx={{ height: 20, fontSize: '10px', fontWeight: 700, bgcolor: '#F1F5F9', color: '#475569', borderRadius: '4px', mt: 0.3 }} />
                    </Box>
                  </Box>
                  <Stack spacing={1.8} sx={{ fontSize: '0.875rem' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', pb: 1.2, borderBottom: '1px solid #F1F5F9' }}><Typography sx={{ color: '#64748B', fontSize: '0.85rem' }}>ชื่อ-นามสกุล</Typography><Typography sx={{ fontWeight: 700, color: '#0F172A', fontSize: '0.85rem' }}>{customerFullName}</Typography></Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', pb: 1.2, borderBottom: '1px solid #F1F5F9' }}><Typography sx={{ color: '#64748B', fontSize: '0.85rem' }}>เลขบัตรประชาชน</Typography><Typography sx={{ fontWeight: 700, color: '#0F172A', fontSize: '0.85rem' }}>{nationalId}</Typography></Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', pb: 1.2, borderBottom: '1px solid #F1F5F9' }}><Typography sx={{ color: '#64748B', fontSize: '0.85rem' }}>เบอร์ติดต่อ</Typography><Typography sx={{ fontWeight: 700, color: '#0F172A', fontSize: '0.85rem' }}>{phoneNumber}</Typography></Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', pb: 1.2, borderBottom: '1px solid #F1F5F9' }}><Typography sx={{ color: '#64748B', fontSize: '0.85rem' }}>Email</Typography><Typography sx={{ fontWeight: 700, color: '#0F172A', fontSize: '0.85rem' }}>{email}</Typography></Box>
                  </Stack>
                </Box>
                <Box sx={{ mt: 3, p: 1.8, bgcolor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 600 }}>สถานะการยืนยันตัวตน</Typography>
                  <Chip label="Verified Customer" size="small" sx={{ bgcolor: '#ECFDF5', color: '#059669', fontWeight: 700, fontSize: '11px', height: 22 }} />
                </Box>
              </Paper>

              <Paper elevation={0} sx={{ p: 3.5, borderRadius: '20px', border: '1px solid #E2E8F0', bgcolor: '#FFFFFF' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 1 }}><VerifiedUserOutlinedIcon sx={{ color: '#059669', fontSize: 22 }} /> ตรวจสอบใบอนุญาตขับขี่</Typography>
                  <Chip label="✓ ยืนยันถูกต้อง" size="small" sx={{ bgcolor: '#ECFDF5', color: '#059669', fontWeight: 700, fontSize: '0.75rem', border: '1px solid #A7F3D0', borderRadius: '6px' }} />
                </Box>
                {drivingLicenseData?.document_file_path && (
                  <Box sx={{ mb: 2.5, textAlign: 'center' }}>
                    <Box component="img" src={drivingLicenseData.document_file_path} alt="Driving License" sx={{ width: '100%', maxHeight: '160px', objectFit: 'contain', borderRadius: '12px', border: '1px solid #CBD5E1', p: 1, bgcolor: '#F8FAFC' }} />
                    <Typography variant="caption" sx={{ color: '#64748B', mt: 0.8, display: 'block', fontWeight: 600 }}>ชื่อบนบัตร: {drivingLicenseData.full_name_on_license}</Typography>
                  </Box>
                )}
                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr', gap: 2 }}>
                  <TextField label="ประเภทใบขับขี่" size="small" value={drivingLicenseData?.license_type || '-'} slotProps={{ input: { readOnly: true } }} fullWidth />
                  <TextField label="เลขที่ใบขับขี่" size="small" value={drivingLicenseData?.license_number || '-'} slotProps={{ input: { readOnly: true } }} fullWidth />
                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
                    <TextField label="วันที่ออกใบอนุญาต" size="small" value={formatDateOnly(drivingLicenseData?.issue_date)} slotProps={{ input: { readOnly: true } }} fullWidth />
                    <TextField label="วันหมดอายุ" size="small" value={formatDateOnly(drivingLicenseData?.expiry_date)} slotProps={{ input: { readOnly: true } }} fullWidth />
                  </Box>
                </Box>
              </Paper>
            </Box>

            <Paper elevation={0} sx={{ p: 3.5, borderRadius: '20px', border: '1px solid #E2E8F0', bgcolor: '#FFFFFF' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0F172A', mb: 2.5 }}>ข้อมูลรถยนต์</Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1.3fr' }, gap: 4, alignItems: 'center' }}>
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 210 }}>
                  <Box component="img" src={carImage} alt={carTitle} sx={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                </Box>
                <Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
                    <Box>
                      <Typography variant="h5" sx={{ fontWeight: 900, color: '#0F172A' }}>{carTitle}</Typography>
                      <Typography variant="body2" sx={{ color: '#64748B', mt: 0.3 }}>สี : <strong>{carColor}</strong> | ป้ายทะเบียน : <strong style={{ color: '#0F172A' }}>{licensePlate}</strong></Typography>
                    </Box>
                    <Typography variant="h5" sx={{ fontWeight: 900, color: '#CD0D13' }}>฿{rentalRatePerDay.toLocaleString()}<Typography component="span" variant="body2" sx={{ color: '#64748B', fontWeight: 600 }}> /วัน</Typography></Typography>
                  </Box>
                  <Divider sx={{ my: 2, borderColor: '#F1F5F9' }} />
                  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1.5 }}>
                    <Box sx={{ p: 1.5, bgcolor: '#F8FAFC', border: '1px solid #F1F5F9', borderRadius: '12px', textAlign: 'center' }}><LocalGasStationOutlinedIcon sx={{ color: '#CD0D13', fontSize: 22, mb: 0.3 }} /><Typography variant="caption" sx={{ display: 'block', color: '#64748B', fontSize: '11px' }}>เชื้อเพลิง</Typography><Typography variant="body2" sx={{ fontWeight: 700, color: '#0F172A' }}>{fuelType}</Typography></Box>
                    <Box sx={{ p: 1.5, bgcolor: '#F8FAFC', border: '1px solid #F1F5F9', borderRadius: '12px', textAlign: 'center' }}><SettingsOutlinedIcon sx={{ color: '#CD0D13', fontSize: 22, mb: 0.3 }} /><Typography variant="caption" sx={{ display: 'block', color: '#64748B', fontSize: '11px' }}>ระบบเกียร์</Typography><Typography variant="body2" sx={{ fontWeight: 700, color: '#0F172A' }}>{transmission}</Typography></Box>
                    <Box sx={{ p: 1.5, bgcolor: '#F8FAFC', border: '1px solid #F1F5F9', borderRadius: '12px', textAlign: 'center' }}><DirectionsCarOutlinedIcon sx={{ color: '#CD0D13', fontSize: 22, mb: 0.3 }} /><Typography variant="caption" sx={{ display: 'block', color: '#64748B', fontSize: '11px' }}>ประเภทรถ</Typography><Typography variant="body2" sx={{ fontWeight: 700, color: '#0F172A' }}>{bodyType}</Typography></Box>
                    <Box sx={{ p: 1.5, bgcolor: '#F8FAFC', border: '1px solid #F1F5F9', borderRadius: '12px', textAlign: 'center' }}><PersonOutlinedIcon sx={{ color: '#CD0D13', fontSize: 22, mb: 0.3 }} /><Typography variant="caption" sx={{ display: 'block', color: '#64748B', fontSize: '11px' }}>ที่นั่ง</Typography><Typography variant="body2" sx={{ fontWeight: 700, color: '#0F172A' }}>{seats} ที่นั่ง</Typography></Box>
                  </Box>
                </Box>
              </Box>
            </Paper>

            <Paper elevation={0} sx={{ p: 3.5, borderRadius: '20px', border: '1px solid #E2E8F0', bgcolor: '#FFFFFF' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0F172A', mb: 2.5 }}>กำหนดการและสถานที่รับ-ส่งคืน</Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(5, 1fr)' }, gap: 2 }}>
                <Box sx={{ p: 2, bgcolor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '14px' }}><Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, color: '#64748B', mb: 0.5 }}><CalendarMonthOutlinedIcon sx={{ fontSize: 16 }} /><Typography variant="caption" sx={{ fontWeight: 700 }}>วันที่เริ่มต้น</Typography></Box><Typography variant="body2" sx={{ fontWeight: 800, color: '#0F172A' }}>{formatDateOnly(effectiveStartDate)}</Typography></Box>
                <Box sx={{ p: 2, bgcolor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '14px' }}><Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, color: '#64748B', mb: 0.5 }}><CalendarMonthOutlinedIcon sx={{ fontSize: 16 }} /><Typography variant="caption" sx={{ fontWeight: 700 }}>วันที่สิ้นสุด</Typography></Box><Typography variant="body2" sx={{ fontWeight: 800, color: '#0F172A' }}>{formatDateOnly(effectiveEndDate)}</Typography></Box>
                <Box sx={{ p: 2, bgcolor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '14px' }}><Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, color: '#64748B', mb: 0.5 }}><LocationOnOutlinedIcon sx={{ fontSize: 16, color: '#CD0D13' }} /><Typography variant="caption" sx={{ fontWeight: 700 }}>สถานที่รับรถ</Typography></Box><Typography variant="body2" sx={{ fontWeight: 800, color: '#0F172A' }} noWrap>{pickupBranch}</Typography></Box>
                <Box sx={{ p: 2, bgcolor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '14px' }}><Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, color: '#64748B', mb: 0.5 }}><LocationOnOutlinedIcon sx={{ fontSize: 16, color: '#CD0D13' }} /><Typography variant="caption" sx={{ fontWeight: 700 }}>สถานที่ส่งคืน</Typography></Box><Typography variant="body2" sx={{ fontWeight: 800, color: '#0F172A' }} noWrap>{returnBranch}</Typography></Box>
                <Box sx={{ p: 2, bgcolor: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '14px' }}><Box sx={{ display: 'flex', alignItems: 'center,', gap: 0.8, color: '#CD0D13', mb: 0.5 }}><AccessTimeOutlinedIcon sx={{ fontSize: 16 }} /><Typography variant="caption" sx={{ fontWeight: 700 }}>ระยะเวลาเช่า</Typography></Box><Typography variant="body2" sx={{ fontWeight: 900, color: '#991B1B' }}>{rentalDays} วัน</Typography></Box>
              </Box>
            </Paper>
          </Box>
        )}
      </Box>
    </Box>
  );
}