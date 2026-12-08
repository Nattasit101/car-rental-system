// frontend/src/pages/Contract.tsx
import { useState, useEffect } from 'react';
import { Box, Typography, TextField, Button, CircularProgress, Alert, Chip } from '@mui/material';
import ContractCard from '../components/ContractCard';

const API_BASE_URL = 'http://localhost:8080';
const SUPABASE_PROJECT_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_BUCKET = 'car-rental';
const SUPABASE_STORAGE_URL = `${SUPABASE_PROJECT_URL}/storage/v1/object/public/${SUPABASE_BUCKET}`;

export default function Contract() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [pendingRequestsMap, setPendingRequestsMap] = useState<Record<string, any>>({});
  const [approvedChangeReqsMap, setApprovedChangeReqsMap] = useState<Record<string, any>>({});
  const [cancelledReqsMap, setCancelledReqsMap] = useState<Record<string, any>>({});
  const [completedChangeReqsMap, setCompletedChangeReqsMap] = useState<Record<string, boolean>>({});
  const [allRequestsList, setAllRequestsList] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const filterOptions = [
    { key: 'ALL', label: 'สัญญาทั้งหมด' },
    { key: 'ACTIVE', label: 'ใช้งานอยู่' },
    { key: 'PENDING', label: 'รอดำเนินการ' },
    { key: 'REQUESTED', label: 'มีคำร้องรอพิจารณา' },
    { key: 'COMPLETE', label: 'เสร็จสิ้น' },
    { key: 'CANCELLED', label: 'ยกเลิก' },
  ];

  const fetchBookingsAndRequests = async () => {
    try {
      setLoading(true);
      const [contractsRes, requestsRes, carsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/contracts`),
        fetch(`${API_BASE_URL}/api/booking-requests`).catch(() => null),
        fetch(`${API_BASE_URL}/api/v1/cars`).catch(() => null),
      ]);

      if (!contractsRes.ok) throw new Error('ไม่สามารถดึงข้อมูลสัญญาเช่าได้');
      const contractsJson = await contractsRes.json();
      
      let allCars: any[] = [];
      if (carsRes && carsRes.ok) {
        const carJson = await carsRes.json();
        allCars = carJson.data || carJson || [];
      }

      const rawContractsList = contractsJson.data || contractsJson || [];
      const enrichedContracts = rawContractsList.map((item: any) => {
        const bookingObj = item.booking || item;
        const assignedCarId = bookingObj?.car_id || item.car_id;
        
        if (assignedCarId) {
          const foundCar = allCars.find((c: any) => String(c.car_id || c.ID || '').trim() === String(assignedCarId).trim());
          if (foundCar) {
            if (item.booking) {
              item.booking.car = foundCar;
              item.booking.car_model = foundCar.car_model || foundCar.CarModel;
            } else {
              item.car = foundCar;
              item.car_model = foundCar.car_model || foundCar.CarModel;
            }
          }
        }
        return item;
      });

      setBookings(enrichedContracts);

      if (requestsRes && requestsRes.ok) {
        const requestsJson = await requestsRes.json();
        const reqs = requestsJson.data || [];
        setAllRequestsList(reqs);

        const reqMap: Record<string, any> = {}, approvedChangeMap: Record<string, any> = {}, cancelledMap: Record<string, any> = {}, completedChangeMap: Record<string, boolean> = {};

        reqs.forEach((req: any) => {
          if (req.approval_status === 'Pending') reqMap[req.booking_id] = req;
          const status = (req.approval_status || '').toLowerCase();
          
          if (['change', 'changedate', 'changecar', 'change_car'].includes((req.request_type || '').toLowerCase())) {
            if (status === 'approved') approvedChangeMap[req.booking_id] = req;
            if (['completed', 'success', 'approved'].includes(status)) completedChangeMap[req.booking_id] = true;
          }
          if (['cancel', 'cancellation'].includes(req.request_type?.toLowerCase()) && ['approved', 'completed', 'success'].includes(status)) {
            cancelledMap[req.booking_id] = { ...req, refund_amount: req.approval_result?.refund_amount ?? req.refund_amount ?? 0 };
          }
        });

        setPendingRequestsMap(reqMap);
        setApprovedChangeReqsMap(approvedChangeMap);
        setCancelledReqsMap(cancelledMap);
        setCompletedChangeReqsMap(completedChangeMap);
      }
    } catch (err: any) { setError(err.message || 'เกิดข้อผิดพลาดในการโหลดข้อมูล'); } 
    finally { setLoading(false); }
  };

  useEffect(() => { fetchBookingsAndRequests(); }, []);

  const getCustomerFullName = (item: any) => item.customer?.user?.first_name ? `${item.customer.user.first_name} ${item.customer.user.last_name || ''}`.trim() : (item.customer?.driving_license?.full_name_on_license || 'ลูกค้าทั่วไป');
  const formatSupabaseImageUrl = (imgUrl?: string) => !imgUrl ? 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=500' : (imgUrl.startsWith('http') ? imgUrl : `${SUPABASE_STORAGE_URL}/${imgUrl.startsWith('/') ? imgUrl.substring(1) : imgUrl}`);

  const requestedCount = bookings.filter((b) => Boolean(pendingRequestsMap[b.booking_id])).length;

  const filteredBookings = bookings.filter((item) => {
    const fullName = getCustomerFullName(item).toLowerCase();
    const bookingObj = item.booking || item;
    const carModel = bookingObj.car_model || item.rental_contract?.car?.car_model;
    const carData = bookingObj.car || item.rental_contract?.car;
    const query = searchTerm.toLowerCase();

    const matchesSearch = [item.booking_id, item.rental_contract?.rental_contract_id, fullName, `${carModel?.brand || ''} ${carModel?.model_name || ''}`, carData?.license_plate].some(val => (val || '').toLowerCase().includes(query));

    const hasPendingReq = Boolean(pendingRequestsMap[item.booking_id]);
    const contractStatus = (item.rental_contract?.contract_status || '').toLowerCase();
    const rawBookingStatus = (item.booking_status || '').toLowerCase();

    let itemStatus = 'PENDING';
    if (['complete', 'completed'].includes(contractStatus)) itemStatus = 'COMPLETE';
    else if (rawBookingStatus.includes('deposit unpaid') || rawBookingStatus.includes('pending')) itemStatus = 'PENDING';
    else if (contractStatus === 'active' || rawBookingStatus.includes('confirmed') || rawBookingStatus.includes('rented')) itemStatus = 'ACTIVE';
    else if (['cancelled', 'cancel'].includes(contractStatus) || ['cancelled', 'cancel'].includes(rawBookingStatus) || Boolean(cancelledReqsMap[item.booking_id])) itemStatus = 'CANCELLED';
    else if (hasPendingReq) itemStatus = 'PENDING';

    const matchesStatus = statusFilter === 'ALL' ? true : (statusFilter === 'REQUESTED' ? (hasPendingReq && !['active', 'complete'].includes(contractStatus)) : itemStatus.toUpperCase() === statusFilter.toUpperCase());
    return matchesSearch && matchesStatus;
  });

  const sortedBookings = [...filteredBookings].sort((a, b) => {
    const getWeight = (item: any) => {
      const hasPendingReq = Boolean(pendingRequestsMap[item.booking_id]);
      const contractStatus = (item.rental_contract?.contract_status || '').toLowerCase();
      const rawBookingStatus = (item.booking_status || '').toLowerCase();
      const isCancelled = ['cancelled', 'cancel'].includes(contractStatus) || ['cancelled', 'cancel'].includes(rawBookingStatus) || Boolean(cancelledReqsMap[item.booking_id]);
      const isCompleted = ['complete', 'completed'].includes(contractStatus);

      if (isCancelled || isCompleted) return 4;
      if (contractStatus === 'active') return 3;
      if (hasPendingReq) return 2;
      return 1;
    };
    return getWeight(a) - getWeight(b);
  });

  return (
    <Box sx={{ bgcolor: '#f5f7fa', minHeight: '100vh', py: 4, px: { xs: 2, md: 4, lg: 6 } }}>
      <Box sx={{ maxWidth: 1280, mx: 'auto', width: '100%' }}>
        <Box sx={{ mb: 4 }}>
          <TextField fullWidth placeholder="ค้นหาด้วย เลขที่การจอง, เลขที่สัญญา, ชื่อผู้เช่า, รุ่นรถ หรือ ทะเบียน" size="small" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} sx={{ bgcolor: 'white', mb: 2, borderRadius: 2, '& .MuiOutlinedInput-root': { borderRadius: 2 } }} />
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            {filterOptions.map((item) => {
              const isSelected = statusFilter === item.key;
              const isReq = item.key === 'REQUESTED';
              return (
                <Button key={item.key} size="small" onClick={() => setStatusFilter(item.key)} sx={{ fontWeight: 700, borderRadius: '20px', textTransform: 'none', px: 2.5, py: 0.6, border: '1px solid', bgcolor: isSelected ? (isReq ? '#ea580c !important' : '#CD0D13 !important') : '#ffffff !important', borderColor: isSelected ? (isReq ? '#ea580c !important' : '#CD0D13 !important') : (isReq && requestedCount > 0 ? '#fdba74 !important' : '#cbd5e1 !important'), color: isSelected ? '#ffffff !important' : (isReq && requestedCount > 0 ? '#c2410c !important' : '#475569 !important'), boxShadow: isSelected ? (isReq ? '0 2px 8px rgba(234, 88, 12, 0.3)' : '0 2px 8px rgba(205, 13, 19, 0.25)') : 'none' }}>
                  {item.label}
                  {isReq && requestedCount > 0 && <Chip label={requestedCount} size="small" sx={{ ml: 1, height: 18, fontSize: '11px', fontWeight: 800, bgcolor: isSelected ? '#ffffff' : '#ffedd5', color: isSelected ? '#ea580c' : '#c2410c' }} />}
                </Button>
              );
            })}
          </Box>
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          {loading && <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress color="error" /></Box>}
          {error && <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>{error}</Alert>}
          {!loading && !error && sortedBookings.length === 0 && (
            <Box sx={{ bgcolor: 'white', p: 8, textAlign: 'center', borderRadius: 3, border: '1px dashed #cbd5e1' }}><Typography color="text.secondary" sx={{ fontWeight: 600 }}>ไม่พบข้อมูลรายการจองหรือสัญญาเช่าที่ตรงกับเงื่อนไข</Typography></Box>
          )}

          {!loading && !error && sortedBookings.map((item) => {
            const bookingObj = item.booking || item;
            const carModel = bookingObj.car_model || item.rental_contract?.car?.car_model;
            const carData = bookingObj.car || item.rental_contract?.car;
            const contract = item.rental_contract;

            const carFullName = carModel ? `${carModel.brand || ''} ${carModel.model_name || ''}`.trim() : (carData?.car_model ? `${carData.car_model.brand || ''} ${carData.car_model.model_name || ''}`.trim() : 'Honda Civic');
            
            const dailyRate = Number(
              bookingObj?.rental_rate || 
              bookingObj?.RentalRate || 
              item?.rental_rate || 
              carData?.rental_rate_per_day || 
              carModel?.rental_rate_per_day || 
              0
            );

            const matchingReq = allRequestsList.find((r: any) => r.booking_id === item.booking_id && ['change', 'changedate', 'changecar', 'change_car'].includes(r.request_type?.toLowerCase()) && ['completed', 'success', 'complete', 'approved'].includes((r.approval_status || '').toLowerCase()));
            const approvedReq = approvedChangeReqsMap[item.booking_id], cancelledReq = cancelledReqsMap[item.booking_id], hasCompletedChange = Boolean(completedChangeReqsMap[item.booking_id]), contractStatus = (contract?.contract_status || '').toLowerCase();
            
            const hasPendingReq = Boolean(pendingRequestsMap[item.booking_id]);
            const reqType = (matchingReq?.request_type || approvedReq?.request_type || '').toLowerCase();
            const isChangeCar = reqType === 'changecar' || reqType === 'change_car';
            const isChangeDate = reqType === 'change' || reqType === 'changedate' || reqType === 'change_date';

            const isWaitingForPaymentOrSave = Boolean(approvedReq) && !hasCompletedChange && contractStatus !== 'active';

            const displayStartDate = (contractStatus === 'active' || hasCompletedChange) ? (contract?.rental_start_date || matchingReq?.req_new_start_date || bookingObj.start_date_time) : (isWaitingForPaymentOrSave ? (contract?.rental_start_date || bookingObj.start_date_time) : (matchingReq?.req_new_start_date || contract?.rental_start_date || bookingObj.start_date_time));
            const displayEndDate = (contractStatus === 'active' || hasCompletedChange) ? (contract?.rental_end_date || matchingReq?.req_new_end_date || bookingObj.end_date_time) : (isWaitingForPaymentOrSave ? (contract?.rental_end_date || bookingObj.end_date_time) : (matchingReq?.req_new_end_date || contract?.rental_end_date || bookingObj.end_date_time));

            // 📌 เช็คสถานะโดยอิงจาก booking_status เป็นหลัก หากเป็น Deposit Unpaid ให้เป็นรอดำเนินการเสมอ
            let cardStatus = 'PENDING';
            const rawBookingStatus = (bookingObj.booking_status || '').toLowerCase();

            if (['complete', 'completed'].includes(contractStatus)) {
              cardStatus = 'COMPLETE';
            } else if (rawBookingStatus.includes('deposit unpaid') || rawBookingStatus.includes('pending')) {
              cardStatus = 'PENDING';
            } else if (contractStatus === 'active' || rawBookingStatus.includes('confirmed') || rawBookingStatus.includes('rented')) {
              cardStatus = 'ACTIVE';
            } else if (hasPendingReq || isWaitingForPaymentOrSave) {
              cardStatus = 'PENDING';
            } else if (['cancelled', 'cancel'].includes(contractStatus) || ['cancelled', 'cancel'].includes(rawBookingStatus) || Boolean(cancelledReq)) {
              cardStatus = 'CANCELLED';
            }

            return (
              <ContractCard
                key={item.booking_id}
                id={contract?.rental_contract_id || item.booking_id}
                bookingId={item.booking_id}
                name={getCustomerFullName(item)}
                carName={carFullName}
                carColor={carData?.color || 'White'}
                licensePlate={carData?.license_plate || '1กข-9999'}
                dailyRate={dailyRate}
                fuelType={carData?.fuel_type || carModel?.fuel_type || 'Gasoline'}
                transmission={carData?.transmission || carModel?.transmission || 'Auto'}
                seats={Number(carData?.seats || carModel?.seats || carModel?.capacity || 5)}
                bodyType={carData?.body_type || carModel?.body_type || carModel?.category || 'Sedan'}
                status={cardStatus}
                startDate={displayStartDate}
                endDate={displayEndDate}
                carImage={formatSupabaseImageUrl(carData?.car_image || carData?.image_url || carModel?.image_url || carModel?.car_image)}
                pendingRequest={pendingRequestsMap[item.booking_id] || (isChangeDate ? matchingReq : undefined)} 
                cancelledInfo={cancelledReq}
              />
            );
          })}
        </Box>
      </Box>
    </Box>
  );
}