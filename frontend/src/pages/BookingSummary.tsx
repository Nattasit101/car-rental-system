// frontend/src/pages/BookingSummary.tsx
import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Box,
  Container,
  Paper,
  Typography,
  Button,
  Divider,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  Alert,
  FormControlLabel,
  Checkbox,
  TextField,
  IconButton,
} from "@mui/material";
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  CalendarOutlined,
  EnvironmentOutlined,
  UserOutlined,
  PhoneOutlined,
  MailOutlined,
  IdcardOutlined,
  CreditCardOutlined,
  ArrowLeftOutlined,
  InfoCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
} from "@ant-design/icons";

export default function BookingSummary() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const bookingId = searchParams.get("booking_id");

  const [booking, setBooking] = useState<any | null>(null);
  const [resolvedCar, setResolvedCar] = useState<any | null>(null);
  const [resolvedModel, setResolvedModel] = useState<any | null>(null);
  const [resolvedPickup, setResolvedPickup] = useState<any | null>(null);
  const [resolvedReturn, setResolvedReturn] = useState<any | null>(null);
  const [resolvedContract, setResolvedContract] = useState<any | null>(null);
  const [resolvedCustomer, setResolvedCustomer] = useState<any | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // State คำร้องและการอนุมัติ
  const [hasCancelRequest, setHasCancelRequest] = useState<boolean>(false);
  const [isApprovedByManager, setIsApprovedByManager] = useState<boolean>(false);
  const [isRejectedByManager, setIsRejectedByManager] = useState<boolean>(false);
  const [rejectionReason, setRejectionReason] = useState<string>("");

  // State Dialog ยกเลิก
  const [openCancelDialog, setOpenCancelDialog] = useState<boolean>(false);
  const [cancelling, setCancelling] = useState<boolean>(false);
  const [cancelReason, setCancelReason] = useState<string>("");
  const [acceptTerms, setAcceptTerms] = useState<boolean>(false);

  useEffect(() => {
    async function fetchBookingDetail() {
      if (!bookingId) {
        setLoading(false);
        setError("ไม่พบรหัสการจอง");
        return;
      }
      try {
        setLoading(true);
        const token = localStorage.getItem("token");
        const headers = token ? { Authorization: `Bearer ${token}` } : {};

        // 1. ดึงรายละเอียดการจอง
        const res = await axios.get(`http://localhost:8080/api/v1/bookings/${bookingId}`, { headers });
        const bData = res.data?.data || res.data;
        setBooking(bData);

        // 2. ดึงข้อมูลเสริม
        const [carsRes, modelsRes, locsRes, reqRes, appRes, contractsRes, userProfileRes] = await Promise.allSettled([
          axios.get(`http://localhost:8080/api/v1/cars`, { headers }),
          axios.get(`http://localhost:8080/api/v1/car-models`, { headers }),
          axios.get(`http://localhost:8080/api/v1/locations`, { headers }),
          axios.get(`http://localhost:8080/api/booking-requests`, { headers }),
          axios.get(`http://localhost:8080/api/v1/approval-results`, { headers }),
          axios.get(`http://localhost:8080/api/contracts`, { headers }),
          axios.get(`http://localhost:8080/api/v1/users/profile`, { headers }),
        ]);

        const carList = carsRes.status === "fulfilled" ? (carsRes.value.data?.data || carsRes.value.data || []) : [];
        const modelList = modelsRes.status === "fulfilled" ? (modelsRes.value.data?.data || modelsRes.value.data || []) : [];
        const locationList = locsRes.status === "fulfilled" ? (locsRes.value.data?.data || locsRes.value.data || []) : [];
        const allRequests = reqRes.status === "fulfilled" ? (reqRes.value.data?.data || reqRes.value.data || []) : [];
        const allApprovals = appRes.status === "fulfilled" ? (appRes.value.data?.data || appRes.value.data || []) : [];
        const contractList = contractsRes.status === "fulfilled" ? (contractsRes.value.data?.data || contractsRes.value.data?.contracts || contractsRes.value.data || []) : [];
        const userProfile = userProfileRes.status === "fulfilled" ? (userProfileRes.value.data?.data || userProfileRes.value.data?.user || userProfileRes.value.data || {}) : {};

        // 3. ดึงและแมปข้อมูลลูกค้า
        const bCust = bData.customer || bData.Customer || {};
        const targetUserId = String(bData.user_id || bData.UserID || bCust.user_id || userProfile.user_id || "").trim();

        let apiCustomer: any = bCust;

        if ((!apiCustomer.national_id && !apiCustomer.NationalID) && targetUserId) {
          try {
            const custByUserRes = await axios.get(`http://localhost:8080/api/customers/by-user/${targetUserId}`, { headers });
            apiCustomer = custByUserRes.data?.data || custByUserRes.data?.customer || custByUserRes.data || apiCustomer;
          } catch (e) {}
        }

        let localUser: any = {};
        try {
          const raw = localStorage.getItem("user") || localStorage.getItem("profile");
          if (raw) localUser = JSON.parse(raw);
        } catch (e) {}

        const mergedCustomer = {
          first_name:
            bCust.first_name ||
            bCust.FirstName ||
            apiCustomer.first_name ||
            apiCustomer.FirstName ||
            userProfile.first_name ||
            userProfile.FirstName ||
            localUser.first_name ||
            "",
          last_name:
            bCust.last_name ||
            bCust.LastName ||
            apiCustomer.last_name ||
            apiCustomer.LastName ||
            userProfile.last_name ||
            userProfile.LastName ||
            localUser.last_name ||
            "",
          email:
            bCust.email ||
            bCust.Email ||
            apiCustomer.email ||
            apiCustomer.Email ||
            userProfile.email ||
            userProfile.Email ||
            localUser.email ||
            "",
          phone_number:
            bCust.phone_number ||
            bCust.phone ||
            bCust.PhoneNumber ||
            apiCustomer.phone_number ||
            apiCustomer.phone ||
            userProfile.phone_number ||
            userProfile.PhoneNumber ||
            localUser.phone_number ||
            "",
          national_id:
            apiCustomer.national_id ||
            apiCustomer.NationalID ||
            apiCustomer.citizen_id ||
            apiCustomer.CitizenID ||
            bCust.national_id ||
            bCust.NationalID ||
            bData.national_id ||
            userProfile.national_id ||
            localUser.national_id ||
            "",
        };

        setResolvedCustomer(mergedCustomer);

        const currentBId = String(bookingId).trim().toUpperCase();

        const extractSeq = (code: string) => {
          if (!code) return "";
          const parts = code.split("-");
          const tail = parts[parts.length - 1];
          const pureNum = tail.replace(/\D/g, "");
          return pureNum ? pureNum.replace(/^0+/, "") : tail;
        };

        const currentSeq = extractSeq(currentBId);

        // แมปสัญญาเช่า
        const foundContract = contractList.find((c: any) => {
          const cBId = String(c.booking_id || c.BookingID || "").trim().toUpperCase();
          if (!cBId) return false;
          return cBId === currentBId || (Boolean(currentSeq) && extractSeq(cBId) === currentSeq);
        });
        setResolvedContract(foundContract || bData.rental_contract || null);

        const targetCarId = String(bData.car_id || bData.CarID || (bData.car && (bData.car.car_id || bData.car.id)) || "").trim();
        const numOnly = targetCarId.replace(/\D/g, "");

        let foundCar = carList.find((c: any) => {
          const cId = String(c.car_id || c.CarID || c.id || c.ID || "").trim().toLowerCase();
          return (
            cId === targetCarId.toLowerCase() ||
            (numOnly && cId === `car-${numOnly.padStart(3, "0")}`.toLowerCase()) ||
            (numOnly && cId === numOnly)
          );
        });

        if (!foundCar && bData.car) foundCar = bData.car;
        setResolvedCar(foundCar || null);

        const targetModelId = String(
          bData.car_model_id ||
          bData.CarModelID ||
          (foundCar && (foundCar.car_model_id || foundCar.CarModelID)) ||
          ""
        ).trim();

        let foundModel = modelList.find((m: any) => {
          const mId = String(m.car_model_id || m.CarModelID || m.id || m.ID || "").trim().toLowerCase();
          return mId === targetModelId.toLowerCase();
        });

        if (!foundModel) {
          foundModel = bData.car_model || (foundCar && foundCar.car_model) || (foundCar && foundCar.CarModel);
        }
        setResolvedModel(foundModel || null);

        const pId = String(bData.pickup_location_id || bData.PickupLocationID || "").trim();
        const rId = String(bData.return_location_id || bData.ReturnLocationID || "").trim();

        setResolvedPickup(locationList.find((l: any) => String(l.location_id || l.id || "").trim() === pId) || bData.pickup_location || null);
        setResolvedReturn(locationList.find((l: any) => String(l.location_id || l.id || "").trim() === rId) || bData.return_location || null);

        // ตรวจสอบคำร้องยกเลิก
        const foundReq = allRequests.find((r: any) => {
          const bId = String(r.booking_id || r.BookingID || "").trim().toUpperCase();
          if (!bId) return false;

          const reqSeq = extractSeq(bId);
          const isMatch = bId === currentBId || (Boolean(currentSeq) && Boolean(reqSeq) && currentSeq === reqSeq);

          const type = String(r.request_type || r.RequestType || "").toLowerCase();
          return isMatch && (type.includes("cancel") || type.includes("ยกเลิก"));
        });

        if (foundReq) {
          setHasCancelRequest(true);
          const reqId = String(foundReq.request_id || foundReq.RequestID || foundReq.id || foundReq.ID || "").trim();
          const reqStatus = String(foundReq.approval_status || foundReq.ApprovalStatus || "").toLowerCase();

          const approvalRecord = reqId
            ? allApprovals.find((a: any) => {
                const aReqId = String(a.request_id || a.RequestID || a.change_or_cancellation_request_id || "").trim();
                return aReqId && aReqId === reqId;
              })
            : null;

          const approvalDecision = String(
            approvalRecord?.decision || approvalRecord?.approval_status || approvalRecord?.status || ""
          ).toLowerCase();

          if (
            approvalDecision.includes("approv") ||
            approvalDecision.includes("อนุมัติ") ||
            reqStatus.includes("approv") ||
            reqStatus.includes("อนุมัติ")
          ) {
            setIsApprovedByManager(true);
            setIsRejectedByManager(false);
          } else if (
            approvalDecision.includes("reject") ||
            approvalDecision.includes("ปฏิเสธ") ||
            reqStatus.includes("reject") ||
            reqStatus.includes("ปฏิเสธ")
          ) {
            setIsRejectedByManager(true);
            setIsApprovedByManager(false);

            const apv = approvalRecord || foundReq?.approval_result || foundReq?.ApprovalResult || {};
            const reason =
              apv.decision_reason ||
              apv.DecisionReason ||
              apv.comment ||
              apv.Comment ||
              apv.reason ||
              apv.Reason ||
              apv.remarks ||
              apv.Remarks ||
              apv.manager_comment ||
              apv.ManagerComment ||
              apv.note ||
              foundReq?.decision_reason ||
              foundReq?.comment ||
              foundReq?.reason ||
              foundReq?.remarks ||
              "";

            setRejectionReason(String(reason).trim());
          } else {
            setIsApprovedByManager(false);
            setIsRejectedByManager(false);
          }
        } else {
          setHasCancelRequest(false);
          setIsApprovedByManager(false);
          setIsRejectedByManager(false);
        }
      } catch (err: any) {
        console.error("Fetch booking detail error:", err);
        setError(err.response?.data?.message || err.response?.data?.error || "ไม่สามารถดึงข้อมูลการจองได้");
      } finally {
        setLoading(false);
      }
    }
    fetchBookingDetail();
  }, [bookingId]);

  const calculateDays = (start?: string, end?: string) => {
    if (!start || !end) return 1;
    const startDate = new Date(start);
    const endDate = new Date(end);
    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 1;
  };

  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return "-";
    const match = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})/);
    if (match) {
      const [, year, month, day, hours, minutes] = match;
      const thaiYear = parseInt(year, 10) < 2500 ? String(parseInt(year, 10) + 543) : year;
      return `${day}/${month}/${thaiYear} ${hours}:${minutes} น.`;
    }
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear() < 2500 ? d.getFullYear() + 543 : d.getFullYear();
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return `${day}/${month}/${year} ${hours}:${minutes} น.`;
  };

  const handleOpenCancelDialog = () => {
    setCancelReason("");
    setAcceptTerms(false);
    setOpenCancelDialog(true);
  };

  const handleConfirmCancel = async () => {
    if (!cancelReason.trim()) {
      alert("กรุณาระบุเหตุผลในการขอยกเลิกการจอง");
      return;
    }

    setCancelling(true);
    const token = localStorage.getItem("token");
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    try {
      await axios.post(
        `http://localhost:8080/api/booking-requests`,
        {
          booking_id: bookingId,
          request_type: "Cancel",
          request_reason: cancelReason.trim(),
        },
        { headers }
      );

      if (bookingId) {
        localStorage.setItem(`cancel_pending_${bookingId}`, "true");
      }

      setHasCancelRequest(true);
      setIsApprovedByManager(false);
      setIsRejectedByManager(false);
      setBooking((prev: any) => ({
        ...prev,
        booking_status: "CANCEL_PENDING",
        status: "CANCEL_PENDING",
        cancel_reason: cancelReason.trim(),
      }));

      setOpenCancelDialog(false);
      alert("ส่งคำร้องขอยกเลิกเรียบร้อยแล้ว รายการจะไปแสดงที่แท็บ 'มีคำร้องรอพิจารณา' ของผู้จัดการสาขา");
    } catch (err: any) {
      console.error("Cancel Request error:", err);
      alert(err.response?.data?.error || err.response?.data?.message || "เกิดข้อผิดพลาดในการส่งคำร้องขอยกเลิก");
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "80vh", gap: 2 }}>
        <CircularProgress color="error" />
        <Typography variant="body1" color="text.secondary">กำลังโหลดข้อมูลสรุปการจอง...</Typography>
      </Box>
    );
  }

  if (error || !booking) {
    return (
      <Container maxWidth="sm" sx={{ py: 8, textAlign: "center" }}>
        <Alert severity="error" sx={{ mb: 3 }}>{error || "ไม่พบข้อมูลการจอง"}</Alert>
        <Button variant="contained" color="error" onClick={() => navigate("/my-bookings")}>
          กลับหน้าประวัติการจอง
        </Button>
      </Container>
    );
  }

  const rawStatus = String(booking.booking_status || booking.status || "").toUpperCase().trim();
  const rawPaymentStatus = String(booking.payment_status || booking.payment?.payment_status || booking.payment?.status || "").toLowerCase().trim();
  const currentBookingCode = String(booking.booking_id || bookingId || "").trim();
  const isMarkedAsPending = Boolean(localStorage.getItem(`cancel_pending_${currentBookingCode}`));

  const contractStatus = String(
    resolvedContract?.contract_status || 
    booking.rental_contract?.contract_status || 
    ""
  ).toLowerCase().trim();

  const isContractActive = contractStatus === "active" || contractStatus === "ใช้งานอยู่";

  // 📌 ตรวจสอบสถานะเสร็จสิ้น (Completed)
  const isCompleted = rawStatus === "COMPLETED" || rawStatus === "COMPLETE" || contractStatus === "complete" || contractStatus === "completed" || contractStatus === "เสร็จสิ้น";

  // 1. ได้รับอนุมัติยกเลิกแล้ว
  const isCancelled =
    isApprovedByManager ||
    rawStatus === "CANCELLED" ||
    rawStatus === "CANCEL_APPROVED" ||
    rawStatus === "ยกเลิก" ||
    contractStatus === "cancelled";

  // 2. ผู้จัดการปฏิเสธคำร้อง
  const isRejected =
    !isCancelled &&
    (isRejectedByManager ||
      rawStatus === "CANCEL_REJECTED" ||
      rawStatus === "REJECTED" ||
      rawStatus.includes("REJECT") ||
      rawStatus.includes("ปฏิเสธ"));

  if ((isCancelled || isRejected || isContractActive) && isMarkedAsPending) {
    localStorage.removeItem(`cancel_pending_${currentBookingCode}`);
  }

  // 3. กำลังรอผู้จัดการสาขาพิจารณา
  const isPendingApproval =
    !isCancelled &&
    !isContractActive &&
    !isRejected &&
    (isMarkedAsPending ||
      (hasCancelRequest && !isApprovedByManager && !isRejectedByManager) ||
      rawStatus === "CANCEL_PENDING" ||
      rawStatus === "WAITING_FOR_APPROVAL" ||
      rawStatus === "PENDING_CANCELLATION" ||
      rawStatus === "รออนุมัติยกเลิก");

  // 4. รอชำระเงิน
  const isUnpaid =
    !isCancelled &&
    !isPendingApproval &&
    !isContractActive &&
    !isCompleted &&
    (rawStatus === "DEPOSIT UNPAID" ||
      rawStatus === "PENDING" ||
      rawStatus === "รอชำระเงิน" ||
      rawPaymentStatus === "pending" ||
      rawPaymentStatus === "unpaid" ||
      !booking.payment);

  const carData = resolvedCar || booking.car || {};
  const carModelData = resolvedModel || carData.car_model || carData.CarModel || booking.car_model || {};
  const customerData = resolvedCustomer || booking.customer || booking.Customer || {};
  const pickupData = resolvedPickup || booking.pickup_location || booking.PickupLocation || {};
  const returnData = resolvedReturn || booking.return_location || booking.ReturnLocation || {};
  const paymentData = booking.payment || booking.Payment || {};

  const startDateTime = booking.start_date_time || booking.start_date || booking.start;
  const endDateTime = booking.end_date_time || booking.end_date || booking.end;

  const carTitle = 
    carModelData.name || 
    carModelData.model_name || 
    carModelData.car_model_name || 
    `${carModelData.brand || ""} ${carModelData.model || ""}`.trim() || 
    (carData.car_id ? `รถยนต์รหัส: ${carData.car_id}` : "") ||
    "รถยนต์ให้เช่า";

  const licensePlate = carData.license_plate || carData.LicensePlate || carData.plate_number || "-";
  const carImg = carModelData.car_image || carModelData.image || carData.car_image || carData.image || "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&auto=format&fit=crop&q=80";

  return (
    <Box sx={{ backgroundColor: "#F8FAFC", minHeight: "100vh", py: 5 }}>
      <Container maxWidth="md">
        {/* แถวบน: ปุ่มย้อนกลับทรงเหลี่ยมโค้งมน (ด้านนอกกรอบ) และ Chip สถานะ */}
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
          <IconButton
            onClick={() => navigate("/my-bookings")}
            title="ย้อนกลับ"
            sx={{
              bgcolor: "#FFFFFF",
              border: "1px solid #E2E8F0",
              borderRadius: "12px",
              width: 40,
              height: 40,
              boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
              "&:hover": {
                bgcolor: "#F1F5F9",
                borderColor: "#CBD5E1",
              },
            }}
          >
            <ArrowLeftOutlined style={{ fontSize: "16px", color: "#0F172A" }} />
          </IconButton>

          {isCancelled ? (
            <Chip 
              label="อนุมัติยกเลิกแล้ว" 
              icon={<CloseCircleOutlined style={{ color: "#EF4444" }} />}
              sx={{ fontWeight: 800, px: 1, bgcolor: "#FEF2F2", color: "#DC2626", border: "1px solid #FCA5A5" }}
            />
          ) : isCompleted ? (
            <Chip 
              label="เสร็จสิ้น" 
              icon={<CheckCircleOutlined style={{ color: "#059669" }} />}
              sx={{ fontWeight: 800, px: 1, bgcolor: "#ECFDF5", color: "#059669", border: "1px solid #A7F3D0" }}
            />
          ) : isPendingApproval ? (
            <Chip 
              label="รอผู้จัดการสาขาพิจารณา" 
              icon={<ClockCircleOutlined style={{ color: "#D97706" }} />}
              sx={{ fontWeight: 800, px: 1, bgcolor: "#FFFBEB", color: "#B45309", border: "1px solid #FDE68A" }}
            />
          ) : isUnpaid ? (
            <Chip 
              label="รอชำระเงิน" 
              icon={<ExclamationCircleOutlined style={{ color: "#D97706" }} />}
              sx={{ fontWeight: 800, px: 1, bgcolor: "#FFFBEB", color: "#B45309", border: "1px solid #FDE68A" }}
            />
          ) : (
            <Chip 
              label="จองสำเร็จ" 
              icon={<CheckCircleOutlined style={{ color: "#10B981" }} />}
              sx={{ fontWeight: 800, px: 1, bgcolor: "#ECFDF5", color: "#059669", border: "1px solid #A7F3D0" }}
            />
          )}
        </Box>

        {isCancelled && (
          <Alert severity="error" icon={<CloseCircleOutlined />} sx={{ mb: 3, borderRadius: 2 }}>
            <strong>ยกเลิกการจองสำเร็จ:</strong> ผู้จัดการสาขาได้อนุมัติคำร้องขอยกเลิกการจองนี้เรียบร้อยแล้ว
          </Alert>
        )}

        {isCompleted && (
          <Alert severity="success" icon={<CheckCircleOutlined />} sx={{ mb: 3, borderRadius: 2 }}>
            <strong>สัญญาเสร็จสิ้น:</strong> การเช่ารถยนต์คันนี้เสร็จสิ้นและคืนรถเรียบร้อยแล้ว
          </Alert>
        )}

        {isPendingApproval && (
          <Alert severity="warning" icon={<ClockCircleOutlined />} sx={{ mb: 3, borderRadius: 2 }}>
            <strong>อยู่ระหว่างดำเนินการ:</strong> คำร้องขอยกเลิกการจองของคุณถูกส่งต่อไปยังผู้จัดการสาขาเรียบร้อยแล้ว อยู่ระหว่างการตรวจสอบและพิจารณาอนุมัติ
          </Alert>
        )}

        {isRejected && !isContractActive && (
          <Alert severity="info" icon={<InfoCircleOutlined />} sx={{ mb: 3, borderRadius: 2 }}>
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, color: "#0369a1" }}>
                คำร้องขอยกเลิกการจองไม่ได้รับการอนุมัติ
              </Typography>
              
              {rejectionReason ? (
                <Typography variant="body2" sx={{ mt: 0.8, color: "#0f172a", fontSize: "14px" }}>
                  <strong>เหตุผลจากผู้จัดการสาขา:</strong>{" "}
                  <span style={{ color: "#b91c1c", fontWeight: 700 }}>"{rejectionReason}"</span>
                </Typography>
              ) : null}

              <Typography variant="body2" sx={{ mt: 0.8, color: "#334155", lineHeight: 1.6 }}>
                หากคำร้องขอยกเลิกไม่ได้รับการอนุมัติ การจองนี้จะเป็นไปตามกำหนดการเดิม โปรดดำเนินการชำระเงินมัดจำ/ค่าเช่า หรือรับรถยนต์ตามขั้นตอนและเวลาที่ได้ทำการจองไว้
              </Typography>
            </Box>
          </Alert>
        )}

        {/* กรอบเนื้อหาหลัก */}
        <Paper elevation={1} sx={{ p: { xs: 3, md: 4 }, borderRadius: 3, border: "1px solid #E2E8F0" }}>
          <Box sx={{ textAlign: "center", pb: 3, borderBottom: "1px solid #F1F5F9" }}>
            <Typography variant="h5" sx={{ fontWeight: 900, color: "#0F172A", mb: 0.5 }}>
              สรุปรายละเอียดการจองรถ
            </Typography>
            <Typography variant="body2" color="text.secondary">
              หมายเลขการจอง: <Box component="span" sx={{ fontWeight: "bold", color: "#B71C1C" }}>{booking.booking_id || bookingId}</Box>
            </Typography>
          </Box>

          <Box sx={{ py: 3, borderBottom: "1px solid #F1F5F9" }}>
            <Typography variant="subtitle1" sx={{ fontWeight: "bold", mb: 2, color: "#0F172A" }}>
              รถยนต์ที่จอง
            </Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 2fr" }, gap: 3, alignItems: "center" }}>
              <Box 
                component="img"
                src={carImg}
                alt={carTitle}
                sx={{ width: "100%", height: "130px", objectFit: "contain", borderRadius: 2 }}
              />
              <Box>
                <Typography variant="h6" sx={{ fontWeight: "bold", color: "#1E293B" }}>
                  {carTitle}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  ทะเบียนรถ: <Box component="span" sx={{ fontWeight: "bold", color: "#0F172A" }}>{licensePlate}</Box>
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  ความจุ: {carModelData.capacity || carData.capacity || 5} ที่นั่ง | ระบบเกียร์: {carModelData.transmission || carData.transmission || "อัตโนมัติ (A)"}
                </Typography>
              </Box>
            </Box>
          </Box>

          <Box sx={{ py: 3, borderBottom: "1px solid #F1F5F9" }}>
            <Typography variant="subtitle1" sx={{ fontWeight: "bold", mb: 2, color: "#0F172A" }}>
              สถานที่และกำหนดการ
            </Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
              <Box sx={{ p: 2, backgroundColor: "#F8FAFC", borderRadius: 2, border: "1px solid #E2E8F0" }}>
                <Typography variant="caption" sx={{ color: "#38BDF8", fontWeight: "bold", display: "flex", alignItems: "center", gap: 0.5 }}>
                  <EnvironmentOutlined /> สถานที่รับรถ
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600, mt: 0.5 }}>
                  {pickupData.name || pickupData.location_name || pickupData.branch_name || "สาขาหลัก"}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 1 }}>
                  <CalendarOutlined /> {formatDateTime(startDateTime)}
                </Typography>
              </Box>

              <Box sx={{ p: 2, backgroundColor: "#F8FAFC", borderRadius: 2, border: "1px solid #E2E8F0" }}>
                <Typography variant="caption" sx={{ color: "#F87171", fontWeight: "bold", display: "flex", alignItems: "center", gap: 0.5 }}>
                  <EnvironmentOutlined /> สถานที่คืนรถ
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600, mt: 0.5 }}>
                  {returnData.name || returnData.location_name || returnData.branch_name || "สาขาหลัก"}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 1 }}>
                  <CalendarOutlined /> {formatDateTime(endDateTime)}
                </Typography>
              </Box>
            </Box>
          </Box>

          <Box sx={{ py: 3, borderBottom: "1px solid #F1F5F9" }}>
            <Typography variant="subtitle1" sx={{ fontWeight: "bold", mb: 2, color: "#0F172A" }}>
              ข้อมูลผู้เช่า
            </Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2, fontSize: "14px", color: "#334155" }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <UserOutlined style={{ color: "#64748B" }} />
                <span>ชื่อ-นามสกุล: <strong>{customerData.first_name ? `${customerData.first_name} ${customerData.last_name || ""}` : (customerData.full_name || customerData.name || customerData.customer_name || "-")}</strong></span>
              </Box>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <PhoneOutlined style={{ color: "#64748B" }} />
                <span>เบอร์โทรศัพท์: <strong>{customerData.phone_number || customerData.phone || "-"}</strong></span>
              </Box>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <MailOutlined style={{ color: "#64748B" }} />
                <span>อีเมล: <strong>{customerData.email || "-"}</strong></span>
              </Box>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <IdcardOutlined style={{ color: "#64748B" }} />
                <span>บัตรประชาชน: <strong>{customerData.national_id || booking.national_id || "-"}</strong></span>
              </Box>
            </Box>
          </Box>

          <Box sx={{ pt: 3 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: "bold", mb: 2, color: "#0F172A" }}>
              สรุปยอดชำระ
            </Typography>
            <Box sx={{ display: "flex", borderBottom: "1px solid #F1F5F9", pb: 1, justifyContent: "space-between", mb: 1, color: "#64748B", fontSize: "14px" }}>
              <span>ระยะเวลาเช่า</span>
              <span>{calculateDays(startDateTime, endDateTime)} วัน</span>
            </Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1, color: "#64748B", fontSize: "14px" }}>
              <span>ช่องทางการชำระ</span>
              <span>
                <CreditCardOutlined /> {paymentData.payment_method || "BankTransfer (PROMPTPAY)"}
              </span>
            </Box>
            <Divider sx={{ my: 1.5 }} />
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <Typography variant="h6" sx={{ fontWeight: "bold", color: "#0F172A" }}>
                ยอดรวมทั้งสิ้น
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: "bold", color: "#B71C1C" }}>
                {Number(booking.total_amount || booking.total_price || 0).toLocaleString()} <Box component="span" sx={{ fontSize: "16px", color: "#0F172A" }}>บาท</Box>
              </Typography>
            </Box>
          </Box>

          <Box sx={{ mt: 4, display: "flex", justifyContent: "space-between", gap: 2, flexWrap: "wrap" }}>
            <Button
              variant="outlined"
              color="inherit"
              onClick={() => window.print()}
              sx={{ borderRadius: 2, textTransform: "none", fontWeight: 600 }}
            >
              พิมพ์ใบจอง
            </Button>

            {!isCancelled && !isPendingApproval && !isCompleted && (
              <Button
                variant="outlined"
                color="error"
                onClick={handleOpenCancelDialog}
                sx={{ borderRadius: 2, textTransform: "none", fontWeight: 600 }}
              >
                ยื่นคำร้องขอยกเลิกการจอง
              </Button>
            )}
          </Box>
        </Paper>
      </Container>

      {/* Dialog ยื่นคำร้องขอยกเลิกการจอง */}
      <Dialog
        open={openCancelDialog}
        onClose={() => !cancelling && setOpenCancelDialog(false)}
        maxWidth="sm"
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: 3, p: 1 } } }}
      >
        <DialogTitle sx={{ fontWeight: 800, color: "#B71C1C", display: "flex", alignItems: "center", gap: 1 }}>
          <InfoCircleOutlined /> ยื่นคำร้องขอยกเลิกการจอง
        </DialogTitle>
        <DialogContent dividers sx={{ py: 2.5, display: "flex", flexDirection: "column", gap: 2 }}>
          <Typography variant="body2" sx={{ color: "#334155", fontWeight: 600 }}>
            คุณกำลังทำรายการยื่นคำร้องขอยกเลิกหมายเลขการจอง <strong>{booking.booking_id || bookingId}</strong> โปรดอ่านรายละเอียดและเงื่อนไขด้านล่าง:
          </Typography>

          <Box
            sx={{
              p: 2.5,
              borderRadius: 2,
              backgroundColor: "#FFFBEB",
              border: "1px solid #FDE68A",
              color: "#78350F",
              fontSize: "13.5px",
              lineHeight: 1.8,
            }}
          >
            <Typography sx={{ fontWeight: 800, mb: 1, color: "#92400E", fontSize: "14px" }}>
              ข้อกำหนดและเงื่อนไขการยกเลิกการจอง:
            </Typography>
            <Box component="ul" sx={{ m: 0, pl: 2.2 }}>
              <li>
                <strong>การยื่นคำร้อง:</strong> คำร้องพร้อมเหตุผลความจำเป็นจะถูกส่งต่อไปยัง<strong>ผู้จัดการสาขาเพื่อตรวจสอบและพิจารณาอนุมัติ</strong>เป็นรายกรณี
              </li>
              <li>
                <strong>การพิจารณาคืนค่าเช่า:</strong> ผู้จัดการสาขาจะพิจารณาคืนเงินเฉพาะส่วนของค่าเช่ารถ โดยอิงตามระยะเวลาที่แจ้งล่วงหน้าก่อนถึงกำหนดรับรถ
              </li>
              <li>
                <strong>กรณีไม่เข้าเงื่อนไข:</strong> หากแจ้งยกเลิกกระชั้นชิด ไม่เป็นไปตามเกณฑ์ หรือส่งคำร้องหลังรับรถไปแล้ว ผู้จัดการสาขาอาจพิจารณาคืนเงินค่าเช่าเพียงบางส่วนหรือปฏิเสธคำร้อง
              </li>
              <li>
                <strong>กรณีคำร้องไม่ได้รับการอนุมัติ:</strong> หากคำร้องขอยกเลิกไม่ได้รับการอนุมัติ การจองนี้จะเป็นไปตามกำหนดการเดิม โปรดดำเนินการชำระเงินมัดจำ/ค่าเช่า หรือรับรถยนต์ตามขั้นตอนและเวลาที่ได้ทำการจองไว้
              </li>
            </Box>
          </Box>

          <Box>
            <Typography variant="caption" sx={{ fontWeight: 700, color: "#334155", display: "block", mb: 0.8 }}>
              เหตุผลความจำเป็นในการขอยกเลิก <span style={{ color: "#DC2626" }}>*</span>
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={3}
              placeholder="โปรดระบุเหตุผลความจำเป็น เพื่อประกอบการพิจารณาอนุมัติของผู้จัดการสาขา..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              sx={{
                "& .MuiOutlinedInput-root": {
                  fontSize: "13.5px",
                  borderRadius: "10px",
                  backgroundColor: "#F8FAFC",
                },
              }}
            />
          </Box>

          <Box sx={{ mt: 0.5 }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  color="error"
                />
              }
              label={
                <Typography variant="body2" sx={{ fontWeight: 600, color: "#1E293B", fontSize: "13px" }}>
                  ข้าพเจ้ารับทราบว่าเงินมัดจำจะไม่ได้รับคืนในทุกกรณี และคำร้องนี้ต้องรอการพิจารณาอนุมัติจากผู้จัดการสาขา
                </Typography>
              }
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button 
            onClick={() => setOpenCancelDialog(false)} 
            color="inherit" 
            disabled={cancelling}
            sx={{ textTransform: "none", fontWeight: 600 }}
          >
            ปิด / ย้อนกลับ
          </Button>
          <Button 
            onClick={handleConfirmCancel} 
            variant="contained" 
            color="error"
            disabled={!acceptTerms || !cancelReason.trim() || cancelling}
            startIcon={cancelling ? <CircularProgress size={16} color="inherit" /> : null}
            sx={{ borderRadius: "8px", fontWeight: 700, px: 2.5, textTransform: "none" }}
          >
            {cancelling ? "กำลังส่งคำร้อง..." : "ส่งคำร้องขอยกเลิก"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}