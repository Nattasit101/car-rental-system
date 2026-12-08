// frontend/src/pages/Payment.tsx
import { useState, useEffect } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import {
  Box,
  Typography,
  Button,
  TextField,
  Grid,
  Paper,
  InputAdornment,
  Avatar,
  Tab,
  Tabs,
  Chip,
  IconButton,
  Snackbar,
  Alert,
  CircularProgress,
  Stack,
  Divider,
  Dialog,
  DialogContent,
} from '@mui/material';
import CashIcon from '@mui/icons-material/PaymentsOutlined';
import QrIcon from '@mui/icons-material/QrCode2Outlined';
import CreditCardIcon from '@mui/icons-material/CreditCardOutlined';
import ReceiptIcon from '@mui/icons-material/ReceiptLongOutlined';
import CarIcon from '@mui/icons-material/DirectionsCarOutlined';
import OnlineIcon from '@mui/icons-material/EventAvailableOutlined';
import ReturnIcon from '@mui/icons-material/EventRepeatOutlined';
import TicketIcon from '@mui/icons-material/ConfirmationNumberOutlined';
import LocationIcon from '@mui/icons-material/LocationOnOutlined';
import CloseIcon from '@mui/icons-material/CloseOutlined';
import ShieldIcon from '@mui/icons-material/VerifiedUserOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PrintIcon from '@mui/icons-material/Print';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import DiscountRoundedIcon from '@mui/icons-material/DiscountRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

// Import โลโก้พร้อมเพย์
import promptpayLogo from '../assets/พร้อมเพย์.png';

