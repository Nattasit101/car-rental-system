// frontend/src/pages/ReturnCar.tsx
import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Box,
  Typography,
  Button,
  TextField,
  Grid,
  Paper,
  Chip,
  IconButton,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Divider,
  Stack,
  Snackbar,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CameraIcon from '@mui/icons-material/CameraAltOutlined';
import PersonCheckIcon from '@mui/icons-material/HowToRegOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutlined';
import CarIcon from '@mui/icons-material/DirectionsCarOutlined';
import SpeedIcon from '@mui/icons-material/SpeedOutlined';
import GasIcon from '@mui/icons-material/LocalGasStationOutlined';
import LocationIcon from '@mui/icons-material/LocationOnOutlined';
import DamageIcon from '@mui/icons-material/ReportProblemOutlined';
import CleaningIcon from '@mui/icons-material/CleaningServicesOutlined';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import SearchIcon from '@mui/icons-material/Search';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

type CarSideKey = 'front' | 'back' | 'left' | 'right';

export default function ReturnCarPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearched, setIsSearched] = useState(false);
  const [activeContracts, setActiveContracts] = useState<any[]>([]);
  const [promotionData, setPromotionData] = useState<any>(null);
  
  const [contractData, setContractData] = useState({
    contractNo: '',
    plateNo: '',
    carModel: '',
    customerName: '',
    rentalDays: 3,
    dailyRate: 1500,
    depositAmount: 0,
    returnBranch: 'สาขาสำนักงานใหญ่ (ล็อกตามสัญญาจอง)',
    carImage: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=500',
    rentalEndDate: '', 
  });

  // Dynamic state for initial and current mileage
  const [initialMileage, setInitialMileage] = useState<number>(0);
  const [currentMileage, setCurrentMileage] = useState<string>('0');

  const [fuelLevel, setFuelLevel] = useState<string>('Full');
  const [note, setNote] = useState<string>('');
  const [cleanlinessStatus, setCleanlinessStatus] = useState<string>('สะอาด');

  const [inspectionStatus, setInspectionStatus] = useState<'normal' | 'incident'>(() => {
    return (localStorage.getItem('return_inspection_status') as 'normal' | 'incident') || 'normal';
  });

  const [customDamageName, setCustomDamageName] = useState<string>('');
  const [customDamageFee, setCustomDamageFee] = useState<string>('');
  const [customFeesList, setCustomFeesList] = useState<{ name: string; price: number }[]>([]);

  const [hasScratches, setHasScratches] = useState<boolean>(false);
  const [scratchFee] = useState<number>(1500);
  
  const [hasDentOrBroken, setHasDentOrBroken] = useState<boolean>(false);
  const [dentFee] = useState<number>(4500);

  const [hasCleaningFee, setHasCleaningFee] = useState<boolean>(false);
  const [cleaningFee] = useState<number>(500);

  const [carImages, setCarImages] = useState<Record<CarSideKey, string | null>>({
    front: null,
    back: null,
    left: null,
    right: null,
  });

  const [carFiles, setCarFiles] = useState<Record<CarSideKey, File | null>>({
    front: null,
    back: null,
    left: null,
    right: null,
  });

  const [openSnackbar, setOpenSnackbar] = useState(false);
  const [snackbarMsg, setSnackbarMsg] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState<'success' | 'error'>('success');

  const sidesList: { key: CarSideKey; label: string }[] = [
    { key: 'front', label: 'ด้านหน้า (Front)' },
    { key: 'back', label: 'ด้านหลัง (Back)' },
    { key: 'left', label: 'ด้านซ้าย (Left)' },
    { key: 'right', label: 'ด้านขวา (Right)' },
  ];

  useEffect(() => {
    fetchActiveContracts();
  }, []);

  useEffect(() => {
    const locationState = location.state as any;
    if (locationState?.autoSearchContract) {
      setSearchQuery(locationState.autoSearchContract);
      handleSearchContract(locationState.autoSearchContract);
    }
    if (locationState?.inspectionStatus === 'incident') {
      setInspectionStatus('incident');
      localStorage.setItem('return_inspection_status', 'incident');
    }
  }, [location.state]);

  const fetchActiveContracts = async () => {
    try {
      const response = await fetch('http://localhost:8080/api/contracts');
      if (response.ok) {
        const json = await response.json();
        const list = json.data || json;
        
        const active = list.filter((item: any) => {
          const hasContract = item.rental_contract && item.rental_contract.rental_contract_id;
          const notReturned = !item.rental_contract?.car_return;
          const notCompleted = item.rental_contract?.contract_status !== 'Completed';
          
          return hasContract && notReturned && notCompleted;
        });
        
        setActiveContracts(active);
      }
    } catch (error) {
      console.error('ไม่สามารถโหลดรายการรถที่กำลังเช่าได้', error);
    }
  };

  const handleBackToList = () => {
    setIsSearched(false);
    setSearchQuery('');
    fetchActiveContracts();
  };

  const formatSearchInput = (input: string) => {
    let clean = input.trim().toUpperCase();
    if (!clean) return '';
    if (/^\d+$/.test(clean)) {
      return `RC-2026-${clean.padStart(3, '0')}`;
    }
    if (/^[A-Z]{2}\d{7}$/.test(clean)) {
      return `${clean.slice(0, 2)}-${clean.slice(2, 6)}-${clean.slice(6)}`;
    }
    if (/^[A-Z]+\d+$/.test(clean) && !clean.includes('-')) {
      const alpha = clean.replace(/\d+/g, '');
      const digits = clean.replace(/\D/g, '');
      return `${alpha}-2026-${digits.padStart(3, '0')}`;
    }
    return clean;
  };

  const fetchCarMileage = async (carId: string) => {
    try {
      const response = await fetch(`http://localhost:8080/api/v1/maintenance-records?car_id=${carId}`);
      if (response.ok) {
        const json = await response.json();
        const records = json.data || [];
        if (records.length > 0) {
          const latestRecord = records[0];
          const fetchedMileage = latestRecord.mileage_value || 0;
          setInitialMileage(fetchedMileage);
          setCurrentMileage(fetchedMileage.toString());
        }
      }
    } catch (error) {
      console.error('ไม่สามารถดึงข้อมูลเลขไมล์จาก maintenance record ได้', error);
    }
  };

  const handleSearchContract = async (idToSearch?: string) => {
    const targetQuery = idToSearch || searchQuery;
    if (!targetQuery.trim()) {
      setSnackbarMsg('กรุณากรอกรหัสสัญญาเช่าหรือรหัสการจองก่อนค้นหา');
      setSnackbarSeverity('error');
      setOpenSnackbar(true);
      return;
    }

    const formattedId = formatSearchInput(targetQuery);

    try {
      let response = await fetch(`http://localhost:8080/api/contracts/${formattedId}`);
      
      if (!response.ok && activeContracts.length > 0) {
        const matched = activeContracts.find((item: any) => 
          item.rental_contract?.rental_contract_id?.toUpperCase() === targetQuery.toUpperCase() ||
          item.booking_id?.toUpperCase() === targetQuery.toUpperCase() ||
          item.rental_contract?.rental_contract_id?.endsWith(targetQuery)
        );
        if (matched) {
          const actualId = matched.rental_contract?.rental_contract_id || matched.booking_id;
          response = await fetch(`http://localhost:8080/api/contracts/${actualId}`);
        }
      }

      if (!response.ok) {
        throw new Error('ไม่พบข้อมูลสัญญาเช่านี้ในระบบ');
      }

      const json = await response.json();
      const contract = json.data || json;

      if (!contract) {
        throw new Error('ไม่พบข้อมูลสัญญาเช่า');
      }

      const promo = contract.promotion || contract.Booking?.promotion || contract.booking?.promotion || json.promotion || null;
      setPromotionData(promo);

      let calculatedDays = 3;
      if (contract.rental_start_date && contract.rental_end_date) {
        const start = new Date(contract.rental_start_date);
        const end = new Date(contract.rental_end_date);
        const diffTime = Math.abs(end.getTime() - start.getTime());
        calculatedDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (calculatedDays <= 0) calculatedDays = 1;
      }

      let rawBranch = 
        json.return_branch_name ||
        contract.booking?.return_location?.name || 
        contract.booking?.return_location?.Name || 
        contract.booking?.ReturnLocation?.Name || 
        contract.return_location;

      let branchName = 'สาขาสำนักงานใหญ่';
      if (typeof rawBranch === 'string' && rawBranch.trim() !== '') {
        branchName = rawBranch;
      } else if (typeof rawBranch === 'object' && rawBranch !== null) {
        branchName = rawBranch.name || rawBranch.Name || 'สาขาสำนักงานใหญ่';
      }

      const customerName = contract.customer?.user?.first_name 
        ? `${contract.customer.user.first_name} ${contract.customer.user.last_name || ''}`.trim() 
        : (contract.customer?.driving_license?.full_name_on_license || contract.customer?.customer_name || 'คุณ ทิพย์สุคนธ์ ผ่อนกลาง');

      const carInfo = contract.car || json.car;
      const carId = carInfo?.car_id || contract.car_id || '';
      
      // Fetch latest mileage record using car_id
      if (carId) {
        fetchCarMileage(carId);
      }

      const brand = carInfo?.car_model?.brand || carInfo?.brand || '';
      const modelName = carInfo?.car_model?.model_name || carInfo?.model_name || '';
      const carModelName = brand && modelName 
        ? `${brand} ${modelName}` 
        : (carInfo?.car_id ? `รถยนต์รหัส: ${carInfo.car_id}` : 'Toyota Camry 2.5 HEV');

      const plateNo = carInfo?.license_plate || '2ขค-5555';
      const carImgUrl = carInfo?.car_image && carInfo.car_image.trim() !== ''
        ? carInfo.car_image 
        : 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=500';

      const dailyRateVal = carInfo?.rental_rate_per_day || carInfo?.car_model?.rental_rate_per_day || 1500;
      const depositVal = contract.deposit_amount || 0;

      setIsSearched(true);
      setContractData({
        contractNo: contract.rental_contract_id || contract.booking_id || formattedId,
        plateNo: plateNo,
        carModel: carModelName,
        customerName: customerName,
        rentalDays: calculatedDays,
        dailyRate: dailyRateVal,
        depositAmount: depositVal,
        returnBranch: branchName,
        carImage: carImgUrl,
        rentalEndDate: contract.rental_end_date || new Date().toISOString(),
      });

      setSnackbarMsg(`ดึงข้อมูลรหัสสำเร็จ!`);
      setSnackbarSeverity('success');
      setOpenSnackbar(true);

    } catch (error) {
      console.error(error);
      setSnackbarMsg('ไม่พบรหัสสัญญาเช่านี้ในฐานข้อมูล กรุณาตรวจสอบอีกครั้ง');
      setSnackbarSeverity('error');
      setOpenSnackbar(true);
      setIsSearched(false);
    }
  };

  const handleImageChange = (key: CarSideKey, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const imageUrl = URL.createObjectURL(file);
      setCarImages((prev) => ({ ...prev, [key]: imageUrl }));
      setCarFiles((prev) => ({ ...prev, [key]: file }));
    }
  };

  const handleDeleteImage = (key: CarSideKey, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setCarImages((prev) => ({ ...prev, [key]: null }));
    setCarFiles((prev) => ({ ...prev, [key]: null }));
  };

  const currentMileageNum = parseFloat(currentMileage) || initialMileage;
  const distanceTraveled = Math.max(0, currentMileageNum - initialMileage);

  const fuelFee = fuelLevel === 'Full' ? 0 : fuelLevel === '3/4' ? 300 : fuelLevel === '2/4' ? 600 : 900;
  
  const calculateLateFine = () => {
    if (!contractData.rentalEndDate) return 0;
    const scheduledEnd = new Date(contractData.rentalEndDate).getTime();
    const actualReturn = new Date().getTime();
    const diffHours = (actualReturn - scheduledEnd) / (1000 * 60 * 60);
    
    if (diffHours > 0) {
      if (diffHours > 4) {
        return contractData.dailyRate;
      }
      return Math.ceil(diffHours) * 250;
    }
    return 0;
  };

  const rawLateFine = calculateLateFine();
  
  const penaltyDiscountRate = Number(promotionData?.penalty_discount_rate || promotionData?.PenaltyDiscountRate || 0);
  const lateFineDiscount = rawLateFine * (penaltyDiscountRate / 100);
  const lateFine = Math.max(0, rawLateFine - lateFineDiscount);

  const customFeesTotal = customFeesList.reduce((acc, curr) => acc + curr.price, 0);

  const totalExtraCharges = 
    lateFine + 
    fuelFee + 
    customFeesTotal +
    (hasScratches ? scratchFee : 0) + 
    (hasDentOrBroken ? dentFee : 0) + 
    (hasCleaningFee ? cleaningFee : 0);

  const netBalance = contractData.depositAmount - totalExtraCharges;
  const netDisplayAmount = Math.abs(netBalance);

  const handleAddCustomFee = () => {
    if (!customDamageName.trim() || !customDamageFee || isNaN(Number(customDamageFee))) {
      setSnackbarMsg('กรุณากรอกชื่อรายการและระบุตัวเลขราคาค่าปรับให้ถูกต้อง');
      setSnackbarSeverity('error');
      setOpenSnackbar(true);
      return;
    }
    setCustomFeesList([...customFeesList, { name: customDamageName.trim(), price: Number(customDamageFee) }]);
    setCustomDamageName('');
    setCustomDamageFee('');
  };

  const handleRemoveCustomFee = (index: number) => {
    const updated = customFeesList.filter((_, i) => i !== index);
    setCustomFeesList(updated);
  };

  const handleConfirmReturn = async () => {
    const missingPhotos = sidesList.filter((s) => !carFiles[s.key]);
    if (missingPhotos.length > 0) {
      setSnackbarMsg('กรุณาอัปโหลดรูปถ่ายสภาพรถให้ครบทั้ง 4 มุม (หน้า, หลัง, ซ้าย, ขวา)');
      setSnackbarSeverity('error');
      setOpenSnackbar(true);
      return;
    }

    const statusText = inspectionStatus === 'normal' 
      ? 'รถปกติ (พร้อมให้บริการต่อ)' 
      : 'แจ้งอุบัติเหตุ / ความเสียหาย (ส่งต่อฝ่ายประกันภัย)';
    
    const formData = new FormData();
    formData.append('return_id', `RET-${Math.floor(100000 + Math.random() * 900000)}`);
    formData.append('rental_contract_id', contractData.contractNo || 'RC-2026-001');
    formData.append('return_date_time', new Date().toISOString());
    formData.append('actual_odometer', currentMileage);
    formData.append('fuel_level', fuelLevel);
    formData.append('return_location', contractData.returnBranch);
    formData.append('note', note || statusText);
    formData.append('car_status_update', inspectionStatus === 'normal' ? 'Return' : 'Maintenance');
    formData.append('readiness_status', inspectionStatus === 'normal' ? 'พร้อมใช้งาน' : 'ไม่พร้อมใช้งาน');
    formData.append('staff_id', 'STAFF-001');

    // ส่งเฉพาะฟิลด์ที่มีในหน้า ReturnCar เท่านั้น
    formData.append('cleanliness_status', cleanlinessStatus);
    formData.append('mileage_value', currentMileage);
    
    formData.append('late_fee', lateFine.toString());
    formData.append('fuel_fee', fuelFee.toString());
    
    const damageFeeTotal = (hasScratches ? scratchFee : 0) + 
                           (hasDentOrBroken ? dentFee : 0) + 
                           (hasCleaningFee ? cleaningFee : 0);
    formData.append('damage_fee', damageFeeTotal.toString());
    formData.append('total_additional_fee', totalExtraCharges.toString());
    
    sidesList.forEach((s) => {
      if (carFiles[s.key]) {
        formData.append(s.key, carFiles[s.key] as File);
      }
    });

    formData.append('custom_fees', JSON.stringify(customFeesList));

    try {
      const response = await fetch('http://localhost:8080/api/car-returns', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('ไม่สามารถบันทึกข้อมูลการคืนรถได้');
      }

      const result = await response.json();
      setSnackbarMsg(`บันทึกรับคืนและอัปโหลดรูปภาพสำเร็จ: ${statusText}`);
      setSnackbarSeverity('success');
      setOpenSnackbar(true);

      localStorage.removeItem('return_inspection_status');

      setTimeout(() => {
        const detailedItems = [];
        if (rawLateFine > 0) {
          detailedItems.push({ description: 'ค่าปรับคืนรถล่าช้าตามเวลา', quantity: '1 รายการ', unitPrice: rawLateFine, totalPrice: rawLateFine });
          if (lateFineDiscount > 0) {
            detailedItems.push({ description: `ส่วนลดโปรโมชันค่าปรับ (${penaltyDiscountRate}%)`, quantity: '1 รายการ', unitPrice: -lateFineDiscount, totalPrice: -lateFineDiscount });
          }
        }
        if (fuelFee > 0) detailedItems.push({ description: 'ค่าน้ำมันส่วนต่าง', quantity: '1 รายการ', unitPrice: fuelFee, totalPrice: fuelFee });
        if (hasScratches) detailedItems.push({ description: 'ค่าปรับรอยขูดขีดรอบคัน', quantity: '1 รายการ', unitPrice: scratchFee, totalPrice: scratchFee });
        if (hasDentOrBroken) detailedItems.push({ description: 'ค่าปรับชิ้นส่วนยุบ / แตกหัก', quantity: '1 รายการ', unitPrice: dentFee, totalPrice: dentFee });
        if (hasCleaningFee) detailedItems.push({ description: 'ค่าทำความสะอาดเบาะ / ห้องโดยสารพิเศษ', quantity: '1 รายการ', unitPrice: cleaningFee, totalPrice: cleaningFee });
        
        customFeesList.forEach((cf) => {
          detailedItems.push({ description: `ค่าความเสียหายอื่นๆ: ${cf.name}`, quantity: '1 รายการ', unitPrice: cf.price, totalPrice: cf.price });
        });

        if (detailedItems.length === 0 && totalExtraCharges > 0) {
          detailedItems.push({ description: `ค่าปรับ / ส่วนต่างขากลับ (${contractData.carModel})`, quantity: '1 รายการ', unitPrice: totalExtraCharges, totalPrice: totalExtraCharges });
        }

        navigate(`/payment?contract_id=${contractData.contractNo}&tab=3`, {
          state: {
            contractData: {
              ...contractData,
              totalExtraCharges,
              netBalance,
              lateFine,
              fuelFee,
              equipmentLostFee: 0,
              customFeesList,
              scratchFee: hasScratches ? scratchFee : 0,
              dentFee: hasDentOrBroken ? dentFee : 0,
              cleaningFee: hasCleaningFee ? cleaningFee : 0,
              inspectionStatus,
              currentMileage,
              distanceTraveled,
              returnResponseData: result.data,
              detailedItems,
              promotionData,
              returnDiscountRate: penaltyDiscountRate,
              returnDiscountAmount: lateFineDiscount,
            },
          },
        });
      }, 1200);

    } catch (error) {
      console.error(error);
      setSnackbarMsg('เกิดข้อผิดพลาดในการเชื่อมต่อกับเซิร์ฟเวอร์ Backend');
      setSnackbarSeverity('error');
      setOpenSnackbar(true);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f1f5f9', pb: 8, fontFamily: 'Kanit, Inter, sans-serif' }}>
      <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1440, mx: 'auto' }}>
        
        {isSearched && (
          <Box sx={{ mb: 2.5 }}>
            <Button
              variant="outlined"
              startIcon={<ArrowForwardRoundedIcon sx={{ transform: 'rotate(180deg)' }} />}
              onClick={handleBackToList}
              sx={{
                borderColor: '#cbd5e1',
                color: '#334155',
                bgcolor: '#ffffff',
                borderRadius: 2.5,
                textTransform: 'none',
                fontWeight: 700,
                fontSize: '14px',
                fontFamily: 'Kanit, sans-serif',
                px: 2.5,
                py: 1,
                boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
                '&:hover': { borderColor: '#94a3b8', bgcolor: '#f1f5f9' },
              }}
            >
              ย้อนกลับไปหน้าเลือกรายการ
            </Button>
          </Box>
        )}

        <Paper 
          elevation={0} 
          sx={{ 
            p: 3, mb: 3.5, borderRadius: 3.5, bgcolor: '#ffffff', border: '1px solid #e2e8f0',
            boxShadow: '0 2px 12px rgba(0,0,0,0.02)',
            display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 2 
          }}
        >
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: '-0.5px', fontFamily: 'Kanit, sans-serif' }}>
              ระบบรับคืนรถและตรวจสอบสภาพขากลับ
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b', mt: 0.5, fontFamily: 'Kanit, sans-serif' }}>
              ค้นหาด้วยเลขที่การจอง หรือเลขที่สัญญาเช่าเพื่อดำเนินการรับรถคืน
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', gap: 1.5, width: { xs: '100%', sm: '480px' } }}>
            <TextField
              fullWidth
              size="small"
              placeholder="กรอกเลขที่สัญญา/การจอง (เช่น RC-2026-001)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSearchContract(); }}
              sx={{ 
                bgcolor: '#f8fafc', 
                '& .MuiOutlinedInput-root': { 
                  borderRadius: 2.5, 
                  fontFamily: 'Inter, sans-serif', 
                  fontWeight: 600, 
                  fontSize: '14px',
                  '&.Mui-focused fieldset': { borderColor: '#e11d48' }
                } 
              }}
            />
            <Button
              variant="contained"
              onClick={() => handleSearchContract()}
              sx={{ 
                bgcolor: '#e11d48', borderRadius: 2.5, fontWeight: 700, fontFamily: 'Kanit, sans-serif', 
                textTransform: 'none', px: 3.5, whiteSpace: 'nowrap', fontSize: '14px', '&:hover': { bgcolor: '#be123c' },
                boxShadow: '0 4px 12px rgba(225, 29, 72, 0.2)'
              }}
            >
              ค้นหาข้อมูล
            </Button>
          </Box>
        </Paper>

        {!isSearched ? (
          <Box>
            <Paper elevation={0} sx={{ p: 3, borderRadius: 3.5, border: '1px solid #e2e8f0', bgcolor: '#ffffff', mb: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0f172a', fontFamily: 'Kanit, sans-serif', display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CarIcon sx={{ color: '#e11d48' }} /> รายการรถยนต์ที่กำลังเช่าอยู่ (รอรับคืน)
                </Typography>
                <Button 
                  size="small" 
                  onClick={fetchActiveContracts} 
                  sx={{ fontWeight: 700, fontFamily: 'Kanit, sans-serif', textTransform: 'none', color: '#475569' }}
                >
                  รีเฟรชข้อมูล
                </Button>
              </Box>

              {activeContracts.length === 0 ? (
                <Box sx={{ p: 5, textAlign: 'center' }}>
                  <Typography variant="body2" sx={{ color: '#94a3b8', fontFamily: 'Kanit, sans-serif' }}>
                    ไม่มีรายการรถที่กำลังเช่าอยู่ในขณะนี้ หรือพิมพ์ค้นหารหัสสัญญาด้านบน
                  </Typography>
                </Box>
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: '#f8fafc' }}>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700, fontFamily: 'Kanit, sans-serif' }}>รหัสสัญญา / การจอง</TableCell>
                        <TableCell sx={{ fontWeight: 700, fontFamily: 'Kanit, sans-serif' }}>ผู้เช่า</TableCell>
                        <TableCell sx={{ fontWeight: 700, fontFamily: 'Kanit, sans-serif' }}>รุ่นรถ / ทะเบียน</TableCell>
                        <TableCell sx={{ fontWeight: 700, fontFamily: 'Kanit, sans-serif' }}>กำหนดคืน</TableCell>
                        <TableCell align="center" sx={{ fontWeight: 700, fontFamily: 'Kanit, sans-serif' }}>จัดการ</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {activeContracts.map((item, index) => {
                        const contractId = item.rental_contract?.rental_contract_id || item.booking_id;
                        const customer = item.customer?.user ? `${item.customer.user.first_name} ${item.customer.user.last_name || ''}` : 'คุณลูกค้า';
                        const carModel = item.assigned_car?.car_model ? `${item.assigned_car.car_model.brand} ${item.assigned_car.car_model.model_name}` : 'Toyota Camry';
                        const plate = item.assigned_car?.license_plate || item.car?.license_plate || '2ขค-5555';
                        const endDate = item.rental_contract?.rental_end_date ? new Date(item.rental_contract.rental_end_date).toLocaleDateString('th-TH') : '-';

                        return (
                          <TableRow key={index} sx={{ '&:hover': { bgcolor: '#f8fafc' } }}>
                            <TableCell sx={{ fontWeight: 700, color: '#e11d48', fontFamily: 'Inter, sans-serif' }}>{contractId}</TableCell>
                            <TableCell sx={{ fontFamily: 'Kanit, sans-serif' }}>{customer}</TableCell>
                            <TableCell sx={{ fontFamily: 'Kanit, sans-serif' }}>{carModel} <span style={{ color: '#64748b', fontSize: '12px' }}>({plate})</span></TableCell>
                            <TableCell sx={{ fontFamily: 'Kanit, sans-serif' }}>{endDate}</TableCell>
                            <TableCell align="center">
                              <Button
                                variant="contained"
                                size="small"
                                startIcon={<SearchIcon />}
                                onClick={() => {
                                  setSearchQuery(contractId);
                                  handleSearchContract(contractId);
                                }}
                                sx={{ bgcolor: '#0f172a', fontWeight: 700, fontSize: '12px', textTransform: 'none', borderRadius: 2, '&:hover': { bgcolor: '#1e293b' } }}
                              >
                                เลือกคืนรถ
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Paper>
          </Box>
        ) : (
          <Box>
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, lg: 7.5 }}>
                
                <Paper elevation={0} sx={{ p: 2.5, borderRadius: 3.5, mb: 2.5, bgcolor: '#ffffff', border: '1px solid #e2e8f0', boxShadow: '0 2px 10px rgba(0,0,0,0.01)' }}>
                  <Grid container spacing={2.5} sx={{ alignItems: 'center' }}>
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <Box
                        component="img"
                        src={contractData.carImage}
                        alt="Car"
                        sx={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 2.5, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}
                      />
                    </Grid>

                    <Grid size={{ xs: 12, sm: 8 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                        <Box>
                          <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.2, fontFamily: 'Kanit, sans-serif' }}>
                            {contractData.carModel}
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#e11d48', fontWeight: 700, fontSize: '0.85rem', fontFamily: 'Inter, sans-serif' }}>
                            ทะเบียน {contractData.plateNo}
                          </Typography>
                        </Box>
                        <Chip label="กำลังดำเนินการคืน" size="small" sx={{ bgcolor: '#fff1f2', color: '#e11d48', fontWeight: 700, borderRadius: 2, fontFamily: 'Kanit, sans-serif' }} />
                      </Box>

                      <Divider sx={{ my: 1.2, borderColor: '#f1f5f9' }} />

                      <Grid container spacing={1}>
                        <Grid size={{ xs: 6, sm: 4 }}>
                          <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', fontFamily: 'Kanit, sans-serif' }}>ผู้เช่า / ลูกค้า</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 700, color: '#1e293b', fontFamily: 'Kanit, sans-serif' }}>{contractData.customerName}</Typography>
                        </Grid>
                        <Grid size={{ xs: 6, sm: 4 }}>
                          <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', fontFamily: 'Kanit, sans-serif' }}>สัญญาเช่า</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 700, color: '#1e293b', fontFamily: 'Inter, sans-serif' }}>{contractData.contractNo}</Typography>
                        </Grid>
                        <Grid size={{ xs: 12, sm: 4 }}>
                          <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', fontFamily: 'Kanit, sans-serif' }}>ระยะเวลาเช่า</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 700, color: '#1e293b', fontFamily: 'Kanit, sans-serif' }}>{contractData.rentalDays} วัน (฿{contractData.dailyRate}/วัน)</Typography>
                        </Grid>
                      </Grid>
                    </Grid>
                  </Grid>
                </Paper>

                <Paper elevation={0} sx={{ p: 2.5, borderRadius: 3.5, mb: 2.5, border: '1px solid #e2e8f0', bgcolor: '#ffffff', boxShadow: '0 2px 10px rgba(0,0,0,0.01)' }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0f172a', mb: 2, display: 'flex', alignItems: 'center', gap: 1, fontFamily: 'Kanit, sans-serif' }}>
                    <CarIcon sx={{ color: '#e11d48', fontSize: 20 }} /> ข้อมูลมาตรวัดและจุดรับคืน
                  </Typography>

                  <Grid container spacing={2.5}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="caption" sx={{ color: '#475569', fontWeight: 700, mb: 0.6, display: 'flex', alignItems: 'center', gap: 0.5, fontFamily: 'Kanit, sans-serif' }}>
                        <SpeedIcon sx={{ fontSize: 16, color: '#64748b' }} /> เลขไมล์เมื่อรับคืน (กิโลเมตร)
                      </Typography>
                      <TextField
                        fullWidth
                        size="small"
                        type="number"
                        value={currentMileage}
                        onChange={(e) => setCurrentMileage(e.target.value)}
                        slotProps={{
                          input: {
                            endAdornment: <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, fontFamily: 'Kanit, sans-serif' }}>กม.</Typography>,
                          },
                        }}
                        sx={{ bgcolor: '#f8fafc', '& .MuiOutlinedInput-root': { borderRadius: 2, fontFamily: 'Inter, sans-serif' } }}
                      />
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.6, px: 0.5 }}>
                        <Typography variant="caption" sx={{ color: '#64748b', fontFamily: 'Kanit, sans-serif' }}>
                          เริ่มต้น: <b>{initialMileage.toLocaleString()} กม.</b>
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#16a34a', fontWeight: 700, fontFamily: 'Kanit, sans-serif' }}>
                          ใช้ไป: +{distanceTraveled.toLocaleString()} กม.
                        </Typography>
                      </Box>
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="caption" sx={{ color: '#475569', fontWeight: 700, mb: 0.6, display: 'flex', alignItems: 'center', gap: 0.5, fontFamily: 'Kanit, sans-serif' }}>
                        <LocationIcon sx={{ fontSize: 16, color: '#64748b' }} /> จุดคืนรถตามสัญญา
                      </Typography>
                      <TextField
                        fullWidth
                        size="small"
                        disabled
                        value={contractData.returnBranch}
                        sx={{ bgcolor: '#f1f5f9', '& .MuiOutlinedInput-root': { borderRadius: 2, fontFamily: 'Kanit, sans-serif' } }}
                      />
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.6 }}>
                        <Typography variant="caption" sx={{ color: '#475569', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.5, fontFamily: 'Kanit, sans-serif' }}>
                          <GasIcon sx={{ fontSize: 16, color: '#64748b' }} /> ระดับน้ำมันคงเหลือ
                        </Typography>
                        <Typography variant="caption" sx={{ color: fuelLevel === 'Full' ? '#16a34a' : '#e11d48', fontWeight: 700, fontFamily: 'Kanit, sans-serif' }}>
                          {fuelLevel === 'Full' ? 'เต็มถัง (100%)' : `ขาดน้ำมัน (+฿${fuelFee})`}
                        </Typography>
                      </Box>
                      <ToggleButtonGroup
                        value={fuelLevel}
                        exclusive
                        onChange={(_, val) => val && setFuelLevel(val)}
                        fullWidth
                        size="small"
                        sx={{ bgcolor: '#f1f5f9', p: '2px', borderRadius: 2, border: '1px solid #e2e8f0' }}
                      >
                        {[
                          { key: '1/4', label: '1/4' },
                          { key: '2/4', label: '1/2' },
                          { key: '3/4', label: '3/4' },
                          { key: 'Full', label: 'เต็มถัง' },
                        ].map((lvl) => (
                          <ToggleButton
                            key={lvl.key}
                            value={lvl.key}
                            sx={{
                              border: 'none',
                              borderRadius: '6px !important',
                              fontWeight: 700,
                              fontSize: '0.75rem',
                              py: 0.6,
                              color: '#64748b',
                              fontFamily: 'Kanit, sans-serif',
                              '&.Mui-selected': { bgcolor: '#ffffff', color: lvl.key === 'Full' ? '#16a34a' : '#e11d48', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' },
                            }}
                          >
                            {lvl.label}
                          </ToggleButton>
                        ))}
                      </ToggleButtonGroup>
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="caption" sx={{ color: '#475569', fontWeight: 700, mb: 0.6, display: 'flex', alignItems: 'center', gap: 0.5, fontFamily: 'Kanit, sans-serif' }}>
                        <CleaningIcon sx={{ fontSize: 16, color: '#64748b' }} /> สภาพความสะอาดของรถ
                      </Typography>
                      <ToggleButtonGroup
                        value={cleanlinessStatus}
                        exclusive
                        onChange={(_, val) => val && setCleanlinessStatus(val)}
                        fullWidth
                        size="small"
                        sx={{ bgcolor: '#f1f5f9', p: '2px', borderRadius: 2, border: '1px solid #e2e8f0' }}
                      >
                        {[
                          { key: 'สะอาด', label: 'สะอาด' },
                          { key: 'ปานกลาง', label: 'ปานกลาง' },
                          { key: 'สกปรก', label: 'สกปรก' },
                        ].map((lvl) => (
                          <ToggleButton
                            key={lvl.key}
                            value={lvl.key}
                            sx={{
                              border: 'none',
                              borderRadius: '6px !important',
                              fontWeight: 700,
                              fontSize: '0.75rem',
                              py: 0.6,
                              color: '#64748b',
                              fontFamily: 'Kanit, sans-serif',
                              '&.Mui-selected': { bgcolor: '#ffffff', color: lvl.key === 'สะอาด' ? '#16a34a' : '#e11d48', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' },
                            }}
                          >
                            {lvl.label}
                          </ToggleButton>
                        ))}
                      </ToggleButtonGroup>
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="caption" sx={{ color: '#475569', fontWeight: 700, mb: 0.6, display: 'block', fontFamily: 'Kanit, sans-serif' }}>
                        หมายเหตุสภาพรถเพิ่มเติม
                      </Typography>
                      <TextField
                        fullWidth
                        size="small"
                        placeholder=""
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        sx={{ bgcolor: '#f8fafc', '& .MuiOutlinedInput-root': { borderRadius: 2, fontFamily: 'Kanit, sans-serif' } }}
                      />
                    </Grid>
                  </Grid>
                </Paper>

                <Paper elevation={0} sx={{ p: 2.5, borderRadius: 3.5, mb: 2.5, border: '1px solid #e2e8f0', bgcolor: '#ffffff', boxShadow: '0 2px 10px rgba(0,0,0,0.01)' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <CameraIcon sx={{ color: '#e11d48', fontSize: 20 }} />
                      <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0f172a', fontFamily: 'Kanit, sans-serif' }}>
                        ภาพถ่ายสภาพรถขากลับ (4 มุม) <span style={{ color: '#e11d48', fontSize: '0.8rem' }}>*</span>
                      </Typography>
                    </Box>
                    <Button
                      variant="outlined"
                      component="label"
                      size="small"
                      startIcon={<AddIcon />}
                      sx={{ borderColor: '#cbd5e1', color: '#475569', borderRadius: 2, textTransform: 'none', fontWeight: 700, fontSize: '12px', fontFamily: 'Kanit, sans-serif' }}
                    >
                      อัปโหลดรูปภาพ
                      <input
                        type="file"
                        hidden
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const emptySide = sidesList.find((s) => !carImages[s.key])?.key || 'front';
                            setCarImages((prev) => ({ ...prev, [emptySide]: URL.createObjectURL(file) }));
                            setCarFiles((prev) => ({ ...prev, [emptySide]: file }));
                          }
                        }}
                      />
                    </Button>
                  </Box>

                  <Grid container spacing={1.5}>
                    {sidesList.map(({ key, label }) => {
                      const img = carImages[key];
                      return (
                        <Grid key={key} size={{ xs: 6, sm: 3 }}>
                          <input type="file" id={`file-input-${key}`} accept="image/*" style={{ display: 'none' }} onChange={(e) => handleImageChange(key, e)} />
                          {img ? (
                            <Box
                              component="label"
                              htmlFor={`file-input-${key}`}
                              sx={{ position: 'relative', borderRadius: 2.5, overflow: 'hidden', border: '2px solid #22c55e', height: 110, display: 'block', cursor: 'pointer' }}
                            >
                              <Box component="img" src={img} alt={label} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              <Box sx={{ position: 'absolute', bottom: 4, left: 4, bgcolor: 'rgba(15, 23, 42, 0.85)', color: 'white', px: 0.8, py: 0.2, borderRadius: 1.5, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                <Typography variant="caption" sx={{ fontSize: '0.65rem', fontWeight: 700, fontFamily: 'Kanit, sans-serif' }}>{label.split(' ')[0]}</Typography>
                                <CheckCircleIcon sx={{ color: '#22c55e', fontSize: 12 }} />
                              </Box>
                              <Tooltip title="ลบภาพ">
                                <IconButton size="small" onClick={(e) => handleDeleteImage(key, e)} sx={{ position: 'absolute', top: 4, right: 4, bgcolor: 'rgba(0,0,0,0.6)', color: 'white', '&:hover': { bgcolor: '#ef4444' } }}>
                                  <DeleteIcon sx={{ fontSize: 12 }} />
                                </IconButton>
                              </Tooltip>
                            </Box>
                          ) : (
                            <Box
                              component="label"
                              htmlFor={`file-input-${key}`}
                              sx={{ height: 110, border: '1.5px dashed #e11d48', borderRadius: 2.5, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', bgcolor: '#fff1f2', cursor: 'pointer', '&:hover': { bgcolor: '#ffe4e6' } }}
                            >
                              <CameraIcon sx={{ color: '#e11d48', mb: 0.5, fontSize: 22 }} />
                              <Typography variant="caption" sx={{ color: '#e11d48', fontWeight: 700, fontSize: '0.7rem', fontFamily: 'Kanit, sans-serif', textAlign: 'center' }}>{label.split(' ')[0]}</Typography>
                            </Box>
                          )}
                        </Grid>
                      );
                    })}
                  </Grid>
                </Paper>

                <Paper 
                  elevation={0} 
                  sx={{ 
                    p: 2.5, 
                    borderRadius: 3.5, 
                    border: '1px solid #e2e8f0', 
                    bgcolor: '#ffffff',
                    boxShadow: '0 2px 10px rgba(0,0,0,0.01)' 
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 1.5 }}>
                    <Box 
                      sx={{ 
                        width: 34, height: 34, borderRadius: 2, bgcolor: '#fff1f2', color: '#e11d48', 
                        display: 'flex', alignItems: 'center', justifyContent: 'center' 
                      }}
                    >
                      <AssignmentTurnedInIcon sx={{ fontSize: 18 }} />
                    </Box>
                    <Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0f172a', fontFamily: 'Kanit, sans-serif', lineHeight: 1.2 }}>
                        ประเมินสภาพรถขากลับ
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#64748b', fontFamily: 'Kanit, sans-serif' }}>
                        เลือกสถานะความสมบูรณ์เพื่อบันทึกข้อมูลเข้าระบบหรือส่งต่อ
                      </Typography>
                    </Box>
                  </Box>
                  
                  <Divider sx={{ my: 2, borderColor: '#f1f5f9' }} />

                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, md: 5 }}>
                      <Box
                        onClick={() => {
                          setInspectionStatus('normal');
                          localStorage.setItem('return_inspection_status', 'normal');
                        }}
                        sx={{
                          p: 2.5, borderRadius: 3, border: '2px solid',
                          borderColor: inspectionStatus === 'normal' ? '#16a34a' : '#e2e8f0',
                          bgcolor: inspectionStatus === 'normal' ? '#f0fdf4' : '#fafafa',
                          cursor: 'pointer', height: '100%',
                          display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 1.5,
                          transition: 'all 0.2s ease',
                          '&:hover': { borderColor: inspectionStatus === 'normal' ? '#16a34a' : '#cbd5e1' }
                        }}
                      >
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: inspectionStatus === 'normal' ? '#16a34a' : '#0f172a', fontFamily: 'Kanit, sans-serif' }}>
                            รถปกติ (ผ่านเรียบ)
                          </Typography>
                          <VerifiedUserOutlinedIcon sx={{ fontSize: 18, color: inspectionStatus === 'normal' ? '#16a34a' : '#94a3b8' }} />
                        </Box>
                        <Typography variant="caption" sx={{ color: '#64748b', fontFamily: 'Kanit, sans-serif' }}>
                          สภาพสมบูรณ์ พร้อมหมุนเวียนให้เช่ารอบถัดไปอัตโนมัติ
                        </Typography>
                      </Box>
                    </Grid>

                    <Grid size={{ xs: 12, md: 7 }}>
                      <Paper
                        elevation={0}
                        onClick={() => {
                          setInspectionStatus('incident');
                          localStorage.setItem('return_inspection_status', 'incident');
                          navigate('/new-accident', { 
                            state: { 
                              contractId: contractData.contractNo, 
                              plateNo: contractData.plateNo,
                              carModel: contractData.carModel,
                              customerName: contractData.customerName,
                              fromReturnCar: true,
                              inspectionStatus: 'incident'
                            } 
                          });
                        }}
                        sx={{
                          p: 2.5, borderRadius: 3, border: '2px solid',
                          borderColor: inspectionStatus === 'incident' ? '#e11d48' : '#fecdd3',
                          bgcolor: inspectionStatus === 'incident' ? '#ffe4e6' : '#fff1f2',
                          cursor: 'pointer', height: '100%',
                          display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 1.5,
                          transition: 'all 0.2s ease',
                          '&:hover': { borderColor: '#e11d48', bgcolor: '#ffe4e6' }
                        }}
                      >
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <WarningAmberRoundedIcon sx={{ fontSize: 18, color: '#e11d48' }} />
                            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#9f1239', fontFamily: 'Kanit, sans-serif' }}>
                              แจ้งอุบัติเหตุ / ความเสียหาย
                            </Typography>
                          </Box>
                          <Chip 
                            label="ไปหน้าบันทึกอุบัติเหตุ" 
                            size="small"
                            icon={<ArrowForwardRoundedIcon sx={{ fontSize: '12px !important', color: '#e11d48 !important' }} />}
                            sx={{ bgcolor: '#ffffff', color: '#e11d48', fontWeight: 700, fontSize: '11px', fontFamily: 'Kanit, sans-serif', border: '1px solid #fecdd3' }} 
                          />
                        </Box>
                        <Typography variant="caption" sx={{ color: '#be123c', fontFamily: 'Kanit, sans-serif' }}>
                          กรณีรถเกิดความเสียหาย รอยบุบ หรืออุบัติเหตุ คลิกเพื่อส่งเรื่องเคลมประกัน
                        </Typography>
                      </Paper>
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>

              <Grid size={{ xs: 12, lg: 4.5 }}>
                <Paper elevation={0} sx={{ p: 3, borderRadius: 3.5, bgcolor: '#0f172a', color: '#ffffff', boxShadow: '0 8px 24px rgba(15, 23, 42, 0.15)' }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 2, fontFamily: 'Kanit, sans-serif' }}>สรุปค่าปรับและส่วนต่างขากลับ</Typography>

                  <Box sx={{ bgcolor: '#1e293b', p: 1.5, borderRadius: 2.5, mb: 2.5 }}>
                    <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, display: 'block', mb: 1, fontSize: '0.7rem', fontFamily: 'Kanit, sans-serif' }}>
                      เลือกรายการความเสียหายและค่าปรับเพิ่มเติม
                    </Typography>
                    <Stack spacing={1}>
                      
                      <Box
                        onClick={() => setHasScratches(!hasScratches)}
                        sx={{
                          p: 1, px: 1.2, borderRadius: 2, border: '1px solid',
                          borderColor: hasScratches ? '#e11d48' : '#334155',
                          bgcolor: hasScratches ? 'rgba(225, 29, 72, 0.15)' : 'rgba(15, 23, 42, 0.4)',
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer',
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <DamageIcon sx={{ fontSize: 16, color: hasScratches ? '#f87171' : '#94a3b8' }} />
                          <Typography variant="caption" sx={{ fontWeight: 600, color: hasScratches ? '#fca5a5' : '#cbd5e1', fontFamily: 'Kanit, sans-serif' }}>รอยขูดขีดเล็กน้อย</Typography>
                        </Box>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: hasScratches ? '#f87171' : '#94a3b8', fontFamily: 'Inter, sans-serif' }}>+฿{scratchFee.toLocaleString()}</Typography>
                      </Box>

                      <Box
                        onClick={() => setHasDentOrBroken(!hasDentOrBroken)}
                        sx={{
                          p: 1, px: 1.2, borderRadius: 2, border: '1px solid',
                          borderColor: hasDentOrBroken ? '#dc2626' : '#334155',
                          bgcolor: hasDentOrBroken ? 'rgba(220, 38, 38, 0.2)' : 'rgba(15, 23, 42, 0.4)',
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer',
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <DamageIcon sx={{ fontSize: 16, color: hasDentOrBroken ? '#ef4444' : '#94a3b8' }} />
                          <Typography variant="caption" sx={{ fontWeight: 600, color: hasDentOrBroken ? '#fca5a5' : '#cbd5e1', fontFamily: 'Kanit, sans-serif' }}>ชิ้นส่วนยุบ / แตกหัก</Typography>
                        </Box>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: hasDentOrBroken ? '#ef4444' : '#94a3b8', fontFamily: 'Inter, sans-serif' }}>+฿{dentFee.toLocaleString()}</Typography>
                      </Box>

                      <Box
                        onClick={() => setHasCleaningFee(!hasCleaningFee)}
                        sx={{
                          p: 1, px: 1.2, borderRadius: 2, border: '1px solid',
                          borderColor: hasCleaningFee ? '#38bdf8' : '#334155',
                          bgcolor: hasCleaningFee ? 'rgba(56, 189, 248, 0.15)' : 'rgba(15, 23, 42, 0.4)',
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer',
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <CleaningIcon sx={{ fontSize: 16, color: hasCleaningFee ? '#38bdf8' : '#94a3b8' }} />
                          <Typography variant="caption" sx={{ fontWeight: 600, color: hasCleaningFee ? '#7dd3fc' : '#cbd5e1', fontFamily: 'Kanit, sans-serif' }}>ค่าทำความสะอาดเบาะ / ห้องโดยสาร</Typography>
                        </Box>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: hasCleaningFee ? '#38bdf8' : '#94a3b8', fontFamily: 'Inter, sans-serif' }}>+฿{cleaningFee.toLocaleString()}</Typography>
                      </Box>

                    </Stack>
                  </Box>

                  <Box sx={{ bgcolor: '#1e293b', p: 1.8, borderRadius: 2.5, mb: 2.5, border: '1px dashed #334155' }}>
                    <Typography variant="caption" sx={{ color: '#38bdf8', fontWeight: 700, display: 'block', mb: 1, fontFamily: 'Kanit, sans-serif' }}>
                      + เพิ่มรายการความเสียหายอื่นๆ (ระบุชื่อและราคาเอง)
                    </Typography>
                    <Stack spacing={1}>
                      <TextField
                        size="small"
                        placeholder="ชื่อรายการ (เช่น เปลี่ยนยาง, ซ่อมกระจก)"
                        value={customDamageName}
                        onChange={(e) => setCustomDamageName(e.target.value)}
                        sx={{ bgcolor: '#0f172a', input: { color: '#fff', fontSize: '12px' }, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                      />
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <TextField
                          size="small"
                          type="number"
                          placeholder="ราคา (บาท)"
                          value={customDamageFee}
                          onChange={(e) => setCustomDamageFee(e.target.value)}
                          sx={{ bgcolor: '#0f172a', input: { color: '#fff', fontSize: '12px' }, '& .MuiOutlinedInput-root': { borderRadius: 2 }, flex: 1 }}
                        />
                        <Button variant="contained" onClick={handleAddCustomFee} sx={{ bgcolor: '#0284c7', fontWeight: 700, fontSize: '12px', '&:hover': { bgcolor: '#0369a1' } }}>
                          เพิ่ม
                        </Button>
                      </Box>
                    </Stack>

                    {customFeesList.length > 0 && (
                      <Stack spacing={0.8} sx={{ mt: 1.5, pt: 1, borderTop: '1px solid #334155' }}>
                        {customFeesList.map((item, index) => (
                          <Box key={index} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: 'rgba(56, 189, 248, 0.1)', p: 0.8, borderRadius: 1.5 }}>
                            <Typography variant="caption" sx={{ color: '#7dd3fc', fontFamily: 'Kanit, sans-serif' }}>{item.name}</Typography>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Typography variant="caption" sx={{ color: '#38bdf8', fontWeight: 700 }}>+฿{item.price.toLocaleString()}</Typography>
                              <IconButton size="small" onClick={() => handleRemoveCustomFee(index)} sx={{ color: '#f87171', p: 0.3 }}>
                                <DeleteIcon sx={{ fontSize: 12 }} />
                              </IconButton>
                            </Box>
                          </Box>
                        ))}
                      </Stack>
                    )}
                  </Box>

                  <Stack spacing={1} sx={{ mb: 2.5, borderBottom: '1px solid #1e293b', pb: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" sx={{ color: '#94a3b8', fontSize: '0.8rem', fontFamily: 'Kanit, sans-serif' }}>
                        ค่าปรับคืนรถล่าช้าตามเวลา {penaltyDiscountRate > 0 && `(ลด ${penaltyDiscountRate}%)`}
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: lateFine > 0 ? '#f87171' : '#f8fafc', fontFamily: 'Inter, sans-serif' }}>
                        ฿ {lateFine.toLocaleString()}.00 {lateFineDiscount > 0 && <s style={{ fontSize: '11px', color: '#94a3b8' }}>฿{rawLateFine}</s>}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" sx={{ color: '#94a3b8', fontSize: '0.8rem', fontFamily: 'Kanit, sans-serif' }}>ค่าน้ำมันส่วนต่าง</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: fuelFee > 0 ? '#f87171' : '#f8fafc', fontFamily: 'Inter, sans-serif' }}>฿ {fuelFee.toLocaleString()}.00</Typography>
                    </Box>
                    {hasScratches && (
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" sx={{ color: '#f87171', fontSize: '0.8rem', fontFamily: 'Kanit, sans-serif' }}>รอยขูดขีด</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#f87171', fontFamily: 'Inter, sans-serif' }}>฿ {scratchFee.toLocaleString()}.00</Typography>
                      </Box>
                    )}
                    {hasDentOrBroken && (
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" sx={{ color: '#ef4444', fontSize: '0.8rem', fontFamily: 'Kanit, sans-serif' }}>ชิ้นส่วนยุบ/แตกหัก</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#ef4444', fontFamily: 'Inter, sans-serif' }}>฿ {dentFee.toLocaleString()}.00</Typography>
                      </Box>
                    )}
                    {hasCleaningFee && (
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" sx={{ color: '#38bdf8', fontSize: '0.8rem', fontFamily: 'Kanit, sans-serif' }}>ค่าทำความสะอาดพิเศษ</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#38bdf8', fontFamily: 'Inter, sans-serif' }}>+฿{cleaningFee.toLocaleString()}</Typography>
                      </Box>
                    )}
                  </Stack>

                  <Box sx={{ bgcolor: 'rgba(255,255,255,0.04)', p: 1.8, borderRadius: 2, mb: 2, border: '1px solid rgba(255,255,255,0.08)' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.8 }}>
                      <Typography variant="caption" sx={{ color: '#94a3b8' }}>เงินมัดจำประกัน (Deposit)</Typography>
                      <Typography variant="caption" sx={{ color: '#f8fafc', fontWeight: 700 }}>฿ {contractData.depositAmount.toLocaleString()}.00</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.8 }}>
                      <Typography variant="caption" sx={{ color: '#f87171' }}>รวมค่าใช้จ่าย/ค่าปรับ</Typography>
                      <Typography variant="caption" sx={{ color: '#f87171', fontWeight: 700 }}>- ฿ {totalExtraCharges.toLocaleString()}.00</Typography>
                    </Box>
                    <Divider sx={{ my: 0.8, borderColor: 'rgba(255,255,255,0.08)' }} />
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="caption" sx={{ color: '#38bdf8', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <AccountBalanceWalletIcon sx={{ fontSize: 14 }} /> สถานะสุทธิ
                      </Typography>
                      <Typography variant="caption" sx={{ fontWeight: 800, color: netBalance >= 0 ? '#34d399' : '#f87171' }}>
                        {netBalance >= 0 ? `คืนเงินมัดจำ ฿${netBalance.toLocaleString()}` : `ชำระเพิ่ม ฿${Math.abs(netBalance).toLocaleString()}`}
                      </Typography>
                    </Box>
                  </Box>

                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 2.5 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#94a3b8', fontFamily: 'Kanit, sans-serif' }}>
                      {netBalance >= 0 ? 'เงินมัดจำสุทธิที่ต้องคืน' : 'ยอดเรียกเก็บเพิ่มสุทธิ'}
                    </Typography>
                    <Typography 
                      variant="h4" 
                      sx={{ 
                        fontWeight: 900, 
                        color: netBalance >= 0 ? '#34d399' : '#f87171', 
                        letterSpacing: '-0.5px', 
                        fontFamily: 'Inter, sans-serif' 
                      }}
                    >
                      ฿ {netDisplayAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </Typography>
                  </Box>

                  <Stack spacing={1}>
                    <Button
                      fullWidth
                      variant="contained"
                      startIcon={<PersonCheckIcon sx={{ fontSize: '18px !important' }} />}
                      onClick={handleConfirmReturn}
                      sx={{
                        bgcolor: '#e11d48', py: 1.2, fontWeight: 700, borderRadius: 2.5, textTransform: 'none',
                        fontSize: '0.9rem', fontFamily: 'Kanit, sans-serif',
                        boxShadow: '0 4px 14px rgba(225, 29, 72, 0.3)', '&:hover': { bgcolor: '#be123c' },
                      }}
                    >
                      ยืนยันและไปชำระเงิน
                    </Button>
                  </Stack>
                </Paper>
              </Grid>
            </Grid>
          </Box>
        )}

      </Box>

      <Snackbar open={openSnackbar} autoHideDuration={3000} onClose={() => setOpenSnackbar(false)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity={snackbarSeverity} variant="filled" onClose={() => setOpenSnackbar(false)} sx={{ borderRadius: 2, fontFamily: 'Kanit, sans-serif' }}>
          {snackbarMsg}
        </Alert>
      </Snackbar>
    </Box>
  );
}