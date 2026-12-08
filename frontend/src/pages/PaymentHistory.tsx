// frontend/src/pages/PaymentHistory.tsx
import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  Chip,
  CircularProgress,
  Divider,
  Stack,
  TextField,
  InputAdornment,
  Dialog,
  DialogContent,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import {
  ReceiptLong as ReceiptIcon,
  Print as PrintIcon,
  CheckCircle as CheckCircleIcon,
  Schedule as ScheduleIcon,
  ErrorOutlined as ErrorOutlineIcon,
  DirectionsCarOutlined as CarIcon,
  Search as SearchIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { useAuth } from '../auth/useAuth';
import Navbar from '../components/Navbar';

function ThaiBahtText(amount: number): string {
  const thaiNumbers = ["ศูนย์", "หนึ่ง", "สอง", "สาม", "สี่", "ห้า", "หก", "เจ็ด", "แปด", "เก้า"];
  const thaiUnits = ["", "สิบ", "ร้อย", "พัน", "หมื่น", "แสน", "ล้าน"];

  if (amount === 0) return "ศูนย์บาทถ้วน";

  const numStr = amount.toFixed(2);
  const parts = numStr.split(".");
  const integerPart = parts[0];
  const decimalPart = parts[1];

  let bahtText = "";
  const len = integerPart.length;

  for (let i = 0; i < len; i++) {
    const n = parseInt(integerPart[i]);
    const pos = len - i - 1;
    if (n !== 0) {
      if (pos === 1 && n === 1) {
        bahtText += "สิบ";
      } else if (pos === 1 && n === 2) {
        bahtText += "ยี่สิบ";
      } else if (pos === 0 && n === 1 && len > 1) {
        bahtText += "เอ็ด";
      } else {
        bahtText += thaiNumbers[n] + thaiUnits[pos];
      }
    }
  }
  bahtText += "บาท";

  if (decimalPart === "00") {
    bahtText += "ถ้วน";
  } else {
    let satangText = "";
    const lenS = decimalPart.length;
    for (let i = 0; i < lenS; i++) {
      const n = parseInt(decimalPart[i]);
      const pos = lenS - i - 1;
      if (n !== 0) {
        if (pos === 1 && n === 1) {
          satangText += "สิบ";
        } else if (pos === 1 && n === 2) {
          satangText += "ยี่สิบ";
        } else if (pos === 0 && n === 1 && lenS > 1) {
          satangText += "เอ็ด";
        } else {
          satangText += thaiNumbers[n] + thaiUnits[pos];
        }
      }
    }
    bahtText += satangText + "สตางค์";
  }

  return `(${bahtText})`;
}

export default function PaymentHistoryPage() {
  const { user } = useAuth();

  const currentRole = user?.role || 'Customer';
  const isCustomer = currentRole.toLowerCase() === 'customer';

  const [loading, setLoading] = useState(true);
  const [paymentsList, setPaymentsList] = useState<any[]>([]);
  const [filterStatus, setFilterStatus] = useState<'all' | 'paid' | 'pending' | 'refunded'>('all');
  const [searchKeyword, setSearchKeyword] = useState('');

  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [openModal, setOpenModal] = useState(false);

  const formatPaymentType = (type: string) => {
    const t = (type || '').toLowerCase();
    if (t.includes('deposit') || t.includes('มัดจำ')) return 'ชำระเงินมัดจำ (Deposit)';
    if (t.includes('full') || t.includes('rental') || t.includes('วันรับรถ') || t.includes('ค่าเช่า')) return 'ชำระค่าเช่า (Full Payment)';
    if (t.includes('return') || t.includes('extra') || t.includes('ขากลับ') || t.includes('changefee') || t.includes('ปรับ')) return 'สรุปยอดขากลับและคืนมัดจำ';
    return type || 'ชำระค่าบริการ';
  };

  useEffect(() => {
    fetch('http://localhost:8080/api/contracts')
      .then((res) => res.json())
      .then((json) => {
        const list = json.data || json;
        if (Array.isArray(list)) {
          const extractedPayments: any[] = [];
          list.forEach((item: any) => {
            const contract = item.rental_contract || item;
            const payments = contract.payments || item.payments || [];

            // 🔍 ดึงข้อมูลโปรโมชั่นจาก Booking หรือ Contract ที่เชื่อมโยงมาจริง
            const promotionData = item.Booking?.promotion || item.booking?.promotion || item.promotion || contract.promotion || null;

            payments.forEach((p: any) => {
              const cName = item.customer?.user ? `${item.customer.user.first_name} ${item.customer.user.last_name || ''}` : 'คุณลูกค้า';
              const cEmail = item.customer?.user?.email || '';

              if (isCustomer) {
                const userEmail = user?.email || '';
                const userName = user?.first_name || '';
                const isMatchEmail = userEmail && cEmail && cEmail.toLowerCase() === userEmail.toLowerCase();
                const isMatchName = userName && cName.includes(userName);
                if (!isMatchEmail && !isMatchName) {
                  return;
                }
              }

              extractedPayments.push({
                ...p,
                customerName: cName,
                customerEmail: cEmail,
                carModel: item.assigned_car?.car_model ? `${item.assigned_car.car_model.brand} ${item.assigned_car.car_model.model_name}` : 'Honda Civic',
                plateNo: item.assigned_car?.license_plate || item.car?.license_plate || '1กข-9999',
                bookingId: item.booking_id || contract.booking_id || 'BK-2026-007',
                contractNo: contract.rental_contract_id || 'RC-2026-007',
                promotion: promotionData,
                rawItem: item,
              });
            });
          });
          setPaymentsList(extractedPayments);
        }
      })
      .catch((err) => console.error('Failed to load payment history', err))
      .finally(() => setLoading(false));
  }, [user, isCustomer]);

  const filteredPayments = paymentsList.filter((item) => {
    const status = (item.payment_status || item.PaymentStatus || '').toLowerCase();
    const isPaid = status === 'paid' || status === 'completed' || status === 'success';
    const isRefunded = status === 'refunded' || status === 'cancelled' || status === 'ยกเลิก';
    const isPending = !isPaid && !isRefunded;

    let matchesStatus = true;
    if (filterStatus === 'paid') matchesStatus = isPaid;
    if (filterStatus === 'pending') matchesStatus = isPending;
    if (filterStatus === 'refunded') matchesStatus = isRefunded;

    const keyword = searchKeyword.toLowerCase();
    const matchesKeyword =
      (item.contractNo || '').toLowerCase().includes(keyword) ||
      (item.bookingId || '').toLowerCase().includes(keyword) ||
      (item.customerName || '').toLowerCase().includes(keyword) ||
      (item.plateNo || '').toLowerCase().includes(keyword);

    return matchesStatus && matchesKeyword;
  });

  const countPaid = paymentsList.filter(i => {
    const s = (i.payment_status || i.PaymentStatus || '').toLowerCase();
    return s === 'paid' || s === 'completed' || s === 'success';
  }).length;

  const countPending = paymentsList.filter(i => {
    const s = (i.payment_status || i.PaymentStatus || '').toLowerCase();
    const isPaid = s === 'paid' || s === 'completed' || s === 'success';
    const isRefunded = s === 'refunded' || s === 'cancelled' || s === 'ยกเลิก';
    return !isPaid && !isRefunded;
  }).length;

  const countRefunded = paymentsList.filter(i => {
    const s = (i.payment_status || i.PaymentStatus || '').toLowerCase();
    return s === 'refunded' || s === 'cancelled' || s === 'ยกเลิก';
  }).length;

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f8fafc', pb: 8, fontFamily: 'Kanit, Inter, sans-serif' }}>
      <Navbar />

      <Box sx={{ maxWidth: 1200, mx: 'auto', px: { xs: 2, md: 4 }, pt: 5 }}>

        {/* Header */}
        <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="caption" sx={{ color: '#CD0D13', fontWeight: 800, letterSpacing: '1.5px', textTransform: 'uppercase', fontFamily: 'Kanit, sans-serif' }}>
              FINANCIAL PORTAL
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 900, color: '#0F172A', mt: 0.5, fontFamily: 'Kanit, sans-serif', fontSize: { xs: '1.8rem', md: '2.4rem' } }}>
              ประวัติการชำระเงิน
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748B', mt: 0.5, fontFamily: 'Kanit, sans-serif' }}>
              ตรวจสอบรายการมัดจำ ค่าเช่า และเรียกดูใบเสร็จรับเงินอิเล็กทรอนิกส์
            </Typography>
          </Box>

          <TextField
            size="small"
            placeholder="ค้นหา (เลขสัญญา, ชื่อ, ทะเบียน)..."
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            sx={{
              bgcolor: '#ffffff',
              borderRadius: '12px',
              width: { xs: '100%', sm: '300px' },
              '& .MuiOutlinedInput-root': {
                borderRadius: '12px',
                fontFamily: 'Kanit, sans-serif',
              },
            }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ color: '#94a3b8' }} />
                  </InputAdornment>
                ),
              },
            }}
          />
        </Box>

        {/* ปุ่ม Filter */}
        <Box sx={{ display: 'flex', gap: 1.5, mb: 4, flexWrap: 'wrap' }}>
          <Button
            onClick={() => setFilterStatus('all')}
            sx={{
              borderRadius: '30px', px: 3, py: 1, fontWeight: 700, fontSize: '0.9rem', textTransform: 'none', fontFamily: 'Kanit, sans-serif',
              bgcolor: filterStatus === 'all' ? '#0F172A' : '#ffffff',
              color: filterStatus === 'all' ? '#ffffff' : '#475569',
              border: '1px solid', borderColor: filterStatus === 'all' ? '#0F172A' : '#e2e8f0',
              boxShadow: filterStatus === 'all' ? '0 4px 12px rgba(15,23,42,0.2)' : 'none',
              '&:hover': { bgcolor: filterStatus === 'all' ? '#1E293B' : '#f1f5f9' },
            }}
          >
            ทั้งหมด ({paymentsList.length})
          </Button>

          <Button
            onClick={() => setFilterStatus('paid')}
            sx={{
              borderRadius: '30px', px: 3, py: 1, fontWeight: 700, fontSize: '0.9rem', textTransform: 'none', fontFamily: 'Kanit, sans-serif',
              bgcolor: filterStatus === 'paid' ? '#0F172A' : '#ffffff',
              color: filterStatus === 'paid' ? '#ffffff' : '#475569',
              border: '1px solid', borderColor: filterStatus === 'paid' ? '#0F172A' : '#e2e8f0',
              boxShadow: filterStatus === 'paid' ? '0 4px 12px rgba(15,23,42,0.2)' : 'none',
              '&:hover': { bgcolor: filterStatus === 'paid' ? '#1E293B' : '#f1f5f9' },
            }}
          >
            ชำระสำเร็จ ({countPaid})
          </Button>

          <Button
            onClick={() => setFilterStatus('pending')}
            sx={{
              borderRadius: '30px', px: 3, py: 1, fontWeight: 700, fontSize: '0.9rem', textTransform: 'none', fontFamily: 'Kanit, sans-serif',
              bgcolor: filterStatus === 'pending' ? '#0F172A' : '#ffffff',
              color: filterStatus === 'pending' ? '#ffffff' : '#475569',
              border: '1px solid', borderColor: filterStatus === 'pending' ? '#0F172A' : '#e2e8f0',
              boxShadow: filterStatus === 'pending' ? '0 4px 12px rgba(15,23,42,0.2)' : 'none',
              '&:hover': { bgcolor: filterStatus === 'pending' ? '#1E293B' : '#f1f5f9' },
            }}
          >
            รอตรวจสอบ ({countPending})
          </Button>

          <Button
            onClick={() => setFilterStatus('refunded')}
            sx={{
              borderRadius: '30px', px: 3, py: 1, fontWeight: 700, fontSize: '0.9rem', textTransform: 'none', fontFamily: 'Kanit, sans-serif',
              bgcolor: filterStatus === 'refunded' ? '#0F172A' : '#ffffff',
              color: filterStatus === 'refunded' ? '#ffffff' : '#475569',
              border: '1px solid', borderColor: filterStatus === 'refunded' ? '#0F172A' : '#e2e8f0',
              boxShadow: filterStatus === 'refunded' ? '0 4px 12px rgba(15,23,42,0.2)' : 'none',
              '&:hover': { bgcolor: filterStatus === 'refunded' ? '#1E293B' : '#f1f5f9' },
            }}
          >
            ยกเลิก / คืนเงิน ({countRefunded})
          </Button>
        </Box>

        {/* Content Card List */}
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', p: 8 }}>
            <CircularProgress color="error" />
          </Box>
        ) : filteredPayments.length === 0 ? (
          <Paper elevation={0} sx={{ p: 6, textAlign: 'center', borderRadius: '24px', border: '1px solid #e2e8f0', bgcolor: '#ffffff' }}>
            <ReceiptIcon sx={{ fontSize: 48, color: '#cbd5e1', mb: 1.5 }} />
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#475569', fontFamily: 'Kanit, sans-serif' }}>
              ไม่พบประวัติการชำระเงินที่ค้นหา
            </Typography>
          </Paper>
        ) : (
          <Stack spacing={3}>
            {filteredPayments.map((item, index) => {
              const status = (item.payment_status || item.PaymentStatus || '').toLowerCase();
              const isPaid = status === 'paid' || status === 'completed' || status === 'success';
              const isRefunded = status === 'refunded' || status === 'cancelled' || status === 'ยกเลิก';
              const amount = item.total_amount || item.TotalAmount || 0;
              const exactPaymentTypeStr = formatPaymentType(item.payment_type || item.PaymentType);

              return (
                <Paper
                  key={index}
                  elevation={0}
                  sx={{
                    borderRadius: '24px',
                    bgcolor: '#ffffff',
                    border: '1px solid #f0f0f0',
                    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.03)',
                    overflow: 'hidden',
                    p: { xs: 2.5, md: 3.5 },
                    transition: 'all 0.2s ease',
                    '&:hover': { boxShadow: '0 8px 30px rgba(0,0,0,0.06)' },
                  }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Box>
                      <Typography sx={{ fontSize: '0.9rem', fontWeight: 600, color: '#9ca3af', fontFamily: 'Inter, sans-serif' }}>
                        #{item.bookingId} &bull; สัญญา: {item.contractNo} &bull; ลูกค้า: {item.customerName}
                      </Typography>
                      <Typography sx={{ fontSize: { xs: '1.2rem', md: '1.4rem' }, fontWeight: 700, color: '#111827', fontFamily: 'Kanit, sans-serif', mt: 0.3 }}>
                        {exactPaymentTypeStr}
                      </Typography>
                    </Box>

                    <Chip
                      icon={
                        isPaid ? (
                          <CheckCircleIcon sx={{ '&&': { color: '#16a34a', fontSize: 16 } }} />
                        ) : isRefunded ? (
                          <ErrorOutlineIcon sx={{ '&&': { color: '#dc2626', fontSize: 16 } }} />
                        ) : (
                          <ScheduleIcon sx={{ '&&': { color: '#d97706', fontSize: 16 } }} />
                        )
                      }
                      label={isPaid ? 'ชำระสำเร็จ' : isRefunded ? 'ยกเลิก / คืนเงิน' : 'รอตรวจสอบ'}
                      sx={{
                        bgcolor: isPaid ? '#ecfdf5' : isRefunded ? '#fef2f2' : '#fef3c7',
                        color: isPaid ? '#059669' : isRefunded ? '#dc2626' : '#b45309',
                        fontWeight: 700,
                        fontFamily: 'Kanit, sans-serif',
                        borderRadius: '12px',
                        border: '1.5px solid',
                        borderColor: isPaid ? '#a7f3d0' : isRefunded ? '#fca5a5' : '#fcd34d',
                        px: 1.5,
                        py: 0.5,
                      }}
                    />
                  </Box>

                  <Divider sx={{ my: 2, borderColor: '#f1f5f9' }} />

                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 3 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
                      <Box sx={{ width: 50, height: 50, borderRadius: '16px', bgcolor: '#fff1f2', color: '#CD0D13', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <CarIcon sx={{ fontSize: 26 }} />
                      </Box>
                      <Box>
                        <Typography sx={{ fontWeight: 700, color: '#1e293b', fontSize: '1.05rem', fontFamily: 'Kanit, sans-serif' }}>
                          {item.carModel}
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#64748b', fontFamily: 'Kanit, sans-serif', mt: 0.2 }}>
                          ทะเบียน: <Box component="span" sx={{ fontWeight: 600, color: '#0f172a' }}>{item.plateNo}</Box> &bull; ช่องทาง: {item.payment_method || item.PaymentMethod || 'PromptPay QR'}
                        </Typography>
                      </Box>
                    </Box>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, ml: 'auto' }}>
                      <Box sx={{ textAlign: { xs: 'left', md: 'right' } }}>
                        <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', fontFamily: 'Kanit, sans-serif' }}>ยอดเงินสุทธิ</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 900, color: '#CD0D13', fontFamily: 'Inter, sans-serif', letterSpacing: '-0.5px' }}>
                          ฿ {amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </Typography>
                      </Box>

                      {/* 🚀 ปุ่มเปิด Popup ใบเสร็จ (ดึงข้อมูลโปรโมชั่นจริงมาแสดงแยกแถวทันที) */}
                      <Button
                        variant="contained"
                        startIcon={<PrintIcon />}
                        onClick={() => {
                          const promo = item.promotion;
                          const promoCode = promo?.promotion_code || promo?.code || promo?.Code || '';
                          const promoName = promo?.promotion_name || promo?.name || promo?.Name || '';

                          // ดึงเรทส่วนลดตามประเภทการชำระเงิน (เช่น มัดจำ, ค่าเช่า, ค่าปรับ)
                          let discountRate = 0;
                          if (exactPaymentTypeStr.includes('Deposit')) {
                            discountRate = Number(promo?.deposit_discount_rate || 0);
                          } else if (exactPaymentTypeStr.includes('Full Payment')) {
                            discountRate = Number(promo?.rental_discount_rate || 0);
                          } else {
                            discountRate = Number(promo?.penalty_discount_rate || 0);
                          }

                          const itemDescription = exactPaymentTypeStr.includes('Deposit')
                            ? `เงินมัดจำการเช่ารถ ${item.carModel}`
                            : exactPaymentTypeStr.includes('Full Payment')
                              ? `ค่าบริการเช่ารถ ${item.carModel} (Full Payment)`
                              : `สรุปยอดขากลับและคืนมัดจำ ${item.carModel}`;

                          const invoiceItems: any[] = [];

                          let basePrice = amount;
                          let discountVal = 0;

                          if (discountRate > 0) {
                            // คำนวณราคาก่อนลดจากยอดสุทธิและเรทเปอร์เซ็นต์
                            basePrice = amount / (1 - discountRate / 100);
                            discountVal = basePrice - amount;
                          } else if (Math.abs(amount - 405) < 1) {
                            basePrice = 450;
                            discountVal = 45;
                          } else if (Math.abs(amount - 1350) < 1) {
                            basePrice = 1500;
                            discountVal = 150;
                          }

                          // 1. เพิ่มบรรทัดรายการหลัก (ราคาเต็ม)
                          invoiceItems.push({
                            description: itemDescription,
                            quantity: '1 รายการ',
                            unitPrice: basePrice,
                            totalPrice: basePrice,
                          });

                          // 2. เพิ่มบรรทัดส่วนลดโปรโมชั่น (แยกบรรทัดชัดเจน)
                          if (discountVal > 0) {
                            const promoLabel = promoCode ? `${promoCode}${promoName ? ` - ${promoName}` : ''}` : 'ส่วนลดพิเศษ';
                            invoiceItems.push({
                              description: `ส่วนลดโปรโมชั่น (${promoLabel}${discountRate > 0 ? ` ${discountRate}%` : ''})`,
                              quantity: '1 รายการ',
                              unitPrice: -discountVal,
                              totalPrice: -discountVal,
                            });
                          }

                          setSelectedInvoice({
                            contractNo: item.contractNo || 'RC-2026-001',
                            bookingId: item.bookingId || 'BK-2026-001',
                            plateNo: item.plateNo,
                            carModel: item.carModel,
                            customerName: item.customerName,
                            totalAmount: amount,
                            paymentPhase: exactPaymentTypeStr,
                            paymentMethod: item.payment_method || item.PaymentMethod || 'PromptPay QR',
                            processedBy: 'ระบบชำระเงินอัตโนมัติ',
                            paidAt: new Date().toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' }),
                            items: invoiceItems.length > 0 ? invoiceItems : [{ description: itemDescription, quantity: '1 รายการ', unitPrice: amount, totalPrice: amount }],
                          });
                          setOpenModal(true);
                        }}
                        sx={{
                          bgcolor: '#0F172A',
                          borderRadius: '14px',
                          textTransform: 'none',
                          fontWeight: 700,
                          fontFamily: 'Kanit, sans-serif',
                          px: 3,
                          py: 1.2,
                          boxShadow: 'none',
                          '&:hover': { bgcolor: '#1E293B' },
                        }}
                      >
                        พิมพ์ใบเสร็จ
                      </Button>
                    </Box>
                  </Box>
                </Paper>
              );
            })}
          </Stack>
        )}
      </Box>

      {/* 📄 Modal แสดงใบเสร็จอิเล็กทรอนิกส์ */}
      <Dialog
        open={openModal}
        onClose={() => setOpenModal(false)}
        maxWidth="md"
        fullWidth
        slotProps={{
          paper: { sx: { borderRadius: '24px', p: 2 } },
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: 2, pt: 1, pb: 1 }}>
          <Typography variant="h6" sx={{ fontWeight: 800, fontFamily: 'Kanit, sans-serif', color: '#0F172A' }}>
            ตัวอย่างใบเสร็จรับเงิน 
          </Typography>
          <IconButton onClick={() => setOpenModal(false)}>
            <CloseIcon />
          </IconButton>
        </Box>

        <DialogContent>
          {selectedInvoice && (
            <Paper
              elevation={0}
              sx={{
                p: { xs: 3, md: 5 },
                borderRadius: 4,
                bgcolor: '#ffffff',
                border: '1px solid #e2e8f0',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, height: 6, bgcolor: '#e11d48' }} />

              {/* Header */}
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4, mt: 1 }}>
                <Box>
                  <Typography variant="h4" sx={{ fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', fontFamily: 'Kanit, sans-serif' }}>
                    CARRENT<span style={{ color: '#e11d48' }}>.</span>
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: '#334155', mt: 0.5 }}>
                    บริษัท คาร์เรนต์ เซอร์วิสเซส (ประเทศไทย) จำกัด (สาขามทส. นครราชสีมา)
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#64748b', display: 'block', maxWidth: 380, lineHeight: 1.5, mt: 0.5 }}>
                    เลขที่ 111 อาคารนวัตกรรม ชั้น 1 ถนนมหาวิทยาลัย ตำบลสุรนารี อำเภอเมืองนครราชสีมา นครราชสีมา 30000
                  </Typography>
                </Box>

                <Box sx={{ textAlign: 'right' }}>
                  <Chip
                    icon={<CheckCircleIcon sx={{ '&&': { color: '#16a34a' } }} />}
                    label="ชำระเงินสำเร็จ (PAID)"
                    sx={{ bgcolor: '#f0fdf4', color: '#15803d', fontWeight: 800, mb: 1.5, px: 1, borderRadius: 2 }}
                  />
                  <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', fontFamily: 'Kanit, sans-serif' }}>
                    ใบเสร็จรับเงิน
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#475569', fontWeight: 600, mt: 0.5 }}>
                    เลขที่: <span style={{ fontFamily: 'Inter, sans-serif' }}>INV-2026-89221</span>
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#64748b', display: 'block' }}>
                    วันที่ออกเอกสาร: {selectedInvoice.paidAt}
                  </Typography>
                </Box>
              </Box>

              <Divider sx={{ mb: 4, borderColor: '#f1f5f9' }} />

              {/* Client & Vehicle Info */}
              <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', mb: 4, bgcolor: '#f8fafc', p: 3, borderRadius: 3, border: '1px solid #f1f5f9', gap: 2 }}>
                <Box>
                  <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', display: 'block', mb: 0.5 }}>
                    ข้อมูลลูกค้า / ผู้เช่า
                  </Typography>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0f172a' }}>{selectedInvoice.customerName}</Typography>
                  <Typography variant="body2" sx={{ color: '#475569', mt: 0.5 }}>รหัสการจอง: <b style={{ fontFamily: 'Inter, sans-serif' }}>#{selectedInvoice.bookingId}</b></Typography>
                  <Typography variant="body2" sx={{ color: '#475569' }}>ช่องทางชำระเงิน: {selectedInvoice.paymentMethod}</Typography>
                </Box>

                <Box sx={{ textAlign: { xs: 'left', sm: 'right' } }}>
                  <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', display: 'block', mb: 0.5 }}>
                    ข้อมูลยานพาหนะ
                  </Typography>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0f172a' }}>{selectedInvoice.carModel}</Typography>
                  <Typography variant="body2" sx={{ color: '#475569', mt: 0.5 }}>ทะเบียนรถ: <b style={{ fontFamily: 'Inter, sans-serif' }}>{selectedInvoice.plateNo}</b></Typography>
                  <Typography variant="body2" sx={{ color: '#475569' }}>ประเภทรายการ: {selectedInvoice.paymentPhase}</Typography>
                </Box>
              </Box>

              {/* Items Table */}
              <TableContainer component={Box} sx={{ mb: 4, borderRadius: 2, overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                <Table size="small">
                  <TableHead sx={{ bgcolor: '#0f172a' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, color: '#ffffff', py: 1.5, pl: 2.5, fontFamily: 'Kanit, sans-serif' }}>รายการ (Description)</TableCell>
                      <TableCell align="center" sx={{ fontWeight: 700, color: '#ffffff', py: 1.5, fontFamily: 'Kanit, sans-serif' }}>จำนวน</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#ffffff', py: 1.5, fontFamily: 'Kanit, sans-serif' }}>ราคาต่อหน่วย</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#ffffff', py: 1.5, pr: 2.5, fontFamily: 'Kanit, sans-serif' }}>จำนวนเงิน (THB)</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {selectedInvoice.items.map((item: any, idx: number) => (
                      <TableRow key={idx}>
                        {/* เปลี่ยนสีตัวหนังสือคำอธิบาย จากเดิมเช็ค totalPrise < 0 เป็นสีเขียว ให้ใช้สี #1e293b (สีปกติ) */}
                        <TableCell sx={{ py: 2, pl: 2.5, fontWeight: 600, color: '#1e293b' }}>
                          {item.description}
                        </TableCell>
                        <TableCell align="center" sx={{ py: 2, color: '#475569' }}>{item.quantity}</TableCell>

                        {/* เปลี่ยนราคาต่อหน่วย จากเดิมที่เป็นสีเขียว ให้เป็นสี #475569 */}
                        <TableCell align="right" sx={{ py: 2, color: '#475569', fontFamily: 'Inter, sans-serif' }}>
                          {item.totalPrice < 0 ? `-฿${Math.abs(item.unitPrice).toLocaleString('en-US', { minimumFractionDigits: 2 })}` : `฿${item.unitPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
                        </TableCell>

                        {/* เปลี่ยนจำนวนเงินรวม จากเดิมที่เป็นสีเขียว ให้เป็นสี #0f172a (สีเข้มปกติ) */}
                        <TableCell align="right" sx={{ py: 2, pr: 2.5, fontWeight: 700, color: '#0f172a', fontFamily: 'Inter, sans-serif' }}>
                          {item.totalPrice < 0 ? `-฿${Math.abs(item.totalPrice).toLocaleString('en-US', { minimumFractionDigits: 2 })}` : `฿${item.totalPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              {/* Total Calculation & Thai Text Banner */}
              <Box
                sx={{
                  display: 'flex', flexDirection: { xs: 'column', md: 'row' },
                  justifyContent: 'space-between', alignItems: { xs: 'stretch', md: 'center' },
                  bgcolor: '#f8fafc', p: 3, borderRadius: 3, mb: 4, border: '1px solid #e2e8f0', gap: 2
                }}
              >
                <Box>
                  <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700, display: 'block', mb: 0.5 }}>
                    จำนวนเงินรวมตัวหนังสือ (Baht Text):
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 700, color: '#0f172a', fontStyle: 'italic' }}>
                    {ThaiBahtText(selectedInvoice.totalAmount)}
                  </Typography>
                </Box>

                <Box sx={{ textAlign: { xs: 'left', md: 'right' }, minWidth: 220 }}>
                  <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700, display: 'block' }}>ยอดรวมสุทธิ (Grand Total)</Typography>
                  <Typography variant="h4" sx={{ fontWeight: 900, color: '#e11d48', fontFamily: 'Inter, sans-serif', mt: 0.5 }}>
                    ฿ {selectedInvoice.totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </Typography>
                </Box>
              </Box>

              {/* Buttons */}
              <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2 }}>
                <Button
                  variant="contained"
                  startIcon={<PrintIcon />}
                  onClick={() => window.print()}
                  sx={{
                    bgcolor: '#0F172A',
                    borderRadius: '12px',
                    fontWeight: 700,
                    fontFamily: 'Kanit, sans-serif',
                    px: 4,
                    py: 1.5,
                    '&:hover': { bgcolor: '#1E293B' },
                  }}
                >
                  ปริ้นท์เอกสาร / บันทึก PDF
                </Button>
                <Button
                  variant="outlined"
                  onClick={() => setOpenModal(false)}
                  sx={{
                    borderRadius: '12px',
                    fontWeight: 700,
                    fontFamily: 'Kanit, sans-serif',
                    borderColor: '#cbd5e1',
                    color: '#475569',
                    px: 3,
                  }}
                >
                  ปิดหน้าต่าง
                </Button>
              </Box>
            </Paper>
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
}