export default function PaymentPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryRefund = searchParams.get('refund') === 'true';
  const queryContractId = searchParams.get('contract_id') || '';
  const queryBookingId = searchParams.get('booking_id') || '';
  const queryTab = searchParams.get('tab');
  const queryReturnPaid = searchParams.get('return_paid') === 'true';
  const [isReturnPaid, setIsReturnPaid] = useState(queryReturnPaid);

  const queryDiff = searchParams.get('diff');
  const queryNewCarId = searchParams.get('new_car_id');
  const customDepositDue = queryDiff ? parseFloat(queryDiff) : null;

  const getCurrentRole = (): string => {
    let role = localStorage.getItem('role') || localStorage.getItem('user_role');
    if (!role) {
      try {
        const userObj = JSON.parse(localStorage.getItem('user') || '{}');
        role = userObj.role || userObj.Role || userObj.user_role;
      } catch {
        role = null;
      }
    }
    return (role || 'Customer').trim();
  };

  const currentRole = getCurrentRole();
  const isCustomer = currentRole.toLowerCase() === 'customer';

  // 📌 ย้าย `incoming` ขึ้นมาประกาศไว้ตรงนี้ก่อนนำไปใช้งานด้านล่าง
  const incoming = location.state as {
    bookingPayload?: any;
    carData?: any;
    promotionData?: any;
    bookingData?: {
      bookingDays: number;
      totalPrice: number;
      customerName: string;
      phone: string;
      email: string;
      nationalId: string;
      driverLicense: string;
    };
    contractData?: {
      totalExtraCharges: number;
      lateFine: number;
      fuelFee: number;
      scratchFee: number;
      dentFee: number;
      cleaningFee: number;
      inspectionStatus: string;
      damageDescription: string;
      currentMileage: string;
      distanceTraveled: number;
      detailedItems?: Array<{
        description: string;
        quantity: string;
        unitPrice: number;
        totalPrice: number;
      }>;
    };
  } | null;

  const [fetchedContract, setFetchedContract] = useState<any>(null);
  const [fetchedCar, setFetchedCar] = useState<any>(incoming?.carData || null);
  const [pendingChangeReq, setPendingChangeReq] = useState<any>(null);
  const [allRequestsList, setAllRequestsList] = useState<any[]>([]);
  const [allCarsList, setAllCarsList] = useState<any[]>([]);

  const [tempCreatedBookingId, setTempCreatedBookingId] = useState<string>(queryBookingId);
  const [isCreatingBooking, setIsCreatingBooking] = useState(false);

  const [localPaidStatus, setLocalPaidStatus] = useState({
    fullPaid: false,
    diffPaid: false,
  });

  const getInitialPhase = () => {
    if (queryTab === '2') return 1;
    if (queryTab === '3') return 2;
    return 0;
  };

  const [paymentPhase, setPaymentPhase] = useState<number>(getInitialPhase());

  const refreshContractData = () => {
    const idToFetch = (queryContractId && queryContractId.trim() !== '')
      ? queryContractId
      : (tempCreatedBookingId || queryBookingId);

    if (idToFetch) {
      const cleanId = idToFetch.replace(/^#/, '');

      Promise.all([
        fetch(`http://localhost:8080/api/contracts/${cleanId}`).then((res) => res.json()).catch(() => null),
        fetch(`http://localhost:8080/api/booking-requests`).then((res) => res.json()).catch(() => null),
        fetch(`http://localhost:8080/api/v1/cars`).then((res) => res.json()).catch(() => null),
      ])
        .then(([contractJson, reqsJson, carsJson]) => {
          if (contractJson) {
            setFetchedContract(contractJson);
          }
          const raw = contractJson?.data || contractJson;
          if (raw?.car) {
            setFetchedCar(raw.car);
          }

          if (carsJson) {
            const carsData = carsJson.data || carsJson || [];
            if (Array.isArray(carsData)) {
              setAllCarsList(carsData);
            }
          }

          if (reqsJson && Array.isArray(reqsJson.data)) {
            const targetBookingId = raw?.booking_id || raw?.booking?.booking_id || tempCreatedBookingId || queryBookingId;
            setAllRequestsList(reqsJson.data);

            const matchingReqs = reqsJson.data.filter(
              (r: any) =>
                r.booking_id === targetBookingId &&
                ['change', 'changedate', 'changecar', 'change_car'].includes((r.request_type || '').toLowerCase()) &&
                !['completed', 'success', 'complete'].includes((r.approval_status || '').toLowerCase())
            );
            matchingReqs.sort((a: any, b: any) => new Date(b.request_date).getTime() - new Date(a.request_date).getTime());
            if (matchingReqs.length > 0) {
              setPendingChangeReq(matchingReqs[0]);
            }
          }
        })
        .catch((err) => console.error('Failed to fetch payment data:', err));
    }
  };

  useEffect(() => {
    const returnPaidParam = searchParams.get('return_paid') === 'true';
    if (returnPaidParam) {
      setIsReturnPaid(true);
    }
    refreshContractData();
  }, [searchParams, queryContractId, queryBookingId, tempCreatedBookingId]);

  useEffect(() => {
    if (queryTab === '2') {
      setPaymentPhase(1);
    } else if (queryTab === '3') {
      setPaymentPhase(2);
    }
  }, [queryTab]);

  const rawData = fetchedContract?.data || fetchedContract;
  
  const rawBookingStatus = String(rawData?.booking_status || rawData?.booking?.booking_status || rawData?.contract_status || "").toUpperCase().trim();
  const isServerCompleted = rawBookingStatus === "COMPLETED" || rawBookingStatus === "COMPLETE";
  const finalReturnPaidState = isReturnPaid || isServerCompleted || queryReturnPaid;

  const paymentsList =
    fetchedContract?.payments ||
    rawData?.payments ||
    rawData?.booking?.payments ||
    rawData?.booking_payments ||
    [];

  const depositPaymentRecord = Array.isArray(paymentsList)
    ? paymentsList.find((p: any) => {
      const type = (p?.payment_type || p?.PaymentType || p?.type || '').toString().toLowerCase();
      return type.includes('deposit') || type === 'มัดจำ';
    })
    : null;

  const fullPaymentRecord = Array.isArray(paymentsList) ? paymentsList.find((p: any) => {
    const status = (p?.payment_status || p?.PaymentStatus || p?.status || '').toString().toLowerCase();
    const type = (p?.payment_type || p?.PaymentType || p?.type || '').toString().toLowerCase();
    const isPaidStatus = status === 'paid' || status === 'completed' || status === 'success';
    const isRentalType = type === 'full' || type === 'rental' || type.includes('full') || type.includes('rental') || type === 'online' || type === 'วันรับรถ';
    return isPaidStatus && isRentalType;
  }) : null;

  const isDepositPaid =
    !!depositPaymentRecord &&
    ['paid', 'completed', 'success'].includes(
      (
        depositPaymentRecord?.payment_status ||
        depositPaymentRecord?.PaymentStatus ||
        depositPaymentRecord?.status ||
        ''
      )
        .toString()
        .toLowerCase()
    );

  const diffPaymentRecord = Array.isArray(paymentsList)
    ? paymentsList.find((p: any) => {
        const type = (p?.payment_type || p?.PaymentType || '').toString().toLowerCase();
        const status = (p?.payment_status || p?.PaymentStatus || '').toString().toLowerCase();
        return type.includes('deposit') && (status === 'paid' || status === 'completed' || status === 'success') && Number(p?.total_amount || p?.TotalAmount || 0) === Number(queryDiff || 0);
      })
    : null;

  const isDiffPaid = queryDiff ? (!!diffPaymentRecord || localPaidStatus.diffPaid) : isDepositPaid;

  const originalStartDate = rawData?.rental_start_date || rawData?.start_date_time || rawData?.booking?.start_date_time || incoming?.bookingPayload?.start_date_time;
  const originalEndDate = rawData?.rental_end_date || rawData?.end_date_time || rawData?.booking?.end_date_time || incoming?.bookingPayload?.end_date_time;
  
  const calculateDays = (start?: string, end?: string) => {
    if (!start || !end) return 1;
    try {
      const diffTime = new Date(end).getTime() - new Date(start).getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays > 0 ? diffDays : 1;
    } catch {
      return 1;
    }
  };

  const originalDays = calculateDays(originalStartDate, originalEndDate);
  
  const carObj = rawData?.booking?.car || fetchedCar || rawData?.car || incoming?.carData;
  const carModelObj = rawData?.booking?.car_model || carObj?.car_model || carObj?.CarModel || rawData?.car_model;

  const carRateFromApi = Number(
    rawData?.booking?.rental_rate ||
    rawData?.rental_rate ||
    carObj?.rental_rate_per_day ||
    carModelObj?.rental_rate_per_day ||
    0
  );
  const rentalRatePerDay = carRateFromApi > 0 ? carRateFromApi : 2500;
  
  const effectiveEndDate = pendingChangeReq && !['rejected', 'reject', 'cancelled'].includes((pendingChangeReq.approval_status || '').toLowerCase()) ? (pendingChangeReq.req_new_end_date || originalEndDate) : originalEndDate;
  const effectiveStartDate = pendingChangeReq && !['rejected', 'reject', 'cancelled'].includes((pendingChangeReq.approval_status || '').toLowerCase()) ? (pendingChangeReq.req_new_start_date || originalStartDate) : originalStartDate;
  const bookingDays = calculateDays(effectiveStartDate, effectiveEndDate);
  
  const actualTotalBookingFee = Number(rawData?.total_amount || rawData?.booking?.total_amount || incoming?.bookingPayload?.total_amount || 0);
  const baseRentalFee = actualTotalBookingFee > 0 ? actualTotalBookingFee : (rentalRatePerDay * bookingDays);
  
  const promotion = incoming?.promotionData || rawData?.promotion || rawData?.booking?.promotion || rawData?.Promotion || rawData?.booking?.Promotion;

  const depositRate = Number(
  rawData?.deposit_rate ??
  rawData?.booking?.deposit_rate ??
  incoming?.bookingPayload?.deposit_rate ??
  30
);

  const rawDepositAmount = Number(
    rawData?.base_deposit_amount ??
    rawData?.booking?.base_deposit_amount ??
    incoming?.bookingPayload?.base_deposit_amount ??
    (
      Number(
        rawData?.base_rental_amount ??
        rawData?.booking?.base_rental_amount ??
        incoming?.bookingPayload?.base_rental_amount ??
        (rentalRatePerDay * bookingDays)
      ) *
      (depositRate / 100)
    )
  );

  const finalDepositAmount = Number(
  rawData?.final_deposit_amount ??
  rawData?.booking?.final_deposit_amount ??
  incoming?.bookingPayload?.final_deposit_amount ??
  0
);

const snapshotDepositDiscountAmount = Number(
  rawData?.deposit_discount_amount ??
  rawData?.booking?.deposit_discount_amount ??
  incoming?.bookingPayload?.deposit_discount_amount ??
  0
);

const depositDiscountAmount =
  snapshotDepositDiscountAmount > 0
    ? snapshotDepositDiscountAmount
    : rawDepositAmount > 0 && finalDepositAmount > 0
      ? Math.max(0, rawDepositAmount - finalDepositAmount)
      : 0;

const snapshotDepositDiscountRate = Number(
  rawData?.deposit_discount_rate ??
  rawData?.booking?.deposit_discount_rate ??
  incoming?.bookingPayload?.deposit_discount_rate ??
  promotion?.deposit_discount_rate ??
  promotion?.DepositDiscountRate ??
  0
);

const depositDiscountRate =
  snapshotDepositDiscountRate > 0
    ? snapshotDepositDiscountRate
    : rawDepositAmount > 0
      ? (depositDiscountAmount / rawDepositAmount) * 100
      : 0;

const onlineDepositDue =
  customDepositDue !== null
    ? customDepositDue
    : finalDepositAmount > 0
      ? finalDepositAmount
      : rawDepositAmount - depositDiscountAmount;

  const rentalDiscountRate =
    Number(
      promotion?.rental_discount_rate ||
      promotion?.RentalDiscountRate
    ) || 0;

  const rawRentalAmount =
    rentalDiscountRate > 0
      ? baseRentalFee / (1 - rentalDiscountRate / 100)
      : baseRentalFee;

  const rentalDiscountAmount = rawRentalAmount - baseRentalFee;
  const additionalDays = Math.max(0, bookingDays - originalDays);
  const diffRentalFee = pendingChangeReq ? (additionalDays * rentalRatePerDay) : baseRentalFee;
  
  const pendingChangeFeeRecord = Array.isArray(paymentsList) ? paymentsList.find((p: any) => {
    const status = (p?.payment_status || p?.PaymentStatus || '').toString().toLowerCase();
    const type = (p?.payment_type || p?.PaymentType || '').toString().toLowerCase();
    return type === 'changefee' && status === 'pending';
  }) : null;

  const currentChangeFeeDue = pendingChangeFeeRecord
    ? Number(pendingChangeFeeRecord.total_amount || pendingChangeFeeRecord.TotalAmount || diffRentalFee)
    : diffRentalFee;

  const pendingChangeFeeRecordCheck = Array.isArray(paymentsList) ? paymentsList.find((p: any) => {
    const status = (p?.payment_status || p?.PaymentStatus || p?.status || '').toString().toLowerCase();
    const type = (p?.payment_type || p?.PaymentType || p?.type || '').toString().toLowerCase();
    return (type === 'changefee' || type.includes('change')) && status === 'pending';
  }) : null;

  const hasPaidChangeFee = Array.isArray(paymentsList) && paymentsList.some((p: any) => {
    const status = (p?.payment_status || p?.PaymentStatus || p?.status || '').toString().toLowerCase();
    const type = (p?.payment_type || p?.PaymentType || p?.type || '').toString().toLowerCase();
    return (type === 'changefee' || type.includes('change')) && (status === 'paid' || status === 'completed' || status === 'success');
  });

  const isChangeFeePaid = !pendingChangeFeeRecordCheck && hasPaidChangeFee;
  const isFullPaid = (pendingChangeReq ? isChangeFeePaid : (!!fullPaymentRecord || isChangeFeePaid)) || localPaidStatus.fullPaid;

  const customerName =
    (rawData?.customer?.user?.first_name
      ? `${rawData.customer.user.first_name} ${rawData.customer.user.last_name || ''}`.trim()
      : rawData?.customer?.driving_license?.full_name_on_license) ||
    incoming?.bookingData?.customerName ||
    incoming?.bookingPayload?.customer_name ||
    'สายชล คำเพ็ง';

  const customerPhone = rawData?.customer?.user?.phone_number || incoming?.bookingData?.phone || incoming?.bookingPayload?.phone_number || '0930824456';

  const carTitle = carModelObj
    ? `${carModelObj.brand || ''} ${carModelObj.model_name || ''}`.trim()
    : (carObj?.brand ? `${carObj.brand} ${carObj.model_name || ''}` : 'Honda CRV');

  const targetCarId = carObj?.car_id || carObj?.CarID || rawData?.car_id || rawData?.booking?.car_id;
  const matchedCar = allCarsList.find((c: any) =>
    c.car_id === targetCarId || c.ID?.toString() === targetCarId?.toString()
  );

  const plateNo =
    matchedCar?.license_plate ||
    matchedCar?.LicensePlate ||
    carObj?.license_plate ||
    carObj?.LicensePlate ||
    rawData?.booking?.car?.license_plate ||
    rawData?.car?.license_plate ||
    '9กษ-2026';

  const activeBookingId = rawData?.booking_id || tempCreatedBookingId || queryBookingId || rawData?.booking?.booking_id || 'BK-2026-007';
  const activeContractNo = (queryContractId && queryContractId.trim() !== '')
    ? queryContractId
    : (rawData?.rental_contract_id || `RC-2026-${activeBookingId.replace('BK-', '')}`);

  const carIdParam = carObj?.id || carObj?.ID || carObj?.CarID || searchParams.get('car_id') || 'CAR-005';
  const pickupIdParam = searchParams.get('pickup_id') || rawData?.pickup_id || rawData?.booking?.pickup_location_id || '2';
  const returnIdParam = searchParams.get('return_id') || rawData?.return_id || rawData?.booking?.return_location_id || '2';
  const startParam = searchParams.get('start') || originalStartDate || '2026-09-12T15:24';
  const endParam = searchParams.get('end') || originalEndDate || '2026-09-16T15:24';

  let overpaidDepositCredit = 0;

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

  if (overpaidDepositCredit === 0 && Array.isArray(paymentsList)) {
    const targetBookingId = rawData?.booking_id || rawData?.booking?.booking_id || tempCreatedBookingId || queryBookingId;
    const rejectedChangeReqs = allRequestsList.filter((r: any) =>
      String(r.booking_id || '').trim() === String(targetBookingId).trim() &&
      ['change', 'changedate', 'changecar', 'change_car'].includes((r.request_type || '').toLowerCase()) &&
      ['rejected', 'reject'].includes((r.approval_status || '').toLowerCase())
    );

    const paidDeposits = paymentsList.filter((p: any) => {
      const type = String(p?.payment_type || p?.PaymentType || '').toLowerCase();
      const status = String(p?.payment_status || p?.PaymentStatus || '').toLowerCase();
      return type.includes('deposit') && ['paid', 'completed', 'success'].includes(status);
    });

    if (rejectedChangeReqs.length > 0 || paidDeposits.length > 1) {
      if (paidDeposits.length > 1) {
        const sortedPys = [...paidDeposits].sort((a, b) => new Date(b.CreatedAt || b.created_at || 0).getTime() - new Date(a.CreatedAt || a.created_at || 0).getTime());
        overpaidDepositCredit = Number(sortedPys[0]?.total_amount || sortedPys[0]?.TotalAmount || 0);
      }
    }
  }

  const rawCheckInDue = baseRentalFee;
  const checkInDue = Math.max(0, rawCheckInDue - overpaidDepositCredit);
  
  const extraCharges = incoming?.contractData?.totalExtraCharges ?? 1500;
  const depositRefund = onlineDepositDue;
  const netReturnDiff = extraCharges - depositRefund;
  const returnDue = netReturnDiff > 0 ? netReturnDiff : 0;
  const refundToCustomer = netReturnDiff <= 0 ? Math.abs(netReturnDiff) : 0;

  const totalAmount = paymentPhase === 0 ? onlineDepositDue : paymentPhase === 1 ? checkInDue : returnDue;

  const [paymentMethod, setPaymentMethod] = useState(0);
  const [receivedAmount, setReceivedAmount] = useState<string>(totalAmount.toString());
  
  const [cardDetails, setCardDetails] = useState({
    cardNumber: '',
    cardHolder: '',
    expiryDate: '',
    cvv: '',
  });

  const [openSnackbar, setOpenSnackbar] = useState(false);
  const [snackbarMsg, setSnackbarMsg] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  const [openRefundModal, setOpenRefundModal] = useState(false);
  const [refundPayments, setRefundPayments] = useState<any[]>([]);
  const [selectedRefund, setSelectedRefund] = useState<any>(null);
  const [refundMethod, setRefundMethod] = useState<'PromptPay' | 'BankTransfer'>('PromptPay');
  const [refundAccountName, setRefundAccountName] = useState<string>('');
  const [refundDestination, setRefundDestination] = useState<string>('');
  const [refundBankName, setRefundBankName] = useState<string>('');
  const [refundTransactionRef, setRefundTransactionRef] = useState<string>('');
  const [isRefundProcessing, setIsRefundProcessing] = useState(false);

  const [openQrModal, setOpenQrModal] = useState(false);
  const isQrPaymentSelected =
    (paymentPhase === 0 && paymentMethod === 0) ||
    (paymentPhase !== 0 && paymentMethod === 1);

  const [modalTimer, setModalTimer] = useState(15 * 60);
  const PROMPTPAY_NUMBER = '0891234567';

  useEffect(() => {
    setReceivedAmount(totalAmount.toString());
  }, [totalAmount, paymentPhase]);

  const [timeLeft, setTimeLeft] = useState(8 * 60);
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let modalInterval: ReturnType<typeof setInterval>;
    if (openQrModal) {
      modalInterval = setInterval(() => {
        setModalTimer((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(modalInterval);
  }, [openQrModal]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const receivedNum = parseFloat(receivedAmount) || 0;
  const changeAmount = Math.max(0, receivedNum - totalAmount);
  const isInsufficientCash = paymentPhase !== 0 && paymentMethod === 0 && receivedNum < totalAmount && totalAmount > 0;

  const handleOpenInvoice = (phaseType: 'deposit' | 'rental') => {
    const isDeposit = phaseType === 'deposit';
    const phaseName = isDeposit ? (queryDiff ? 'ชำระส่วนต่างค่ามัดจำเพิ่ม' : 'ชำระเงินมัดจำ') : (pendingChangeReq ? 'ชำระค่าเช่าส่วนต่างเพิ่ม' : 'ชำระค่าเช่า (รับรถ)');
    const itemTotal = isDeposit ? onlineDepositDue : totalAmount;

    let invoiceItems = [];

    if (isDeposit) {
      if (queryDiff) {
        invoiceItems.push({
          description: `ส่วนต่างค่ามัดจำรถยนต์ (เพิ่มเติมจากการเปลี่ยนรถ)`,
          quantity: '1 รายการ',
          unitPrice: Number(queryDiff),
          totalPrice: Number(queryDiff),
        });
      } else {
        invoiceItems.push({
          description: `เงินมัดจำค้ำประกันตั้งต้น (${depositRate ?? 30}%) (${carTitle})`,
          quantity: '1 รายการ',
          unitPrice: rawDepositAmount,
          totalPrice: rawDepositAmount,
        });
        if (depositDiscountAmount > 0) {
          invoiceItems.push({
            description: `ส่วนลดโปรโมชันมัดจำพิเศษ (${depositDiscountRate}%)`,
            quantity: '1 รายการ',
            unitPrice: -depositDiscountAmount,
            totalPrice: -depositDiscountAmount,
          });
        }
      }
    } else {
      if (pendingChangeReq) {
        invoiceItems.push({
          description: `ค่าเช่ารถยนต์ส่วนต่างเพิ่ม (${additionalDays} วัน)`,
          quantity: `${additionalDays} วัน`,
          unitPrice: rentalRatePerDay,
          totalPrice: diffRentalFee,
        });
      } else {
        invoiceItems.push({
          description: `ค่าบริการเช่ารถยนต์ (${carTitle}) จำนวน ${bookingDays} วัน`,
          quantity: `${bookingDays} วัน`,
          unitPrice: rawRentalAmount / bookingDays,
          totalPrice: rawRentalAmount,
        });
        if (rentalDiscountAmount > 0) {
          invoiceItems.push({
            description: `ส่วนลดโปรโมชั่นค่าเช่าเทศกาล (${rentalDiscountRate}%)`,
            quantity: '1 รายการ',
            unitPrice: -rentalDiscountAmount,
            totalPrice: -rentalDiscountAmount,
          });
        }
      }
    }

    navigate(`/invoice?contract_id=${activeContractNo}&booking_id=${activeBookingId}`, {
      state: {
        invoiceData: {
          contractNo: activeContractNo,
          bookingId: activeBookingId,
          plateNo: plateNo,
          carModel: carTitle,
          customerName: customerName,
          totalAmount: itemTotal,
          paymentPhase: phaseName,
          paymentMethod: 'โอนเงินผ่านธนาคาร',
          processedBy: isCustomer ? 'ระบบชำระเงินอัตโนมัติ' : 'เจ้าหน้าที่บริการ (Staff)',
          paidAt: new Date().toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' }),
          returnUrl: `/payment?booking_id=${activeBookingId}&tab=${isDeposit ? 1 : 2}`,
          items: invoiceItems,
        },
      },
    });
  };

  const handleOpenReturnInvoice = () => {
    const finalInvoiceAmount = extraCharges > 0 ? extraCharges : 1500;

    const returnItems = incoming?.contractData?.detailedItems || [
      {
        description: `ค่าปรับ / ส่วนต่างขากลับ (${carTitle})`,
        quantity: '1 รายการ',
        unitPrice: finalInvoiceAmount,
        totalPrice: finalInvoiceAmount,
      },
    ];

    navigate(`/invoice?contract_id=${activeContractNo}&booking_id=${activeBookingId}`, {
      state: {
        invoiceData: {
          contractNo: activeContractNo,
          bookingId: activeBookingId,
          plateNo: plateNo,
          carModel: carTitle,
          customerName: customerName,
          totalAmount: finalInvoiceAmount,
          vatIncluded: Math.round(finalInvoiceAmount * 0.07 * 100) / 100,
          paymentPhase: 'สรุปยอดขากลับและคืนมัดจำ',
          paymentMethod: paymentMethod === 0 ? 'เงินสด' : paymentMethod === 1 ? 'พร้อมเพย์ (PromptPay QR)' : 'บัตรเครดิต',
          processedBy: 'เจ้าหน้าที่บริการ (Staff)',
          paidAt: new Date().toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' }),
          returnUrl: `/payment?booking_id=${activeBookingId}&tab=3&return_paid=true`,
          items: returnItems,
        },
      },
    });
  };

  const submitChangeCarRequestIfNeeded = async (targetBookingId: string) => {
    if (queryDiff) {
      try {
        const targetCarId = queryNewCarId || carObj?.car_id || carObj?.id || 'CAR-5';
        const reasonText = `ขอเปลี่ยนไปใช้รถรหัส: ${targetCarId} | ชำระส่วนต่างมัดจำเพิ่มเรียบร้อยแล้ว: ฿${Number(queryDiff).toFixed(2)}`;
        
        const reqRes = await axios.get(`http://localhost:8080/api/booking-requests`).catch(() => ({ data: { data: [] } }));
        const allReqs = reqRes.data?.data || reqRes.data || [];
        const exists = allReqs.some((r: any) => 
          String(r.booking_id || r.BookingID).toUpperCase() === String(targetBookingId).toUpperCase() &&
          String(r.request_type || r.RequestType).trim() === 'ChangeCar'
        );

        if (!exists) {
          await axios.post(`http://localhost:8080/api/booking-requests`, {
            booking_id: targetBookingId,
            request_type: 'ChangeCar',
            request_reason: reasonText,
          });
        }
      } catch (e) {
        console.error('Failed to create change car request:', e);
      }
    }
  };

  const createBookingIfNeeded = async (): Promise<string> => {
    if (tempCreatedBookingId) return tempCreatedBookingId;
    if (isCreatingBooking) {
      while (!tempCreatedBookingId) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      return tempCreatedBookingId;
    }

    if (incoming?.bookingPayload) {
      setIsCreatingBooking(true);
      try {
        const res = await axios.post("http://localhost:8080/api/v1/bookings", incoming.bookingPayload);
        const saved = res.data.data || res.data;
        const newId = saved?.booking_id || saved?.BookingID || saved?.ID || `BK-2026-${Date.now().toString().slice(-6)}`;
        setTempCreatedBookingId(newId);
        return newId;
      } catch (err) {
        console.error("Failed to create booking on payment confirmation:", err);
        throw err;
      } finally {
        setIsCreatingBooking(false);
      }
    }
    return activeBookingId || queryBookingId;
  };

  const handleVerifyBankPayment = async () => {
    setIsVerifying(true);
    try {
      const realBookingId = await createBookingIfNeeded();
      const currentPaymentType = paymentPhase === 2 ? 'Return' : (paymentPhase === 0 ? 'Deposit' : (pendingChangeReq ? 'ChangeFee' : 'Full'));

      await fetch(`http://localhost:8080/api/v1/bookings/${realBookingId}/payment`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payment_type: currentPaymentType,
          payment_status: 'Paid',
          payment_method: 'BankTransfer (PROMPTPAY)',
          total_amount: totalAmount,
        }),
      });

      await submitChangeCarRequestIfNeeded(realBookingId);

      setOpenQrModal(false);
      setSnackbarMsg('ตรวจสอบยอดเงินสำเร็จและบันทึกเข้าสู่ระบบเรียบร้อยแล้ว!');
      setOpenSnackbar(true);

      if (paymentPhase === 0) {
        setTimeout(() => {
          const successUrl = queryDiff 
            ? `/booking-success?booking_id=${realBookingId}&diff=${queryDiff}`
            : `/booking-success?booking_id=${realBookingId}`;
          navigate(successUrl);
        }, 1500);
      } else if (paymentPhase === 2) {
        setIsReturnPaid(true);
        refreshContractData();
      } else {
        setLocalPaidStatus(prev => ({ ...prev, fullPaid: true }));
        refreshContractData();
      }

    } catch (err) {
      console.error(err);
      alert('เกิดข้อผิดพลาดในการอัปเดตข้อมูลลงระบบ');
    } finally {
      setIsVerifying(false);
    }
  };

  const loadPendingRefunds = async () => {
    try {
      const res = await fetch('http://localhost:8080/api/payments');
      if (!res.ok) throw new Error();

      const json = await res.json();
      const list = (json.data || []).filter((p: any) =>
        String(p.payment_type || p.PaymentType || '').toLowerCase() === 'refund' &&
        String(p.payment_status || p.PaymentStatus || '').toLowerCase() === 'pending'
      );

      setRefundPayments(list);
      const target = list.find((p: any) => String(p.booking_id || p.BookingID) === String(queryBookingId || tempCreatedBookingId)) || list[0] || null;
      setSelectedRefund(target);
      return { list, target };
    } catch {
      setRefundPayments([]);
      setSelectedRefund(null);
      return { list: [], target: null };
    }
  };

  const handleOpenRefundModal = async () => {
    const { target } = await loadPendingRefunds();
    const user = target?.booking?.customer?.user;
    setRefundMethod('PromptPay');
    setRefundAccountName(user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : '');
    setRefundDestination(user?.phone_number || '');
    setRefundBankName('');
    setRefundTransactionRef(`REF-${Date.now()}`);
    setOpenRefundModal(true);
  };

  useEffect(() => {
    if (queryRefund && !isCustomer) {
      handleOpenRefundModal();
    }
  }, [queryRefund]);

  const handleSelectRefund = (refund: any) => {
    const user = refund?.booking?.customer?.user;
    setSelectedRefund(refund);
    setRefundAccountName(user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : '');
    setRefundDestination(refundMethod === 'PromptPay' ? (user?.phone_number || '') : '');
    setRefundBankName('');
    setRefundTransactionRef(`REF-${Date.now()}`);
  };

  const handleConfirmRefund = async () => {
    if (!selectedRefund || !refundAccountName.trim() || !refundDestination.trim() ||
      (refundMethod === 'BankTransfer' && !refundBankName.trim())) {
      setSnackbarMsg('กรุณากรอกข้อมูลคืนเงินให้ครบ');
      setOpenSnackbar(true);
      return;
    }

    if (refundMethod === 'BankTransfer' && !/^\d{10}$/.test(refundDestination)) {
      setSnackbarMsg('เลขบัญชีธนาคารต้องเป็นตัวเลข 10 หลัก');
      setOpenSnackbar(true);
      return;
    }

    setIsRefundProcessing(true);
    try {
      const bookingId = selectedRefund.booking_id || selectedRefund.BookingID;
      const amount = Number(selectedRefund.total_amount || selectedRefund.TotalAmount || 0);
      const res = await fetch(`http://localhost:8080/api/v1/bookings/${bookingId}/payment`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payment_type: 'Refund',
          payment_status: 'Refunded',
          payment_method: refundMethod === 'PromptPay' ? 'Refund-PromptPay' : 'Refund-BankTransfer',
          total_amount: amount,
          refund_account_name: refundAccountName.trim(),
          refund_account_number: refundDestination.trim(),
          refund_bank_name: refundMethod === 'PromptPay' ? 'PromptPay' : refundBankName.trim(),
          refund_transaction_ref: refundTransactionRef.trim(),
        }),
      });
      if (!res.ok) throw new Error();

      setSnackbarMsg(`คืนเงิน ${bookingId} จำนวน ฿${amount.toLocaleString()} สำเร็จ`);
      setOpenSnackbar(true);
      const { list: remain } = await loadPendingRefunds();
      if (remain.length === 0) setOpenRefundModal(false);

      setTimeout(() => {
        navigate('/booking-requests');
      }, 1500);
    } catch {
      setSnackbarMsg('คืนเงินไม่สำเร็จ');
      setOpenSnackbar(true);
    } finally {
      setIsRefundProcessing(false);
    }
  };

  const handleConfirmPayment = async () => {
    setIsProcessing(true);

    const paymentMethodName =
      paymentPhase === 0
        ? paymentMethod === 0 ? 'BankTransfer' : 'CreditCard'
        : paymentMethod === 0 ? 'Cash' : paymentMethod === 1 ? 'BankTransfer' : 'CreditCard';

    try {
      const realBookingId = await createBookingIfNeeded();
      const currentPaymentType = paymentPhase === 2 ? 'Return' : (paymentPhase === 0 ? 'Deposit' : (pendingChangeReq ? 'ChangeFee' : 'Full'));

      await fetch(`http://localhost:8080/api/v1/bookings/${realBookingId}/payment`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payment_type: currentPaymentType,
          payment_status: 'Paid',
          payment_method: paymentMethodName,
          total_amount: totalAmount,
        }),
      });

      await submitChangeCarRequestIfNeeded(realBookingId);

      setSnackbarMsg('บันทึกการชำระเงินสำเร็จ!');
      setOpenSnackbar(true);

      if (paymentPhase === 0) {
        setTimeout(() => {
          const successUrl = queryDiff 
            ? `/booking-success?booking_id=${realBookingId}&diff=${queryDiff}`
            : `/booking-success?booking_id=${realBookingId}`;
          navigate(successUrl);
        }, 1500);
      } else if (paymentPhase === 2) {
        setIsReturnPaid(true);
        refreshContractData();
      } else {
        setLocalPaidStatus(prev => ({ ...prev, fullPaid: true }));
        refreshContractData();
      }

    } catch (e) {
      console.error(e);
      alert('เกิดข้อผิดพลาดในการเชื่อมต่อฐานข้อมูล');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f8fafc', pb: 8, fontFamily: 'Kanit, Inter, sans-serif' }}>
      <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1440, mx: 'auto' }}>
        
        {/* Header พร้อมปุ่มย้อนกลับอัจฉริยะ (navigate(-1)) */}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 2, mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Typography variant="h4" sx={{ fontWeight: 800, color: '#0f172a', fontSize: '24px', fontFamily: 'Kanit, sans-serif' }}>
              ธุรกรรมทางการเงิน
            </Typography>
            <Chip 
              icon={<ShieldIcon sx={{ fontSize: '16px !important' }} />}
              label={isCustomer ? "มุมมองลูกค้า (Customer View)" : `สิทธิ์: ${currentRole === 'Employee' ? 'พนักงานบริการ (Staff)' : currentRole}`}
              color={isCustomer ? "default" : "error"}
              variant="outlined"
              sx={{ 
                fontWeight: 700, 
                fontFamily: 'Kanit, sans-serif', 
                borderColor: isCustomer ? '#94a3b8' : '#e11d48', 
                color: isCustomer ? '#475569' : '#e11d48', 
                borderRadius: 2 
              }}
            />
          </Box>

          {!isCustomer && (
            <Button
              variant="outlined"
              startIcon={<ReturnIcon />}
              onClick={handleOpenRefundModal}
              sx={{ borderColor: '#e11d48', color: '#e11d48', fontWeight: 700, borderRadius: 2.5, textTransform: 'none' }}
            >
              รายการคืนเงิน
            </Button>
          )}
        </Box>

        {/* Tab 3 ขั้นตอน */}
        <Paper elevation={0} sx={{ p: 1, mb: 4, borderRadius: 3.5, bgcolor: '#ffffff', border: '1px solid #e2e8f0', boxShadow: '0 4px 20px rgba(0,0,0,0.02)' }}>
          <Tabs
            value={paymentPhase}
            onChange={(_, val) => {
              setPaymentPhase(val);
              setPaymentMethod(0);
            }}
            variant="fullWidth"
            sx={{
              '& .MuiTab-root': { fontWeight: 700, fontSize: '15px', textTransform: 'none', borderRadius: 3, minHeight: 48, color: '#64748b', fontFamily: 'Kanit, sans-serif' },
              '& .Mui-selected': {
                color: '#ffffff !important',
                bgcolor: paymentPhase === 2 && finalReturnPaidState ? '#e11d48 !important' : '#e11d48 !important',
                boxShadow: paymentPhase === 2 && finalReturnPaidState ? '0 4px 12px rgba(22, 163, 74, 0.3)' : '0 4px 12px rgba(225, 29, 72, 0.3)',
              },
              '& .MuiTabs-indicator': { display: 'none' },
            }}
          >
            <Tab 
              icon={isDiffPaid ? <CheckCircleOutlinedIcon sx={{ fontSize: 18, mr: 0.5, color: paymentPhase === 0 ? '#fff' : '#16a34a' }} /> : <OnlineIcon sx={{ fontSize: 18, mr: 0.5 }} />} 
              iconPosition="start" 
              label={queryDiff ? "1. ชำระส่วนต่างค่ามัดจำเพิ่ม" : "1. ชำระเงินมัดจำออนไลน์"} 
            />
            <Tab 
              icon={isFullPaid ? <CheckCircleOutlinedIcon sx={{ fontSize: 18, mr: 0.5, color: paymentPhase === 1 ? '#fff' : '#16a34a' }} /> : <CarIcon sx={{ fontSize: 18, mr: 0.5 }} />} 
              iconPosition="start" 
              label={pendingChangeReq ? "2. ชำระค่าเช่าส่วนต่างเพิ่ม" : "2. ชำระค่าเช่า (วันรับรถ)"} 
            />
            <Tab 
              icon={finalReturnPaidState ? <CheckCircleOutlinedIcon sx={{ fontSize: 18, mr: 0.5, color: paymentPhase === 2 ? '#fff' : '#16a34a' }} /> : <ReturnIcon sx={{ fontSize: 18, mr: 0.5 }} />} 
              iconPosition="start" 
              label="3. สรุปยอดและคืนมัดจำ" 
            />
          </Tabs>
        </Paper>

        <Grid container spacing={3.5}>
          {/* ฝั่งซ้าย: ข้อมูลสรุปยอดและโปรโมชั่น */}
          <Grid size={{ xs: 12, lg: 7.5 }}>
            {paymentPhase === 0 && (
              <Box sx={{ mb: 2 }}>
                <Button
                  variant="outlined"
                  startIcon={<ArrowBackIcon sx={{ fontSize: '16px !important' }} />}
                  onClick={() => navigate(-1)}
                  sx={{
                    borderColor: '#cbd5e1',
                    color: '#334155',
                    bgcolor: '#ffffff',
                    borderRadius: 2.5,
                    textTransform: 'none',
                    fontWeight: 700,
                    fontSize: '13px',
                    fontFamily: 'Kanit, sans-serif',
                    px: 2.5,
                    py: 0.8,
                    boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
                    '&:hover': { borderColor: '#94a3b8', bgcolor: '#f1f5f9' },
                  }}
                >
                  ย้อนกลับ
                </Button>
              </Box>
            )}

            <Paper elevation={0} sx={{ p: 4, borderRadius: 4, mb: 3.5, bgcolor: '#0f172a', color: '#ffffff', boxShadow: '0 12px 32px rgba(15, 23, 42, 0.18)', border: '1px solid #1e293b' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
                <Box>
                  <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600, fontSize: '14px', fontFamily: 'Kanit, sans-serif' }}>
                    {paymentPhase === 0 ? (queryDiff ? 'ยอดส่วนต่างค่ามัดจำที่ต้องชำระเพิ่ม' : (isDepositPaid ? 'ยอดเงินมัดจำ (ชำระแล้ว)' : 'ยอดมัดจำออนไลน์ที่ต้องชำระ')) : paymentPhase === 1 ? (pendingChangeReq ? 'ยอดค่าเช่าส่วนต่างที่ต้องชำระเพิ่ม' : (isFullPaid ? 'ยอดชำระวันรับรถ (ชำระแล้ว)' : 'ยอดชำระวันรับรถสุทธิ')) : 'ยอดส่วนต่างสุทธิขากลับ'}
                  </Typography>
                  <Typography variant="h3" sx={{ fontWeight: 900, color: '#34d399', mt: 0.5, fontSize: '38px', fontFamily: 'Inter, sans-serif', textShadow: '0 0 20px rgba(52, 211, 153, 0.25)' }}>
                    ฿ {totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </Typography>
                </Box>

                {paymentPhase === 0 && (
                  <Chip 
                    label={isDiffPaid ? 'ชำระมัดจำแล้ว' : (queryDiff ? 'รอชำระส่วนต่างมัดจำ' : 'รอชำระมัดจำ')} 
                    icon={isDiffPaid ? <CheckCircleOutlinedIcon sx={{ '&&': { color: '#4ade80', fontSize: 16 } }} /> : <ReceiptIcon sx={{ '&&': { color: '#f87171', fontSize: 16 } }} />} 
                    sx={{ bgcolor: isDiffPaid ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)', color: isDiffPaid ? '#4ade80' : '#f87171', fontWeight: 700, borderRadius: 2, px: 1, fontFamily: 'Kanit, sans-serif' }} 
                  />
                )}

                {paymentPhase === 1 && (
                  <Chip 
                    label={isFullPaid ? 'ชำระครบแล้ว' : (pendingChangeReq ? 'รอชำระส่วนต่างเพิ่ม' : 'รอชำระวันรับรถ')} 
                    icon={isFullPaid ? <CheckCircleOutlinedIcon sx={{ '&&': { color: '#4ade80', fontSize: 16 } }} /> : <ReceiptIcon sx={{ '&&': { color: '#f87171', fontSize: 16 } }} />} 
                    sx={{ bgcolor: isFullPaid ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)', color: isFullPaid ? '#4ade80' : '#f87171', fontWeight: 700, borderRadius: 2, px: 1, fontFamily: 'Kanit, sans-serif' }} 
                  />
                )}

                {paymentPhase === 2 && (
                  <Chip 
                    label={finalReturnPaidState ? "ชำระเงินเรียบร้อยแล้ว" : "รอดำเนินการคืนรถ"} 
                    icon={<ReceiptIcon sx={{ '&&': { color: finalReturnPaidState ? '#4ade80' : '#94a3b8', fontSize: 16 } }} />} 
                    sx={{ bgcolor: finalReturnPaidState ? 'rgba(34, 197, 94, 0.15)' : 'rgba(148, 163, 184, 0.15)', color: finalReturnPaidState ? '#4ade80' : '#94a3b8', fontWeight: 700, borderRadius: 2, px: 1, fontFamily: 'Kanit, sans-serif' }} 
                  />
                )}
              </Box>

              <Divider sx={{ borderColor: '#334155', my: 2.5 }} />

              <Grid container spacing={2.5}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                    <TicketIcon sx={{ color: '#f43f5e', fontSize: 20 }} />
                    <Box>
                      <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', fontSize: '12px', fontFamily: 'Kanit, sans-serif' }}>รหัสการจอง (Booking ID)</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 800, color: '#f8fafc', fontSize: '15px', fontFamily: 'Inter, sans-serif' }}>#{activeBookingId}</Typography>
                    </Box>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <CarIcon sx={{ color: '#f43f5e', fontSize: 20 }} />
                    <Box>
                      <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', fontSize: '12px', fontFamily: 'Kanit, sans-serif' }}>รถยนต์</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#f8fafc', fontSize: '15px', fontFamily: 'Kanit, Inter, sans-serif' }}>{carTitle} ({plateNo})</Typography>
                    </Box>
                  </Box>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                    <Avatar sx={{ width: 26, height: 26, bgcolor: '#334155', fontSize: '12px', fontWeight: 700, fontFamily: 'Kanit, sans-serif' }}>
                      {customerName.slice(0, 1)}
                    </Avatar>
                    <Box>
                      <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', fontSize: '12px', fontFamily: 'Kanit, sans-serif' }}>ผู้เช่า</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#f8fafc', fontSize: '15px', fontFamily: 'Kanit, sans-serif' }}>{customerName} ({customerPhone})</Typography>
                    </Box>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <LocationIcon sx={{ color: '#f43f5e', fontSize: 20 }} />
                    <Box>
                      <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', fontSize: '12px', fontFamily: 'Kanit, sans-serif' }}>ระยะเวลาเช่า</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#f8fafc', fontSize: '15px', fontFamily: 'Kanit, Inter, sans-serif' }}>{bookingDays} วัน</Typography>
                    </Box>
                  </Box>
                </Grid>
              </Grid>
            </Paper>

            {paymentPhase === 0 && (
              <Paper elevation={0} sx={{ p: 4, borderRadius: 4, mb: 3.5, border: '1px solid #e2e8f0', bgcolor: '#ffffff', boxShadow: '0 4px 20px rgba(0,0,0,0.02)' }}>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', mb: 3, fontSize: '18px', fontFamily: 'Kanit, sans-serif' }}>
                  {queryDiff ? 'รายละเอียดส่วนต่างค่ามัดจำเพิ่ม' : 'รายละเอียดเงินมัดจำและส่วนลดโปรโมชัน'}
                </Typography>
                <Stack spacing={2.5}>
                  <Box sx={{ p: 2.5, borderRadius: 3, bgcolor: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="body1" sx={{ fontSize: '15px', fontWeight: 600, color: '#334155', fontFamily: 'Kanit, sans-serif' }}>เงินมัดจำค้ำประกันตั้งต้น ({depositRate ?? 30}%)</Typography>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, fontSize: '17px', fontFamily: 'Inter, sans-serif' }}>฿ {rawDepositAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Typography>
                  </Box>

                  {depositDiscountAmount > 0 && (
                    <Box 
                      sx={{ 
                        p: 2.5, 
                        borderRadius: 3, 
                        background: 'linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%)', 
                        border: '1.5px dashed #f43f5e', 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center',
                        boxShadow: '0 4px 12px rgba(225, 29, 72, 0.05)'
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Box sx={{ width: 36, height: 36, borderRadius: 2, bgcolor: '#e11d48', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <DiscountRoundedIcon sx={{ fontSize: 20 }} />
                        </Box>
                        <Box>
                          <Typography variant="body1" sx={{ fontSize: '15px', fontWeight: 800, color: '#9f1239', fontFamily: 'Kanit, sans-serif' }}>
                            ส่วนลดโปรโมชันมัดจำพิเศษ ({depositDiscountRate}%)
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#be123c', fontFamily: 'Kanit, sans-serif' }}>
                            สิทธิพิเศษคูปองส่วนลดอัตโนมัติจากระบบ
                          </Typography>
                        </Box>
                      </Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 900, color: '#e11d48', fontSize: '18px', fontFamily: 'Inter, sans-serif' }}>
                        - ฿ {depositDiscountAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </Typography>
                    </Box>
                  )}

                  <Box sx={{ p: 3, borderRadius: 3.5, bgcolor: '#f0fdf4', border: '1.5px solid #bbf7d0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#166534', fontSize: '16px', fontFamily: 'Kanit, sans-serif' }}>✅ ยอดชำระมัดจำออนไลน์สุทธิ</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 900, color: '#16a34a', fontSize: '22px', fontFamily: 'Inter, sans-serif' }}>฿ {onlineDepositDue.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Typography>
                  </Box>
                </Stack>
              </Paper>
            )}

            {paymentPhase === 1 && (
              <Paper elevation={0} sx={{ p: 4, borderRadius: 4, mb: 3.5, border: '1px solid #e2e8f0', bgcolor: '#ffffff', boxShadow: '0 4px 20px rgba(0,0,0,0.02)' }}>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', mb: 3, fontSize: '18px', fontFamily: 'Kanit, sans-serif' }}>
                  {pendingChangeReq ? 'รายละเอียดค่าเช่าส่วนต่างที่เพิ่มขึ้น' : 'รายละเอียดค่าเช่าและส่วนลดโปรโมชั่นวันรับรถ'}
                </Typography>
                <Stack spacing={2.5}>
                  {pendingChangeReq ? (
                    <Box sx={{ p: 3, borderRadius: 3.5, bgcolor: '#fffbeb', border: '1.5px solid #fde68a', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box>
                        <Typography variant="body1" sx={{ fontSize: '16px', fontWeight: 800, color: '#b45309', fontFamily: 'Kanit, sans-serif' }}>
                          ⚡ ค่าเช่าส่วนต่างเพิ่ม ({additionalDays} วัน)
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#92400e', fontFamily: 'Kanit, sans-serif' }}>
                          จากเดิม {originalDays} วัน เปลี่ยนเป็น {bookingDays} วัน (อัตรา ฿{rentalRatePerDay.toLocaleString()}/วัน)
                        </Typography>
                      </Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 900, color: '#d97706', fontSize: '19px', fontFamily: 'Inter, sans-serif' }}>
                        ฿ {diffRentalFee.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </Typography>
                    </Box>
                  ) : (
                    <>
                      <Box sx={{ p: 2.5, borderRadius: 3, bgcolor: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="body1" sx={{ fontSize: '15px', fontWeight: 600, color: '#334155', fontFamily: 'Kanit, sans-serif' }}>ค่าเช่ารถยนต์ก่อนส่วนลด ({bookingDays} วัน)</Typography>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700, fontSize: '17px', fontFamily: 'Inter, sans-serif' }}>฿ {rawRentalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Typography>
                      </Box>
                      {rentalDiscountAmount > 0 && (
                        <Box 
                          sx={{ 
                            p: 2.5, 
                            borderRadius: 3, 
                            background: 'linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%)', 
                            border: '1.5px dashed #f43f5e', 
                            display: 'flex', 
                            justifyContent: 'space-between', 
                            alignItems: 'center',
                            boxShadow: '0 4px 12px rgba(225, 29, 72, 0.05)'
                          }}
                        >
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <Box sx={{ width: 36, height: 36, borderRadius: 2, bgcolor: '#e11d48', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <DiscountRoundedIcon sx={{ fontSize: 20 }} />
                            </Box>
                            <Box>
                              <Typography variant="body1" sx={{ fontSize: '15px', fontWeight: 800, color: '#9f1239', fontFamily: 'Kanit, sans-serif' }}>
                                ส่วนลดโปรโมชั่นค่าเช่าเทศกาล ({rentalDiscountRate}%)
                              </Typography>
                              <Typography variant="caption" sx={{ color: '#be123c', fontFamily: 'Kanit, sans-serif' }}>
                                หักลดอัตโนมัติจากแพ็กเกจแคมเปญ
                              </Typography>
                            </Box>
                          </Box>
                          <Typography variant="subtitle1" sx={{ fontWeight: 900, color: '#e11d48', fontSize: '18px', fontFamily: 'Inter, sans-serif' }}>
                            - ฿ {rentalDiscountAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </Typography>
                        </Box>
                      )}

                      <Box sx={{ p: 3, borderRadius: 3.5, bgcolor: '#f0fdf4', border: '1.5px solid #bbf7d0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#166534', fontSize: '16px', fontFamily: 'Kanit, sans-serif' }}>✅ ยอดชำระสุทธิวันรับรถ (หลังหักส่วนลด)</Typography>
                        <Typography variant="h6" sx={{ fontWeight: 900, color: '#16a34a', fontSize: '22px', fontFamily: 'Inter, sans-serif' }}>฿ {checkInDue.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Typography>
                      </Box>
                    </>
                  )}
                </Stack>
              </Paper>
            )}

            {paymentPhase === 2 && (
              <Paper elevation={0} sx={{ p: 4, borderRadius: 4, mb: 3.5, border: '1px solid #e2e8f0', bgcolor: '#ffffff', boxShadow: '0 4px 20px rgba(0,0,0,0.02)' }}>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', mb: 3, fontSize: '18px', fontFamily: 'Kanit, sans-serif' }}>
                  สรุปยอดขากลับและส่วนลดโปรโมชั่นคืนรถ
                </Typography>
                <Stack spacing={2.5}>
                  <Box sx={{ p: 2.5, borderRadius: 3, bgcolor: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="body1" sx={{ fontSize: '15px', fontWeight: 600, color: '#334155', fontFamily: 'Kanit, sans-serif' }}>รวมค่าปรับ / ค่าน้ำมัน / ค่าเสียหายขากลับ</Typography>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, fontSize: '17px', fontFamily: 'Inter, sans-serif' }}>฿ {extraCharges.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Typography>
                  </Box>

                  <Box sx={{ p: 2.5, borderRadius: 3, bgcolor: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="body1" sx={{ fontSize: '15px', fontWeight: 600, color: '#334155', fontFamily: 'Kanit, sans-serif' }}>หักลบจากเงินมัดจำค้ำประกันเดิม</Typography>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, fontSize: '17px', fontFamily: 'Inter, sans-serif' }}>- ฿ {depositRefund.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Typography>
                  </Box>

                  <Box sx={{ p: 3, borderRadius: 3.5, bgcolor: '#f0fdf4', border: '1.5px solid #bbf7d0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#166534', fontSize: '16px', fontFamily: 'Kanit, sans-serif' }}>✅ เงินมัดจำสุทธิที่ต้องคืนลูกค้า</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 900, color: '#16a34a', fontSize: '22px', fontFamily: 'Inter, sans-serif' }}>฿ {refundToCustomer.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Typography>
                  </Box>
                </Stack>
              </Paper>
            )}
          </Grid>

          {/* ฝั่งขวา: การ์ดฟอร์มการชำระเงิน หรือแจ้งเตือน Read-Only */}
          <Grid size={{ xs: 12, lg: 4.5 }}>
            {paymentPhase === 2 && finalReturnPaidState ? (
              <Paper elevation={0} sx={{ p: 4, borderRadius: 4, mb: 3.5, border: '1px solid #e2e8f0', bgcolor: '#ffffff' }}>
                <Box sx={{ textAlign: 'center', mb: 3 }}>
                  <Avatar sx={{ width: 60, height: 60, bgcolor: '#dcfce7', color: '#16a34a', mx: 'auto', mb: 2 }}>
                    <CheckCircleOutlinedIcon sx={{ fontSize: 36 }} />
                  </Avatar>
                  <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', fontFamily: 'Kanit, sans-serif' }}>
                    ชำระเงินค่าปรับและสรุปยอดขากลับเรียบร้อยแล้ว
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#64748b', fontFamily: 'Kanit, sans-serif', mb: 2.5 }}>
                    ปิดรายการเช่ารถยนต์และคืนเงินมัดจำสมบูรณ์
                  </Typography>

                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<PrintIcon />}
                    onClick={handleOpenReturnInvoice}
                    sx={{ mb: 2, py: 1.2, fontWeight: 700, borderRadius: 2.5, textTransform: 'none', borderColor: '#16a34a', color: '#16a34a', fontFamily: 'Kanit, sans-serif', '&:hover': { bgcolor: '#f0fdf4', borderColor: '#15803d' } }}
                  >
                    พิมพ์ใบเสร็จรับเงินขากลับ
                  </Button>
                </Box>

                {!isCustomer && (
                  <Button
                    fullWidth
                    variant="contained"
                    onClick={() => navigate('/contract')}
                    sx={{ py: 1.4, fontWeight: 700, borderRadius: 2.5, textTransform: 'none', bgcolor: '#16a34a', fontFamily: 'Kanit, sans-serif', fontSize: '15px', '&:hover': { bgcolor: '#15803d' } }}
                  >
                    เสร็จสิ้นกระบวนการทั้งหมด →
                  </Button>
                )}
              </Paper>
            ) : paymentPhase === 0 && isDiffPaid ? (
              <Paper elevation={0} sx={{ p: 4, borderRadius: 4, mb: 3.5, border: '1px solid #e2e8f0', bgcolor: '#ffffff' }}>
                <Box sx={{ textAlign: 'center', mb: 3 }}>
                  <Avatar sx={{ width: 60, height: 60, bgcolor: '#dcfce7', color: '#16a34a', mx: 'auto', mb: 2 }}>
                    <CheckCircleOutlinedIcon sx={{ fontSize: 36 }} />
                  </Avatar>
                  <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', fontFamily: 'Kanit, sans-serif' }}>
                    {queryDiff ? 'ชำระส่วนต่างค่ามัดจำเรียบร้อยแล้ว' : 'ชำระเงินมัดจำเรียบร้อยแล้ว'}
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#64748b', fontFamily: 'Kanit, sans-serif', mb: 2.5 }}>
                    ทำรายการสำเร็จในขั้นตอนการชำระเงินออนไลน์
                  </Typography>

                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<PrintIcon />}
                    onClick={() => handleOpenInvoice('deposit')}
                    sx={{ mb: 2, py: 1.2, fontWeight: 700, borderRadius: 2.5, textTransform: 'none', borderColor: '#e11d48', color: '#e11d48', fontFamily: 'Kanit, sans-serif', '&:hover': { bgcolor: '#fff1f2', borderColor: '#be123c' } }}
                  >
                    พิมพ์ใบเสร็จรับเงินมัดจำ
                  </Button>
                </Box>

                <Button
                  fullWidth
                  variant="contained"
                  onClick={() => setPaymentPhase(1)}
                  sx={{ py: 1.4, fontWeight: 700, borderRadius: 2.5, textTransform: 'none', bgcolor: '#0f172a', fontFamily: 'Kanit, sans-serif', fontSize: '15px', '&:hover': { bgcolor: '#1e293b' } }}
                >
                  ไปที่หน้าชำระค่าเช่า (รับรถ) →
                </Button>
              </Paper>
            ) : paymentPhase === 1 && isFullPaid ? (
              <Paper elevation={0} sx={{ p: 4, borderRadius: 4, mb: 3.5, border: '1px solid #e2e8f0', bgcolor: '#ffffff' }}>
                <Box sx={{ textAlign: 'center', mb: 3 }}>
                  <Avatar sx={{ width: 60, height: 60, bgcolor: '#dcfce7', color: '#16a34a', mx: 'auto', mb: 2 }}>
                    <CheckCircleOutlinedIcon sx={{ fontSize: 36 }} />
                  </Avatar>
                  <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', fontFamily: 'Kanit, sans-serif' }}>
                    {pendingChangeReq ? 'ชำระเงินค่าเช่าส่วนต่างเรียบร้อยแล้ว' : 'ชำระเงินค่าเช่าเรียบร้อยแล้ว'}
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#64748b', fontFamily: 'Kanit, sans-serif', mb: 2.5 }}>
                    พร้อมสำหรับการส่งมอบรถและบันทึกสัญญาเช่า
                  </Typography>

                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<PrintIcon />}
                    onClick={() => handleOpenInvoice('rental')}
                    sx={{ mb: 2, py: 1.2, fontWeight: 700, borderRadius: 2.5, textTransform: 'none', borderColor: '#16a34a', color: '#16a34a', fontFamily: 'Kanit, sans-serif', '&:hover': { bgcolor: '#f0fdf4', borderColor: '#15803d' } }}
                  >
                    พิมพ์ใบเสร็จรับเงินค่าเช่า
                  </Button>
                </Box>

                {!isCustomer && (
                  <Button
                    fullWidth
                    variant="contained"
                    startIcon={<AssignmentTurnedInOutlinedIcon />}
                    onClick={() => navigate(`/create-contract?id=${activeBookingId}`)}
                    sx={{ py: 1.4, fontWeight: 700, borderRadius: 2.5, textTransform: 'none', bgcolor: '#16a34a', fontFamily: 'Kanit, sans-serif', fontSize: '15px', boxShadow: 'none', '&:hover': { bgcolor: '#15803d', boxShadow: 'none' } }}
                  >
                    กลับไปหน้าร่างสัญญา เพื่อบันทึกสัญญา →
                  </Button>
                )}
              </Paper>
            ) : (paymentPhase === 1 && isCustomer) ? (
              <Paper elevation={0} sx={{ p: 4, borderRadius: 4, mb: 3.5, border: '1px solid #e2e8f0', bgcolor: '#ffffff', boxShadow: '0 4px 20px rgba(0,0,0,0.02)' }}>
                <Box sx={{ textAlign: 'center', mb: 2 }}>
                  <Avatar sx={{ width: 56, height: 56, bgcolor: '#f1f5f9', color: '#64748b', mx: 'auto', mb: 2 }}>
                    <LockOutlinedIcon sx={{ fontSize: 30 }} />
                  </Avatar>
                  <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', fontFamily: 'Kanit, sans-serif' }}>
                    ชำระค่าเช่า ณ วันรับรถ
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#64748b', fontFamily: 'Kanit, sans-serif', mt: 0.5 }}>
                    ขั้นตอนนี้สำหรับเจ้าหน้าที่ดำเนินการ
                  </Typography>
                </Box>

                <Alert severity="info" icon={<InfoOutlinedIcon fontSize="inherit" />} sx={{ borderRadius: 3, mb: 3, fontFamily: 'Kanit, sans-serif', bgcolor: '#eff6ff', color: '#1e40af', border: '1px solid #dbeafe' }}>
                  ท่านสามารถชำระค่าเช่าส่วนที่เหลือ <strong>฿ {checkInDue.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong> ได้ที่เคาน์เตอร์บริการในวันที่เดินทางมารับรถยนต์
                </Alert>

                <Button
                  fullWidth
                  variant="outlined"
                  onClick={() => setPaymentPhase(0)}
                  sx={{ py: 1.2, fontWeight: 700, borderRadius: 2.5, textTransform: 'none', borderColor: '#cbd5e1', color: '#334155', fontFamily: 'Kanit, sans-serif', '&:hover': { bgcolor: '#f8fafc' } }}
                >
                  ← กลับไปดูสถานะเงินมัดจำ
                </Button>
              </Paper>
            ) : (paymentPhase === 2 && isCustomer) ? (
              <Paper elevation={0} sx={{ p: 4, borderRadius: 4, mb: 3.5, border: '1px solid #e2e8f0', bgcolor: '#ffffff', boxShadow: '0 4px 20px rgba(0,0,0,0.02)' }}>
                <Box sx={{ textAlign: 'center', mb: 2 }}>
                  <Avatar sx={{ width: 56, height: 56, bgcolor: '#f1f5f9', color: '#64748b', mx: 'auto', mb: 2 }}>
                    <LockOutlinedIcon sx={{ fontSize: 30 }} />
                  </Avatar>
                  <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', fontFamily: 'Kanit, sans-serif' }}>
                    การคืนรถและเงินมัดจำ
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#64748b', fontFamily: 'Kanit, sans-serif', mt: 0.5 }}>
                    ขั้นตอนนี้สำหรับเจ้าหน้าที่ดำเนินการ
                  </Typography>
                </Box>

                <Alert severity="info" icon={<InfoOutlinedIcon fontSize="inherit" />} sx={{ borderRadius: 3, mb: 3, fontFamily: 'Kanit, sans-serif', bgcolor: '#eff6ff', color: '#1e40af', border: '1px solid #dbeafe' }}>
                  เจ้าหน้าที่จะทำการตรวจสภาพรถยนต์และทำรายการคืนเงินมัดจำสุทธิหลังจากเสร็จสิ้นสัญญาเช่า
                </Alert>

                <Button
                  fullWidth
                  variant="outlined"
                  onClick={() => setPaymentPhase(0)}
                  sx={{ py: 1.2, fontWeight: 700, borderRadius: 2.5, textTransform: 'none', borderColor: '#cbd5e1', color: '#334155', fontFamily: 'Kanit, sans-serif', '&:hover': { bgcolor: '#f8fafc' } }}
                >
                  ← กลับไปดูสถานะเงินมัดจำ
                </Button>
              </Paper>
            ) : (
              <Paper elevation={0} sx={{ p: 3.5, borderRadius: 4, mb: 3.5, border: '1px solid #e2e8f0', bgcolor: '#ffffff', boxShadow: '0 4px 20px rgba(0,0,0,0.02)' }}>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', mb: 2.5, fontSize: '18px', fontFamily: 'Kanit, sans-serif' }}>
                  {paymentPhase === 0 ? (queryDiff ? 'เลือกช่องทางชำระเงินส่วนต่างมัดจำ' : 'เลือกช่องทางชำระเงินออนไลน์') : (pendingChangeReq ? 'เลือกช่องทางชำระเงินส่วนต่าง' : 'เลือกช่องทางชำระเงิน')}
                </Typography>

                <Tabs
                  value={paymentMethod}
                  onChange={(_, val) => setPaymentMethod(val)}
                  variant="fullWidth"
                  sx={{
                    mb: 3, bgcolor: '#f1f5f9', p: 0.6, borderRadius: 3, minHeight: 'unset',
                    '& .MuiTab-root': { fontWeight: 700, fontSize: '14px', textTransform: 'none', borderRadius: 2.5, minHeight: 40, color: '#64748b', fontFamily: 'Kanit, sans-serif' },
                    '& .Mui-selected': { color: '#ffffff !important', bgcolor: '#e11d48 !important', boxShadow: '0 2px 8px rgba(225, 29, 72, 0.25)' },
                    '& .MuiTabs-indicator': { display: 'none' },
                  }}
                >
                  {paymentPhase !== 0 && <Tab icon={<CashIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="เงินสด" />}
                  <Tab icon={<QrIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="โอนเงิน/QR" />
                  <Tab icon={<CreditCardIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="บัตรเครดิต" />
                </Tabs>

                {paymentPhase !== 0 && paymentMethod === 0 && (
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="body2" sx={{ color: '#475569', fontWeight: 600, mb: 0.8, fontSize: '14px', fontFamily: 'Kanit, sans-serif' }}>จำนวนเงินสดที่รับมา</Typography>
                    <TextField
                      fullWidth
                      size="small"
                      type="number"
                      value={receivedAmount}
                      onChange={(e) => setReceivedAmount(e.target.value)}
                      error={isInsufficientCash}
                      helperText={isInsufficientCash ? 'ยอดเงินสดที่รับมาต้องไม่น้อยกว่ายอดชำระ' : ''}
                      slotProps={{ input: { startAdornment: <InputAdornment position="start">฿</InputAdornment> } }}
                      sx={{ mb: 2, bgcolor: '#f8fafc', '& .MuiOutlinedInput-root': { borderRadius: 2.5, fontFamily: 'Inter, sans-serif' } }}
                    />
                    <Box sx={{ bgcolor: '#f8fafc', p: 2.5, borderRadius: 3, border: '1px solid #e2e8f0' }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2" sx={{ color: '#64748b', fontSize: '14px', fontFamily: 'Kanit, sans-serif' }}>ยอดชำระสุทธิ:</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '15px', fontFamily: 'Inter, sans-serif' }}>฿ {totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="body2" sx={{ color: '#64748b', fontSize: '14px', fontFamily: 'Kanit, sans-serif' }}>เงินทอนสุทธิ:</Typography>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: '#16a34a', fontSize: '18px', fontFamily: 'Inter, sans-serif' }}>
                          ฿ {changeAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                )}

                {((paymentPhase === 0 && paymentMethod === 0) || (paymentPhase !== 0 && paymentMethod === 1)) && (
                  <Box sx={{ mb: 3 }}>
                    <Paper
                      elevation={0}
                      sx={{
                        p: 2.5,
                        mb: 2,
                        borderRadius: 3.5,
                        border: '2px solid #e11d48',
                        bgcolor: '#fff1f2',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        boxShadow: '0 4px 12px rgba(225, 29, 72, 0.08)',
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Box 
                          component="img" 
                          src={promptpayLogo} 
                          alt="PromptPay" 
                          sx={{ width: 44, height: 44, objectFit: 'contain', bgcolor: '#ffffff', p: 0.5, borderRadius: 2, border: '1px solid #e2e8f0' }} 
                        />
                        <Box>
                          <Typography variant="body1" sx={{ fontWeight: 800, fontSize: '15px', fontFamily: 'Kanit, sans-serif', color: '#0f172a' }}>
                            Thai QR PromptPay
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#64748b', fontSize: '12px', fontFamily: 'Kanit, sans-serif', display: 'block' }}>
                            สแกนจ่ายได้ทุกธนาคาร / ฟรีค่าธรรมเนียม
                          </Typography>
                        </Box>
                      </Box>
                    </Paper>

                    <Button
                      fullWidth
                      variant="outlined"
                      onClick={() => setOpenQrModal(true)}
                      startIcon={<QrIcon />}
                      sx={{
                        py: 1.6,
                        borderRadius: 3,
                        borderColor: isChangeFeePaid ? '#16a34a' : '#e11d48',
                        color: isChangeFeePaid ? '#16a34a' : '#e11d48',
                        fontWeight: 700,
                        textTransform: 'none',
                        fontFamily: 'Kanit, sans-serif',
                        fontSize: '15px',
                        bgcolor: isChangeFeePaid ? '#f0fdf4' : '#fff1f2',
                        '&:hover': { bgcolor: isChangeFeePaid ? '#dcfce7' : '#ffe4e6', borderColor: isChangeFeePaid ? '#15803d' : '#be123c' },
                      }}
                    >
                      {isChangeFeePaid ? '✅ ตรวจสอบยอดเงินสำเร็จ (Paid)' : 'แสดง QR Code สำหรับชำระเงิน'}
                    </Button>
                  </Box>
                )}

                {((paymentPhase === 0 && paymentMethod === 1) || (paymentPhase !== 0 && paymentMethod === 2)) && (
                  <Box sx={{ mb: 3 }}>
                    <Paper elevation={0} sx={{ p: 2.5, mb: 2.5, borderRadius: 3, bgcolor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, color: '#334155' }}>
                        <LockOutlinedIcon sx={{ fontSize: 18, color: '#16a34a' }} />
                        <Typography variant="caption" sx={{ fontWeight: 700, fontFamily: 'Kanit, sans-serif' }}>ระบบชำระเงินผ่านบัตรเครดิตเข้ารหัสปลอดภัย SSL</Typography>
                      </Box>

                      <Stack spacing={2}>
                        <Box>
                          <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569', display: 'block', mb: 0.5, fontFamily: 'Kanit, sans-serif' }}>หมายเลขบัตรเครดิต</Typography>
                          <TextField
                            fullWidth
                            size="small"
                            placeholder="4000 1234 5678 9010"
                            value={cardDetails.cardNumber}
                            onChange={(e) => setCardDetails({ ...cardDetails, cardNumber: e.target.value })}
                            slotProps={{ 
                              input: { startAdornment: <InputAdornment position="start"><CreditCardIcon sx={{ color: '#94a3b8' }} /></InputAdornment> },
                              htmlInput: { maxLength: 19 } 
                            }}
                            sx={{ bgcolor: '#ffffff', '& .MuiOutlinedInput-root': { borderRadius: 2.5, fontFamily: 'Inter, sans-serif' } }}
                          />
                        </Box>

                        <Box>
                          <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569', display: 'block', mb: 0.5, fontFamily: 'Kanit, sans-serif' }}>ชื่อผู้ถือบัตร</Typography>
                          <TextField
                            fullWidth
                            size="small"
                            placeholder="SAICHON KHAMPHENG"
                            value={cardDetails.cardHolder}
                            onChange={(e) => setCardDetails({ ...cardDetails, cardHolder: e.target.value })}
                            sx={{ bgcolor: '#ffffff', '& .MuiOutlinedInput-root': { borderRadius: 2.5, fontFamily: 'Kanit, sans-serif' } }}
                          />
                        </Box>

                        <Grid container spacing={1.5}>
                          <Grid size={{ xs: 6 }}>
                            <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569', display: 'block', mb: 0.5, fontFamily: 'Kanit, sans-serif' }}>วันหมดอายุ (MM/YY)</Typography>
                            <TextField
                              fullWidth
                              size="small"
                              placeholder="12/28"
                              value={cardDetails.expiryDate}
                              onChange={(e) => setCardDetails({ ...cardDetails, expiryDate: e.target.value })}
                              slotProps={{ htmlInput: { maxLength: 5 } }}
                              sx={{ bgcolor: '#ffffff', '& .MuiOutlinedInput-root': { borderRadius: 2.5, fontFamily: 'Inter, sans-serif' } }}
                            />
                          </Grid>
                          <Grid size={{ xs: 6 }}>
                            <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569', display: 'block', mb: 0.5, fontFamily: 'Kanit, sans-serif' }}>รหัส CVC / CVV</Typography>
                            <TextField
                              fullWidth
                              size="small"
                              type="password"
                              placeholder="123"
                              value={cardDetails.cvv}
                              onChange={(e) => setCardDetails({ ...cardDetails, cvv: e.target.value })}
                              slotProps={{ htmlInput: { maxLength: 4 } }}
                              sx={{ bgcolor: '#ffffff', '& .MuiOutlinedInput-root': { borderRadius: 2.5, fontFamily: 'Inter, sans-serif' } }}
                            />
                          </Grid>
                        </Grid>
                      </Stack>
                    </Paper>
                  </Box>
                )}

                <Button
                  fullWidth
                  variant="contained"
                  disabled={isProcessing || isInsufficientCash || isQrPaymentSelected}
                  onClick={handleConfirmPayment}
                  sx={{
                    bgcolor: '#e11d48',
                    py: 1.5,
                    fontWeight: 700,
                    borderRadius: 3,
                    textTransform: 'none',
                    fontFamily: 'Kanit, sans-serif',
                    fontSize: '16px',
                    boxShadow: '0 4px 16px rgba(225, 29, 72, 0.35)',
                    '&:hover': { bgcolor: '#be123c' },
                  }}
                >
                  {isProcessing ? <CircularProgress size={22} color="inherit" /> : 'ยืนยันการชำระเงิน'}
                </Button>
              </Paper>
            )}
          </Grid>
        </Grid>
      </Box>

      {/* QR Code Modal */}
      <Dialog open={openQrModal} onClose={() => setOpenQrModal(false)} maxWidth="xs" fullWidth sx={{ '& .MuiPaper-root': { borderRadius: '28px', p: 1 } }}>
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', p: 1, pb: 0 }}>
          <IconButton onClick={() => setOpenQrModal(false)}><CloseIcon /></IconButton>
        </Box>
        <DialogContent sx={{ textAlign: 'center', pt: 0, pb: 3.5 }}>
          <Typography variant="h5" sx={{ fontWeight: 900, color: '#0f172a', fontFamily: 'Inter, sans-serif', mb: 0.5 }}>
            ฿ {totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </Typography>
          <Typography variant="caption" sx={{ color: '#e11d48', fontWeight: 600, fontFamily: 'Kanit, sans-serif', display: 'block', mb: 2.5 }}>
            โปรดโอนเงินให้เสร็จสิ้นภายใน {formatTime(modalTimer)} น.
          </Typography>

          <Box
            component="img"
            src={`https://promptpay.io/${PROMPTPAY_NUMBER}/${totalAmount}.png`}
            alt="PromptPay QR Real"
            sx={{ width: 200, height: 200, border: '1px solid #cbd5e1', p: 1.5, borderRadius: 3, bgcolor: '#ffffff', mb: 2.5, mx: 'auto', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
          />

          <Button
            fullWidth
            variant="contained"
            disabled={isVerifying}
            onClick={handleVerifyBankPayment}
            sx={{
              borderRadius: 3,
              fontWeight: 700,
              fontFamily: 'Kanit, sans-serif',
              textTransform: 'none',
              bgcolor: '#e11d48',
              py: 1.4,
              boxShadow: '0 4px 14px rgba(225, 29, 72, 0.3)',
              '&:hover': { bgcolor: '#be123c' },
            }}
          >
            {isVerifying ? <CircularProgress size={20} color="inherit" /> : 'ตรวจสอบสถานะการชำระเงิน (Verify)'}
          </Button>
        </DialogContent>
      </Dialog>

      {/* Refund Modal */}
      <Dialog open={openRefundModal} onClose={() => setOpenRefundModal(false)} maxWidth="sm" fullWidth>
        <DialogContent sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>รายการคืนเงินมัดจำ</Typography>
            <IconButton onClick={() => setOpenRefundModal(false)}><CloseIcon /></IconButton>
          </Box>

          {refundPayments.length === 0 ? (
            <Typography sx={{ textAlign: 'center', py: 4, color: '#64748b' }}>ไม่มีรายการคืนเงินที่รอดำเนินการ</Typography>
          ) : (
            <Stack spacing={2}>
              {refundPayments.map((r: any) => (
                <Button
                  key={r.payment_id}
                  variant={selectedRefund?.payment_id === r.payment_id ? 'contained' : 'outlined'}
                  onClick={() => handleSelectRefund(r)}
                  sx={{ justifyContent: 'space-between', textTransform: 'none' }}
                >
                  <span>{r.booking_id}</span>
                  <span>฿{Number(r.total_amount || 0).toLocaleString()}</span>
                </Button>
              ))}

              {selectedRefund && (
                <Paper
                  variant="outlined"
                  sx={{
                    p: 2,
                    borderRadius: 2.5,
                    bgcolor: '#f8fafc',
                  }}
                >
                  <Typography sx={{ fontWeight: 800 }}>
                    {selectedRefund.booking_id} — ฿
                    {Number(selectedRefund.total_amount || 0).toLocaleString()}
                  </Typography>

                  <Typography
                    variant="body2"
                    sx={{ color: 'text.secondary' }}
                  >
                    {selectedRefund.booking?.customer?.user?.first_name || ''}{' '}
                    {selectedRefund.booking?.customer?.user?.last_name || ''}
                  </Typography>
                </Paper>
              )}

              <Tabs
                value={refundMethod}
                onChange={(_, v) => {
                  setRefundMethod(v);
                  const user = selectedRefund?.booking?.customer?.user;
                  setRefundDestination(v === 'PromptPay' ? (user?.phone_number || '') : '');
                  setRefundBankName('');
                }}
                variant="fullWidth"
              >
                <Tab value="PromptPay" label="พร้อมเพย์" />
                <Tab value="BankTransfer" label="บัญชีธนาคาร" />
              </Tabs>

              <TextField label="ชื่อเจ้าของบัญชี" value={refundAccountName} onChange={(e) => setRefundAccountName(e.target.value)} fullWidth />
              <TextField
                label={refundMethod === 'PromptPay' ? 'เบอร์พร้อมเพย์' : 'เลขบัญชีธนาคาร'}
                value={refundDestination}
                onChange={(e) => {
                  const value =
                    refundMethod === 'BankTransfer'
                      ? e.target.value.replace(/\D/g, '').slice(0, 10)
                      : e.target.value;

                  setRefundDestination(value);
                }}
                slotProps={{
                  htmlInput: refundMethod === 'BankTransfer'
                    ? {
                      maxLength: 10,
                      inputMode: 'numeric',
                    }
                    : {},
                }}
                error={
                  refundMethod === 'BankTransfer' &&
                  refundDestination.length > 0 &&
                  refundDestination.length !== 10
                }
                helperText={
                  refundMethod === 'BankTransfer' &&
                    refundDestination.length > 0 &&
                    refundDestination.length !== 10
                    ? 'กรุณากรอกเลขบัญชีธนาคารให้ครบ 10 หลัก'
                    : ''
                }
                fullWidth
              />
              {refundMethod === 'BankTransfer' && (
                <TextField
                  select
                  value={refundBankName}
                  onChange={(e) => setRefundBankName(e.target.value)}
                  fullWidth
                  slotProps={{
                    select: {
                      native: true,
                    },
                  }}
                >
                  <option value="">-- เลือกธนาคาร --</option>
                  <option value="KBank">กสิกรไทย (KBank)</option>
                  <option value="SCB">ไทยพาณิชย์ (SCB)</option>
                  <option value="KTB">กรุงไทย (KTB)</option>
                  <option value="BBL">กรุงเทพ (BBL)</option>
                  <option value="BAY">กรุงศรีอยุธยา (Krungsri)</option>
                  <option value="TTB">ทีเอ็มบีธนชาต (ttb)</option>
                  <option value="GSB">ออมสิน (GSB)</option>
                  <option value="BAAC">ธ.ก.ส. (BAAC)</option>
                </TextField>
              )}
              <TextField label="เลขอ้างอิงการคืนเงิน" value={refundTransactionRef} onChange={(e) => setRefundTransactionRef(e.target.value)} fullWidth />

              <Button fullWidth variant="contained" onClick={handleConfirmRefund} disabled={isRefundProcessing || !selectedRefund} sx={{ py: 1.3, bgcolor: '#e11d48' }}>
                {isRefundProcessing ? <CircularProgress size={20} color="inherit" /> : 'ยืนยันการคืนเงิน'}
              </Button>
            </Stack>
          )}
        </DialogContent>
      </Dialog>

      {/* Snackbar Notification */}
      <Snackbar open={openSnackbar} autoHideDuration={3000} onClose={() => setOpenSnackbar(false)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity="success" variant="filled" onClose={() => setOpenSnackbar(false)} sx={{ borderRadius: '12px', fontFamily: 'Kanit, sans-serif' }}>
          {snackbarMsg}
        </Alert>
      </Snackbar>
    </Box>
  );
}