// frontend/src/pages/ChangeCar.tsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Box,
  Typography,
  Container,
  Paper,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  IconButton,
  Stack,
} from "@mui/material";
import {
  CarOutlined,
  SwapOutlined,
  CloseOutlined,
  CalendarOutlined,
  EnvironmentOutlined,
  CheckCircleFilled,
  ClockCircleOutlined,
  CreditCardOutlined,
} from "@ant-design/icons";
import Navbar from "../components/Navbar";

export default function ChangeCar() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState<boolean>(true);
  const [contracts, setContracts] = useState<any[]>([]);
  const [availableCars, setAvailableCars] = useState<any[]>([]);
  
  const [pendingRequests, setPendingRequests] = useState<{ [key: string]: boolean }>({});
  const [unpaidDiffMap, setUnpaidDiffMap] = useState<{ [key: string]: number }>({});
  const [unpaidCarIdMap, setUnpaidCarIdMap] = useState<{ [key: string]: string }>({});

  const [openModal, setOpenModal] = useState<boolean>(false);
  const [selectedBooking, setSelectedBooking] = useState<any | null>(null);
  const [selectedNewCar, setSelectedNewCar] = useState<any | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const API_BASE_URL = "http://localhost:8080";

  const formatDateTime = (dateVal?: any) => {
    if (!dateVal || dateVal === "" || dateVal === "0001-01-01T00:00:00Z" || dateVal === "-") {
      return "-";
    }
    const thaiMonths = [
      "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
      "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."
    ];
    const str = String(dateVal).trim();
    const match = str.match(/^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2})?:?(\d{2}):(\d{2})/);
    if (match) {
      const [, year, month, day, hours, minutes] = match;
      const mIdx = parseInt(month, 10) - 1;
      const thaiYear = parseInt(year, 10) < 2500 ? String(parseInt(year, 10) + 543) : year;
      return `${parseInt(day, 10)} ${thaiMonths[mIdx] || month} ${thaiYear}${hours && minutes ? ` • ${hours}:${minutes} น.` : ""}`;
    }
    const d = new Date(str);
    if (isNaN(d.getTime())) return str;
    const day = String(d.getDate()).padStart(2, "0");
    const mIdx = d.getMonth();
    const thaiYear = d.getFullYear() < 2500 ? String(d.getFullYear() + 543) : String(d.getFullYear());
    return `${day} ${thaiMonths[mIdx]} ${thaiYear}`;
  };

  const calculateDays = (start?: any, end?: any) => {
    if (!start || !end) return 1;
    const s = new Date(start);
    const e = new Date(end);
    if (isNaN(s.getTime()) || isNaN(e.getTime())) return 1;
    const diff = Math.abs(e.getTime() - s.getTime());
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return days > 0 ? days : 1;
  };

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const token = localStorage.getItem("token");
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      try {
        const [carsRes, modelsRes, locsRes, contractsRes, reqRes] = await Promise.allSettled([
          axios.get(`${API_BASE_URL}/api/v1/cars`, { headers }),
          axios.get(`${API_BASE_URL}/api/v1/car-models`, { headers }),
          axios.get(`${API_BASE_URL}/api/v1/locations`, { headers }),
          axios.get(`${API_BASE_URL}/api/contracts`, { headers }),
          axios.get(`${API_BASE_URL}/api/booking-requests`, { headers }),
        ]);

        const carList = carsRes.status === "fulfilled" ? (carsRes.value.data?.data || carsRes.value.data || []) : [];
        const modelList = modelsRes.status === "fulfilled" ? (modelsRes.value.data?.data || modelsRes.value.data || []) : [];
        const locationList = locsRes.status === "fulfilled" ? (locsRes.value.data?.data || locsRes.value.data || []) : [];
        const contractList = contractsRes.status === "fulfilled" ? (contractsRes.value.data?.data || contractsRes.value.data?.contracts || contractsRes.value.data || []) : [];
        const allRequests = reqRes.status === "fulfilled" ? (reqRes.value.data?.data || reqRes.value.data || []) : [];

        // เก็บไอดีการจองทั้งหมดจากระบบ contracts เพื่อดึงข้อมูลเชิงลึก
        const bookingIdsSet = new Set<string>();
        contractList.forEach((item: any) => {
          const bookingObj = item.booking || item;
          const bId = String(item.booking_id || item.BookingID || bookingObj.booking_id || "").trim();
          if (bId) bookingIdsSet.add(bId);
        });

        // ดึงข้อมูล Booking รายตัวตามแบบ MyBookings.tsx
        const fetchedBookings = await Promise.all(
          Array.from(bookingIdsSet).map(async (bCode) => {
            try {
              const res = await axios.get(`${API_BASE_URL}/api/v1/bookings/${bCode}`, { headers });
              const data = res.data?.data || res.data;
              return { ...data, booking_id: data.booking_id || bCode };
            } catch (err) {
              return null;
            }
          })
        );

        const validFetched = fetchedBookings.filter((b) => b !== null);

        const pendingMap: { [key: string]: boolean } = {};
        const diffMap: { [key: string]: number } = {};
        const carIdMap: { [key: string]: string } = {};

        allRequests.forEach((req: any) => {
          const reqType = String(req.request_type || req.RequestType || "").trim();
          const reqBId = String(req.booking_id || req.BookingID || "").trim().toUpperCase();
          const status = String(req.approval_status || req.ApprovalStatus || "").toLowerCase();
          const reason = String(req.request_reason || req.RequestReason || "");

          if (reqType === "ChangeCar" && (status === "pending" || status === "รอพิจารณา")) {
            pendingMap[reqBId] = true;
            if (reason.includes("มัดจำส่วนต่างที่ต้องจ่ายเพิ่ม:") || reason.includes("ชำระส่วนต่างมัดจำเพิ่มเรียบร้อยแล้ว:")) {
              const parts = reason.split("มัดจำส่วนต่างที่ต้องจ่ายเพิ่ม: ฿");
              if (parts.length > 1) {
                const diffVal = parseFloat(parts[1].split(" ")[0].replace(/,/g, ""));
                if (!isNaN(diffVal)) diffMap[reqBId] = diffVal;
              }
            }
            if (reason.includes("ขอเปลี่ยนไปใช้รถรหัส:")) {
              const carIdPart = reason.split("ขอเปลี่ยนไปใช้รถรหัส:")[1].trim().split(" ")[0];
              if (carIdPart) carIdMap[reqBId] = carIdPart;
            }
          }
        });
        setPendingRequests(pendingMap);
        setUnpaidDiffMap(diffMap);
        setUnpaidCarIdMap(carIdMap);

        const freeCars = carList.filter((c: any) => {
          const st = String(c.status || c.Status || "").toLowerCase();
          return st === "available" || st === "ว่าง";
        }).map((car: any) => {
          const model = modelList.find((m: any) => String(m.car_model_id || m.id) === String(car.car_model_id || car.CarModelID)) || car.car_model || {};
          return { ...car, modelResolved: model };
        });

        setAvailableCars(freeCars);

        // กรองเฉพาะรายการที่สถานะ booking_status เป็น Paid Deposit
        const matchedBookings = validFetched.map((merged: any) => {
          const targetCarId = merged.car_id || merged.CarID;
          const foundCar = carList.find(
            (c: any) =>
              String(c.car_id || c.id).toLowerCase() === String(targetCarId).toLowerCase() ||
              String(c.car_id).toLowerCase() === `car-${String(targetCarId).padStart(3, "0")}`.toLowerCase()
          );

          const targetModelId = merged.car_model_id || foundCar?.car_model_id;
          const foundModel = modelList.find(
            (m: any) => String(m.car_model_id || m.id) === String(targetModelId)
          );

          const pId = merged.pickup_location_id;
          const rId = merged.return_location_id;
          const foundPickup = locationList.find((l: any) => String(l.location_id || l.id) === String(pId));
          const foundReturn = locationList.find((l: any) => String(l.location_id || l.id) === String(rId));

          const dailyRate = Number(foundCar?.rental_rate_per_day || foundModel?.rental_rate_per_day || merged.rental_rate || 2500);
          const startD = merged.start_date_time || merged.start_date;
          const endD = merged.end_date_time || merged.end_date;
          const days = calculateDays(startD, endD);
          const totalAmt = dailyRate * days;
          const depositAmt = totalAmt * 0.3;

          return {
            ...merged,
            bookingData: merged,
            carResolved: foundCar || merged.car || {},
            modelResolved: foundModel || merged.car_model || foundCar?.car_model || {},
            pickupResolved: foundPickup || merged.pickup_location || {},
            returnResolved: foundReturn || merged.return_location || {},
            calculatedDailyRate: dailyRate,
            calculatedTotal: totalAmt,
            calculatedDeposit: depositAmt,
          };
        }).filter((item: any) => {
          const rawStatus = String(item.booking_status || item.BookingStatus || item.status || "").trim().toLowerCase();
          // 📌 กรองเอาเฉพาะ Paid Deposit
          return rawStatus === "paid deposit";
        });

        setContracts(matchedBookings);
      } catch (err) {
        console.error("Fetch change car data failed:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  const handleOpenChangeModal = (contractItem: any) => {
    setSelectedBooking(contractItem);
    setSelectedNewCar(null);
    setOpenModal(true);
  };

  const oldDeposit = selectedBooking ? Number(selectedBooking.calculatedDeposit || selectedBooking.deposit_amount || 2000) : 0;
  const newDays = selectedBooking ? calculateDays(selectedBooking.bookingData?.start_date_time || selectedBooking.rental_start_date, selectedBooking.bookingData?.end_date_time || selectedBooking.rental_end_date) : 1;
  const newDailyRate = selectedNewCar ? Number(selectedNewCar.rental_rate_per_day || selectedNewCar.modelResolved?.rental_rate_per_day || 2500) : 0;
  const newTotalAmt = newDailyRate * newDays;
  const newDeposit = newTotalAmt * 0.3;
  const depositDiff = newDeposit - oldDeposit;

  const handleConfirmChangeCar = async (goToPayment: boolean = false) => {
    if (!selectedBooking || !selectedNewCar) return;
    const bookingId = String(selectedBooking.booking_id || selectedBooking.bookingData?.booking_id).trim();
    const newCarId = selectedNewCar.car_id || selectedNewCar.id;

    if (!goToPayment && depositDiff > 0) {
      setOpenModal(false);
      setPendingRequests((prev) => ({ ...prev, [bookingId.toUpperCase()]: true }));
      setUnpaidDiffMap((prev) => ({ ...prev, [bookingId.toUpperCase()]: depositDiff }));
      setUnpaidCarIdMap((prev) => ({ ...prev, [bookingId.toUpperCase()]: newCarId }));
      return;
    }

    if (goToPayment && depositDiff > 0) {
      setOpenModal(false);
      navigate(`/Payment?booking_id=${bookingId}&new_car_id=${newCarId}&diff=${depositDiff}&tab=0`);
      return;
    }

    setIsSubmitting(true);
    try {
      let reasonText = `ขอเปลี่ยนไปใช้รถรหัส: ${newCarId} (ทะเบียน: ${selectedNewCar.license_plate})`;
      if (depositDiff < 0) {
        reasonText += ` | มัดจำส่วนต่างที่จ่ายเกิน (นำไปหักค่ารถวันรับจริง): ฿${Math.abs(depositDiff).toFixed(2)}`;
      }

      await axios.post(`${API_BASE_URL}/api/booking-requests`, {
        booking_id: bookingId,
        request_type: "ChangeCar",
        request_reason: reasonText,
      });

      alert("ยื่นคำร้องขอเปลี่ยนรถสำเร็จ!");
      setOpenModal(false);
      setPendingRequests((prev) => ({ ...prev, [bookingId.toUpperCase()]: true }));
    } catch (err: any) {
      alert(err.response?.data?.error || "เกิดข้อผิดพลาดในการบันทึกคำร้องขอเปลี่ยนรถ");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Box sx={{ backgroundColor: "#f8fafc", minHeight: "100vh", color: "#0f172a", pb: 12 }}>
      <Navbar />

      <Container maxWidth="lg" sx={{ py: 4, display: "flex", flexDirection: "column", gap: 3.5 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 2 }}>
          <Box>
            <Typography variant="caption" sx={{ color: "#dc2626", fontWeight: 800, letterSpacing: 1.5, textTransform: "uppercase" }}>
              FLEET MANAGEMENT PORTAL
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 900, color: "#0f172a", letterSpacing: "-0.5px", mt: 0.2 }}>
              ระบบขอเปลี่ยนรถก่อนรับรถ
            </Typography>
            <Typography variant="body2" sx={{ color: "#64748b", mt: 0.5 }}>
              แสดงเฉพาะการจองที่ชำระเงินมัดจำแล้ว และยังไม่ได้สร้างสัญญาเช่า
            </Typography>
          </Box>
        </Box>

        {loading ? (
          <Box sx={{ py: 14, textAlign: "center" }}>
            <CircularProgress size={40} sx={{ color: "#dc2626" }} />
            <Typography variant="body2" sx={{ color: "#64748b", mt: 2, fontWeight: 600 }}>
              กำลังโหลดข้อมูลการจอง...
            </Typography>
          </Box>
        ) : contracts.length === 0 ? (
          <Paper
            elevation={0}
            sx={{
              py: 10,
              px: 3,
              borderRadius: "24px",
              border: "1px dashed #cbd5e1",
              textAlign: "center",
              bgcolor: "#ffffff",
            }}
          >
            <CarOutlined style={{ fontSize: 48, color: "#94a3b8", marginBottom: 16 }} />
            <Typography variant="h6" sx={{ fontWeight: 800, color: "#1e293b" }}>
              ไม่พบรายการจองที่พร้อมเปลี่ยนรถ
            </Typography>
            <Typography variant="body2" sx={{ color: "#64748b", mt: 0.5, mb: 3 }}>
              ไม่มีรายการจองที่ชำระมัดจำแล้วและยังไม่ได้สร้างสัญญาเช่าในขณะนี้
            </Typography>
          </Paper>
        ) : (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
            {contracts.map((item) => {
              const bId = String(item.booking_id || item.bookingData?.booking_id || "").trim();
              const carModel = item.modelResolved || {};
              const car = item.carResolved || {};

              const carTitle =
                carModel.name ||
                carModel.model_name ||
                `${carModel.brand || ""} ${carModel.model || ""}`.trim() ||
                "รถยนต์ให้เช่า";

              const licensePlate = car.license_plate || "-";
              const carImg = car.car_image || carModel.car_image || "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&auto=format&fit=crop&q=80";

              const pickupData = item.pickupResolved || {};
              const returnData = item.returnResolved || {};
              const startDateTime = item.bookingData?.start_date_time || item.start_date_time;
              const endDateTime = item.bookingData?.end_date_time || item.end_date_time;
              const days = calculateDays(startDateTime, endDateTime);
              const dailyRate = item.calculatedDailyRate || 2500;
              const totalAmount = item.calculatedTotal || (dailyRate * days);

              const isPending = pendingRequests[bId.toUpperCase()];
              const unpaidDiff = unpaidDiffMap[bId.toUpperCase()] || 0;
              const unpaidCarId = unpaidCarIdMap[bId.toUpperCase()] || "";

              return (
                <Paper
                  key={bId}
                  elevation={0}
                  sx={{
                    borderRadius: "20px",
                    border: "1px solid #e2e8f0",
                    bgcolor: "#ffffff",
                    overflow: "hidden",
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", md: "380px 1fr" },
                    boxShadow: "0 4px 16px rgba(0, 0, 0, 0.04)",
                  }}
                >
                  <Box
                    sx={{
                      backgroundColor: "#ffffff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      p: 2,
                      position: "relative",
                      minHeight: { xs: 220, md: "100%" },
                    }}
                  >
                    <Box
                      component="img"
                      src={carImg}
                      alt={carTitle}
                      sx={{
                        width: "100%",
                        height: "auto",
                        maxHeight: { xs: 200, md: 230 },
                        objectFit: "contain",
                        borderRadius: "12px",
                      }}
                    />
                    <Box
                      sx={{
                        position: "absolute",
                        top: 14,
                        left: 14,
                        bgcolor: "#f8fafc",
                        px: 1.2,
                        py: 0.4,
                        borderRadius: "8px",
                        fontSize: "11px",
                        fontWeight: 800,
                        color: "#0f172a",
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      จอง: #{bId}
                    </Box>
                  </Box>

                  <Box sx={{ p: { xs: 2.5, md: 3.5 }, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 2.5 }}>
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 1.5, flexWrap: "wrap" }}>
                      <Box>
                        <Typography variant="h5" sx={{ fontWeight: 900, color: "#0f172a", fontSize: "1.3rem" }}>
                          {carTitle}
                        </Typography>
                        <Typography variant="caption" sx={{ color: "#64748b", fontWeight: 600, display: "block", mt: 0.3 }}>
                          สถานะ: <span style={{ color: "#059669", fontWeight: 700 }}>ชำระมัดจำแล้ว (Paid Deposit)</span> • ทะเบียน: {licensePlate}
                        </Typography>
                      </Box>
                      
                      {isPending ? (
                        <Chip
                          icon={<ClockCircleOutlined style={{ color: "#d97706" }} />}
                          label="รอพิจารณา"
                          size="small"
                          sx={{ bgcolor: "#fffbeb", color: "#b45309", fontWeight: 800, border: "1px solid #fde68a", borderRadius: "8px" }}
                        />
                      ) : (
                        <Chip
                          label="สามารถเปลี่ยนรถได้"
                          size="small"
                          sx={{ bgcolor: "#ecfdf5", color: "#059669", fontWeight: 800, border: "1px solid #a7f3d0", borderRadius: "8px" }}
                        />
                      )}
                    </Box>

                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", px: 0.5, py: 0.5 }}>
                      <Typography sx={{ fontWeight: 700, color: "#dc2626", fontSize: "1.15rem" }}>
                        อัตราค่าเช่า: ฿{dailyRate.toLocaleString()} / วัน ({days} วัน)
                      </Typography>
                      <Typography sx={{ fontWeight: 900, color: "#dc2626", fontSize: "1.25rem" }}>
                        รวมทั้งสิ้น: ฿{totalAmount.toLocaleString()}
                      </Typography>
                    </Box>

                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: { xs: "1fr", sm: "1fr auto 1fr" },
                        gap: 2,
                        alignItems: "center",
                        bgcolor: "#f8fafc",
                        p: 2,
                        borderRadius: "16px",
                        border: "1px solid #f1f5f9",
                      }}
                    >
                      <Box>
                        <Typography sx={{ fontSize: "11px", fontWeight: 800, color: "#0284c7" }}><EnvironmentOutlined /> สถานที่รับรถ</Typography>
                        <Typography sx={{ fontWeight: 800, fontSize: "14px", color: "#0f172a" }}>{pickupData.name || pickupData.location_name || "สาขาหลัก"}</Typography>
                        <Typography sx={{ fontSize: "12px", color: "#64748b" }}><CalendarOutlined /> {formatDateTime(startDateTime)}</Typography>
                      </Box>
                      <Chip label={`${days} วัน`} size="small" sx={{ fontWeight: 800 }} />
                      <Box>
                        <Typography sx={{ fontSize: "11px", fontWeight: 800, color: "#e11d48" }}><EnvironmentOutlined /> สถานที่คืนรถ</Typography>
                        <Typography sx={{ fontWeight: 800, fontSize: "14px", color: "#0f172a" }}>{returnData.name || returnData.location_name || "สาขาหลัก"}</Typography>
                        <Typography sx={{ fontSize: "12px", color: "#64748b" }}><CalendarOutlined /> {formatDateTime(endDateTime)}</Typography>
                      </Box>
                    </Box>

                    <Box sx={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 1.5, borderTop: "1px solid #f1f5f9", pt: 2, flexWrap: "wrap" }}>
                      {isPending && unpaidDiff > 0 && (
                        <Button
                          variant="contained"
                          color="error"
                          startIcon={<CreditCardOutlined />}
                          onClick={() => navigate(`/Payment?booking_id=${bId}&new_car_id=${unpaidCarId}&diff=${unpaidDiff}&tab=0`)}
                          sx={{ bgcolor: "#dc2626", borderRadius: "12px", fontWeight: 700, textTransform: "none", px: 2.5, py: 1.1, "&:hover": { bgcolor: "#b91c1c" } }}
                        >
                          ชำระเงินส่วนต่างมัดจำ (฿{unpaidDiff.toLocaleString()})
                        </Button>
                      )}

                      {!isPending ? (
                        <Button
                          variant="contained"
                          startIcon={<SwapOutlined />}
                          onClick={() => handleOpenChangeModal(item)}
                          sx={{
                            bgcolor: "#0f172a",
                            color: "#ffffff",
                            borderRadius: "12px",
                            textTransform: "none",
                            fontWeight: 700,
                            px: 3,
                            py: 1.1,
                            "&:hover": { bgcolor: "#dc2626" },
                          }}
                        >
                          เปลี่ยนรถคันใหม่
                        </Button>
                      ) : (
                        <Button
                          disabled
                          variant="outlined"
                          sx={{
                            borderRadius: "12px",
                            textTransform: "none",
                            fontWeight: 700,
                            px: 3,
                            py: 1.1,
                          }}
                        >
                          อยู่ระหว่างรอผู้จัดการพิจารณา
                        </Button>
                      )}
                    </Box>
                  </Box>
                </Paper>
              );
            })}
          </Box>
        )}

        <Dialog
          open={openModal}
          onClose={() => setOpenModal(false)}
          maxWidth="md"
          fullWidth
          slotProps={{ paper: { sx: { borderRadius: "24px", p: 1 } } }}
        >
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", p: 2, pb: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 900, color: "#0f172a" }}>
              เลือกเปลี่ยนรถยนต์คันใหม่
            </Typography>
            <IconButton onClick={() => setOpenModal(false)}><CloseOutlined /></IconButton>
          </Box>

          <DialogContent dividers sx={{ p: 3 }}>
            {selectedBooking && (
              <Stack spacing={3}>
                <Box sx={{ p: 2, bgcolor: "#f8fafc", borderRadius: "16px", border: "1px solid #e2e8f0" }}>
                  <Typography variant="caption" sx={{ color: "#64748b", fontWeight: 700 }}>รายการจองที่เลือก</Typography>
                  <Typography variant="subtitle1" sx={{ fontWeight: 900, color: "#0f172a" }}>
                    รหัสการจอง: #{selectedBooking.booking_id || selectedBooking.bookingData?.booking_id} (มัดจำเดิม: ฿{oldDeposit.toLocaleString()})
                  </Typography>
                </Box>

                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: "#0f172a" }}>
                  รายชื่อรถยนต์ว่างที่สามารถเปลี่ยนได้:
                </Typography>

                {availableCars.length === 0 ? (
                  <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center", py: 4 }}>
                    ไม่มีรถยนต์ว่างในขณะนี้
                  </Typography>
                ) : (
                  <Stack spacing={1.5} sx={{ maxHeight: 300, overflowY: "auto", pr: 0.5 }}>
                    {availableCars.map((car) => {
                      const isSelected = selectedNewCar?.car_id === car.car_id;
                      const model = car.modelResolved || {};
                      const cRate = Number(car.rental_rate_per_day || model.rental_rate_per_day || 2500);
                      const cDeposit = (cRate * newDays) * 0.3;
                      return (
                        <Box
                          key={car.car_id || car.id}
                          onClick={() => setSelectedNewCar(car)}
                          sx={{
                            p: 2,
                            borderRadius: "16px",
                            border: "2px solid",
                            borderColor: isSelected ? "#dc2626" : "#e2e8f0",
                            bgcolor: isSelected ? "#fef2f2" : "#ffffff",
                            cursor: "pointer",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            transition: "all 0.2s",
                            "&:hover": { borderColor: "#dc2626" },
                          }}
                        >
                          <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                            <Box
                              component="img"
                              src={car.car_image || model.car_image || "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&auto=format&fit=crop&q=80"}
                              alt="Car"
                              sx={{ width: 80, height: 50, objectFit: "contain" }}
                            />
                            <Box>
                              <Typography variant="subtitle2" sx={{ fontWeight: 900, color: "#0f172a" }}>
                                {model.brand || ""} {model.model_name || model.name || "รถยนต์"}
                              </Typography>
                              <Typography variant="caption" sx={{ color: "#64748b", fontWeight: 600, display: "block" }}>
                                ทะเบียน: {car.license_plate} | สี: {car.color || "-"}
                              </Typography>
                              <Typography variant="caption" sx={{ color: "#059669", fontWeight: 700 }}>
                                ค่ามัดจำใหม่ (30%): ฿{cDeposit.toLocaleString()}
                              </Typography>
                            </Box>
                          </Box>

                          <Box sx={{ textAlign: "right" }}>
                            <Typography variant="body2" sx={{ fontWeight: 900, color: "#dc2626" }}>
                              ฿{cRate.toLocaleString()}/วัน
                            </Typography>
                            {isSelected && <Chip icon={<CheckCircleFilled style={{ color: "#dc2626" }} />} label="เลือกแล้ว" size="small" sx={{ mt: 0.5, bgcolor: "#fee2e2", color: "#dc2626", fontWeight: 800 }} />}
                          </Box>
                        </Box>
                      );
                    })}
                  </Stack>
                )}

                {selectedNewCar && (
                  <Box sx={{ p: 2.5, borderRadius: "16px", bgcolor: depositDiff > 0 ? "#fffbeb" : depositDiff < 0 ? "#eff6ff" : "#f8fafc", border: "1px solid", borderColor: depositDiff > 0 ? "#fde68a" : depositDiff < 0 ? "#bfdbfe" : "#e2e8f0" }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 800, color: depositDiff > 0 ? "#b45309" : depositDiff < 0 ? "#1e40af" : "#0f172a" }}>
                      {depositDiff > 0
                        ? `⚡ ค่ามัดจำคันใหม่สูงกว่าคันเดิม: ต้องจ่ายส่วนต่างมัดจำเพิ่ม ฿${depositDiff.toLocaleString()}`
                        : depositDiff < 0
                        ? `💡 ค่ามัดจำคันใหม่น้อยกว่าคันเดิม: ส่วนต่าง ฿${Math.abs(depositDiff).toFixed(2)} จะถูกเก็บไว้หักลบออกจากค่าเช่ารถในวันรับรถจริง`
                        : `✨ ค่ามัดจำเท่ากับคันเดิม ไม่มีส่วนต่าง`}
                    </Typography>
                  </Box>
                )}

                {depositDiff > 0 ? (
                  <Stack direction="row" spacing={2}>
                    <Button
                      fullWidth
                      variant="contained"
                      disabled={!selectedNewCar || isSubmitting}
                      onClick={() => {
                        const bookingId = String(selectedBooking.booking_id || selectedBooking.bookingData?.booking_id).trim();
                        const newCarId = selectedNewCar.car_id || selectedNewCar.id;
                        setOpenModal(false);
                        setPendingRequests((prev) => ({ ...prev, [bookingId.toUpperCase()]: true }));
                        setUnpaidDiffMap((prev) => ({ ...prev, [bookingId.toUpperCase()]: depositDiff }));
                        setUnpaidCarIdMap((prev) => ({ ...prev, [bookingId.toUpperCase()]: newCarId }));
                      }}
                      sx={{ bgcolor: "#0f172a", color: "#ffffff", borderRadius: "12px", fontWeight: 700, py: 1.3, textTransform: "none", "&:hover": { bgcolor: "#1e293b" } }}
                    >
                      {isSubmitting ? <CircularProgress size={24} color="inherit" /> : "บันทึกคำร้อง (ยังไม่จ่ายส่วนต่าง)"}
                    </Button>
                    <Button
                      fullWidth
                      variant="contained"
                      color="error"
                      disabled={!selectedNewCar || isSubmitting}
                      startIcon={<CreditCardOutlined />}
                      onClick={() => handleConfirmChangeCar(true)}
                      sx={{ bgcolor: "#dc2626", color: "#ffffff", borderRadius: "12px", fontWeight: 700, py: 1.3, textTransform: 'none', '&:hover': { bgcolor: '#b91c1c' } }}
                    >
                      {isSubmitting ? <CircularProgress size={24} color="inherit" /> : "ยืนยันและไปหน้าชำระเงินส่วนต่างทันที"}
                    </Button>
                  </Stack>
                ) : (
                  <Button
                    fullWidth
                    variant="contained"
                    disabled={!selectedNewCar || isSubmitting}
                    onClick={() => handleConfirmChangeCar(false)}
                    sx={{
                      bgcolor: "#dc2626",
                      color: "#ffffff",
                      borderRadius: "12px",
                      fontWeight: 700,
                      py: 1.3,
                      textTransform: "none",
                      "&:hover": { bgcolor: "#b91c1c" },
                    }}
                  >
                    {isSubmitting ? <CircularProgress size={24} color="inherit" /> : "ยืนยันการเปลี่ยนรถคันใหม่"}
                  </Button>
                )}
              </Stack>
            )}
          </DialogContent>
        </Dialog>
      </Container>
    </Box>
  );
}