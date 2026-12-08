// frontend/src/pages/MyBookings.tsx
import { useState, useEffect, useMemo } from "react";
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
} from "@mui/material";
import {
  CarOutlined,
  CheckCircleFilled,
  CloseCircleFilled,
  ClockCircleFilled,
  ArrowRightOutlined,
  CalendarOutlined,
  EnvironmentOutlined,
} from "@ant-design/icons";
import Navbar from "../components/Navbar";

export default function MyBookings() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>("all");
  const [requestsList, setRequestsList] = useState<any[]>([]);
  const [approvalsList, setApprovalsList] = useState<any[]>([]);

  const formatDateTime = (dateVal?: any) => {
    if (!dateVal || dateVal === "" || dateVal === "0001-01-01T00:00:00Z" || dateVal === "-") {
      return "-";
    }

    const thaiMonths = [
      "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
      "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."
    ];

    const str = String(dateVal).trim();

    const slashMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s*(\d{2}:\d{2})?/);
    if (slashMatch) {
      const [, d, m, y, t] = slashMatch;
      const mIdx = parseInt(m, 10) - 1;
      return `${parseInt(d, 10)} ${thaiMonths[mIdx] || m} ${y}${t ? ` • ${t} น.` : ""}`;
    }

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
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return `${day} ${thaiMonths[mIdx]} ${thaiYear} • ${hours}:${minutes} น.`;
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
    async function fetchUserBookings() {
      setLoading(true);
      const token = localStorage.getItem("token");
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      try {
        let currentUserId = "";
        let currentUserEmail = "";
        let currentCustomerId = "";

        if (token) {
          try {
            const userRes = await axios.get("http://localhost:8080/api/v1/users/profile", { headers });
            const user = userRes.data?.data || userRes.data;
            if (user) {
              currentUserId = String(user.user_id || user.UserID || user.id || user.ID || "").trim();
              currentUserEmail = String(user.email || user.Email || "").toLowerCase().trim();
            }
          } catch (e) {
            console.warn("User Profile fetch error:", e);
          }
        }

        if (!currentUserId || !currentUserEmail) {
          try {
            const storedUser = localStorage.getItem("user") || localStorage.getItem("profile");
            if (storedUser) {
              const u = JSON.parse(storedUser);
              if (!currentUserId) currentUserId = String(u?.user_id || u?.UserID || u?.id || u?.ID || "").trim();
              if (!currentUserEmail) currentUserEmail = String(u?.email || u?.Email || "").toLowerCase().trim();
            }
          } catch (err) {}
        }

        let custList: any[] = [];
        const customerEndpoints = [
          "http://localhost:8080/api/v1/customers",
          "http://localhost:8080/api/customers",
        ];

        for (const ep of customerEndpoints) {
          try {
            const res = await axios.get(ep, { headers });
            custList = Array.isArray(res.data) ? res.data : res.data?.data || res.data?.customers || [];
            if (custList.length > 0) break;
          } catch (e) {}
        }

        const myCustRecord = custList.find((c: any) => {
          const uId = String(c.user_id || c.UserID || c.id || "").trim();
          const em = String(c.email || c.Email || "").toLowerCase().trim();
          return (currentUserId && uId === currentUserId) || (currentUserEmail && em === currentUserEmail);
        });

        if (myCustRecord) {
          currentCustomerId = String(myCustRecord.customer_id || myCustRecord.CustomerID || "").trim();
        }

        if (!currentCustomerId && currentUserId) {
          try {
            const singleCustRes = await axios.get(`http://localhost:8080/api/customers/by-user/${currentUserId}`, { headers });
            const c = singleCustRes.data?.customer || singleCustRes.data?.data || singleCustRes.data;
            if (c) currentCustomerId = String(c.customer_id || c.CustomerID || "").trim();
          } catch (e) {}
        }

        const [carsRes, modelsRes, locsRes, contractsRes, reqRes, appRes] = await Promise.allSettled([
          axios.get("http://localhost:8080/api/v1/cars", { headers }),
          axios.get("http://localhost:8080/api/v1/car-models", { headers }),
          axios.get("http://localhost:8080/api/v1/locations", { headers }),
          axios.get("http://localhost:8080/api/contracts", { headers }),
          axios.get("http://localhost:8080/api/booking-requests", { headers }),
          axios.get("http://localhost:8080/api/v1/approval-results", { headers }),
        ]);

        const carList = carsRes.status === "fulfilled" ? (carsRes.value.data?.data || carsRes.value.data || []) : [];
        const modelList = modelsRes.status === "fulfilled" ? (modelsRes.value.data?.data || modelsRes.value.data || []) : [];
        const locationList = locsRes.status === "fulfilled" ? (locsRes.value.data?.data || locsRes.value.data || []) : [];
        const contractList = contractsRes.status === "fulfilled" ? (contractsRes.value.data?.data || contractsRes.value.data?.contracts || contractsRes.value.data || []) : [];
        const allRequests = reqRes.status === "fulfilled" ? (reqRes.value.data?.data || reqRes.value.data || []) : [];
        const allApprovals = appRes.status === "fulfilled" ? (appRes.value.data?.data || appRes.value.data || []) : [];

        setRequestsList(allRequests);
        setApprovalsList(allApprovals);

        const bookingIdsSet = new Set<string>();
        
        contractList.forEach((item: any) => {
          const bookingObj = item.booking || item;
          const bId = String(item.booking_id || item.BookingID || bookingObj.booking_id || "").trim();
          const cCustId = String(item.customer_id || item.CustomerID || bookingObj.customer_id || "").trim();
          const cUserObj = bookingObj.customer?.user || item.customer?.user || {};
          const cUserId = String(cUserObj.user_id || cUserObj.UserID || cUserObj.id || "").trim();
          const cEmail = String(cUserObj.email || bookingObj.customer?.email || "").toLowerCase().trim();

          if (bId) {
            const isOwner = 
              (currentCustomerId && cCustId === currentCustomerId) ||
              (currentUserId && cUserId === currentUserId) ||
              (currentUserEmail && cEmail === currentUserEmail);

            if (isOwner) {
              bookingIdsSet.add(bId);
            }
          }
        });

        const validBookings = await Promise.all(
          Array.from(bookingIdsSet).map(async (bCode) => {
            try {
              const res = await axios.get(`http://localhost:8080/api/v1/bookings/${bCode}`, { headers });
              const data = res.data?.data || res.data;
              return { ...data, booking_id: data.booking_id || bCode };
            } catch (err) {
              return null;
            }
          })
        );

        const filteredValidBookings = validBookings.filter((b) => b !== null);

        const resolvedBookings = filteredValidBookings.map((merged: any) => {
          const bId = String(merged.booking_id || merged.BookingID || "").trim();
          const cleanBid = bId.replace(/^#/, "").toLowerCase();

          const relatedContract = contractList.find((c: any) => {
            const cBid = String(c.booking_id || c.BookingID || c.booking?.booking_id || "").trim().replace(/^#/, "").toLowerCase();
            return cBid === cleanBid;
          });

          const targetCarId = merged.car_id || merged.CarID || relatedContract?.car_id;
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

          return {
            ...merged,
            contractData: relatedContract || merged.rental_contract || {},
            carResolved: foundCar || merged.car || relatedContract?.car || {},
            modelResolved: foundModel || merged.car_model || foundCar?.car_model || relatedContract?.car?.car_model || {},
            pickupResolved: foundPickup || merged.pickup_location || {},
            returnResolved: foundReturn || merged.return_location || {},
          };
        });

        resolvedBookings.sort((a, b) => {
          const idA = String(a.booking_id || a.BookingID);
          const idB = String(b.booking_id || b.BookingID);
          return idB.localeCompare(idA);
        });

        setBookings(resolvedBookings);
      } catch (err) {
        console.error("Fetch user bookings failed:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchUserBookings();
  }, [navigate]);

  const handleGoToBookingSummary = (bookingItem: any) => {
    const targetId = bookingItem.booking_id || bookingItem.BookingID;
    navigate(`/booking-summary?booking_id=${targetId}`);
  };

  const getStatus = (b: any) => {
    return String(b.booking_status || b.status || "").toUpperCase().trim();
  };

  const getContractStatus = (booking: any) => {
    const c = booking.contractData || booking.rental_contract || {};
    return String(c.contract_status || c.ContractStatus || "").toLowerCase().trim();
  };

  const checkIsCompleted = (booking: any) => {
    const status = getContractStatus(booking);
    return ['complete', 'completed', 'เสร็จสิ้น'].includes(status);
  };

  const checkIsActive = (booking: any) => {
    const status = getContractStatus(booking);
    return ['active', 'ใช้งานอยู่'].includes(status);
  };

  const getBookingRequestState = (b: any) => {
    const bId = String(b.booking_id || b.BookingID || b.id || b.ID || "").trim().toUpperCase();
    if (!bId) return "NORMAL";

    const rawStatus = getStatus(b);

    if (
      rawStatus === "CANCELLED" ||
      rawStatus === "CANCEL_APPROVED" ||
      rawStatus === "ยกเลิก"
    ) {
      localStorage.removeItem(`cancel_pending_${bId}`);
      return "CANCELLED";
    }

    const extractSeq = (code: string) => {
      if (!code) return "";
      const parts = code.split("-");
      const tail = parts[parts.length - 1];
      const pureNum = tail.replace(/\D/g, "");
      return pureNum ? pureNum.replace(/^0+/, "") : tail;
    };

    const currentSeq = extractSeq(bId);

    const foundReq = requestsList.find((r: any) => {
      const reqBId = String(r.booking_id || r.BookingID || "").trim().toUpperCase();
      if (!reqBId) return false;

      const reqSeq = extractSeq(reqBId);
      const isExactMatch = reqBId === bId || (Boolean(currentSeq) && Boolean(reqSeq) && currentSeq === reqSeq);

      const type = String(r.request_type || r.RequestType || "").toLowerCase();
      const isCancel = type.includes("cancel") || type.includes("ยกเลิก");

      return isExactMatch && isCancel;
    });

    let isApproved = false;
    let isRejected = false;
    let hasRequest = Boolean(foundReq);

    if (foundReq) {
      const reqId = String(foundReq.request_id || foundReq.RequestID || foundReq.id || foundReq.ID || "").trim();
      const reqStatus = String(foundReq.approval_status || foundReq.ApprovalStatus || "").toLowerCase();

      const approvalRecord = reqId
        ? approvalsList.find((a: any) => {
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
        isApproved = true;
      } else if (
        approvalDecision.includes("reject") ||
        approvalDecision.includes("ปฏิเสธ") ||
        reqStatus.includes("reject") ||
        reqStatus.includes("ปฏิเสธ")
      ) {
        isRejected = true;
      }
    }

    if (isApproved) {
      localStorage.removeItem(`cancel_pending_${bId}`);
      return "CANCELLED";
    }

    if (isRejected || rawStatus.includes("REJECT") || rawStatus.includes("ปฏิเสธ")) {
      localStorage.removeItem(`cancel_pending_${bId}`);
      return "NORMAL";
    }

    const isMarked = Boolean(localStorage.getItem(`cancel_pending_${bId}`));
    if (
      (hasRequest && !isApproved && !isRejected) ||
      isMarked ||
      rawStatus === "CANCEL_PENDING" ||
      rawStatus === "WAITING_FOR_APPROVAL" ||
      rawStatus === "PENDING_CANCELLATION" ||
      rawStatus === "รออนุมัติยกเลิก"
    ) {
      return "PENDING_APPROVAL";
    }

    return "NORMAL";
  };

  const isPendingApprovalBooking = (b: any) => getBookingRequestState(b) === "PENDING_APPROVAL";
  const isCancelledBooking = (b: any) => getBookingRequestState(b) === "CANCELLED";

  const isSuccessfulBooking = (b: any) => {
    const rawBookingStatus = getStatus(b);
    if (rawBookingStatus === "COMPLETED" || rawBookingStatus === "COMPLETE" || checkIsCompleted(b)) return true;
    
    const reqState = getBookingRequestState(b);
    if (reqState === "CANCELLED" || reqState === "PENDING_APPROVAL") return false;
    return true;
  };

  const stats = useMemo(() => {
    const total = bookings.length;
    const completed = bookings.filter((b) => isSuccessfulBooking(b)).length;
    const pendingApprovals = bookings.filter((b) => isPendingApprovalBooking(b)).length;
    const cancelledCount = bookings.filter((b) => isCancelledBooking(b)).length;

    return { total, completed, pendingApprovals: pendingApprovals + cancelledCount };
  }, [bookings, requestsList, approvalsList]);

  const renderStatusBadge = (booking: any) => {
    const reqState = getBookingRequestState(booking);
    const rawBookingStatus = getStatus(booking);

    if (reqState === "CANCELLED") {
      return (
        <Chip
          icon={<CloseCircleFilled style={{ color: "#ef4444", fontSize: "13px" }} />}
          label="อนุมัติยกเลิกแล้ว"
          size="small"
          sx={{
            bgcolor: "#fef2f2",
            color: "#dc2626",
            fontWeight: 800,
            fontSize: "12px",
            borderRadius: "8px",
            px: 0.8,
            py: 1.6,
            border: "1px solid #fca5a5",
          }}
        />
      );
    }

    if (reqState === "PENDING_APPROVAL") {
      return (
        <Chip
          icon={<ClockCircleFilled style={{ color: "#d97706", fontSize: "13px" }} />}
          label="รอผู้จัดการสาขาพิจารณา"
          size="small"
          sx={{
            bgcolor: "#fffbeb",
            color: "#b45309",
            fontWeight: 800,
            fontSize: "12px",
            borderRadius: "8px",
            px: 0.8,
            py: 1.6,
            border: "1px solid #fde68a",
          }}
        />
      );
    }

    if (rawBookingStatus === "COMPLETED" || rawBookingStatus === "COMPLETE" || checkIsCompleted(booking)) {
      return (
        <Chip
          icon={<CheckCircleFilled style={{ color: "#059669", fontSize: "13px" }} />}
          label="เสร็จสิ้น"
          size="small"
          sx={{
            bgcolor: "#ecfdf5",
            color: "#059669",
            fontWeight: 800,
            fontSize: "12px",
            borderRadius: "8px",
            px: 0.8,
            py: 1.6,
            border: "1px solid #a7f3d0",
          }}
        />
      );
    }

    if (checkIsActive(booking)) {
      return (
        <Chip
          icon={<CarOutlined style={{ color: "#2563eb", fontSize: "13px" }} />}
          label="กำลังใช้รถอยู่"
          size="small"
          sx={{
            bgcolor: "#eff6ff",
            color: "#2563eb",
            fontWeight: 800,
            fontSize: "12px",
            borderRadius: "8px",
            px: 0.8,
            py: 1.6,
            border: "1px solid #bfdbfe",
          }}
        />
      );
    }

    return (
      <Chip
        icon={<CheckCircleFilled style={{ color: "#10b981", fontSize: "13px" }} />}
        label="จองสำเร็จ"
        size="small"
        sx={{
          bgcolor: "#ecfdf5",
          color: "#059669",
          fontWeight: 800,
          fontSize: "12px",
          borderRadius: "8px",
          px: 0.8,
          py: 1.6,
          border: "1px solid #a7f3d0",
        }}
      />
    );
  };

  const filteredBookings = bookings.filter((item) => {
    const reqState = getBookingRequestState(item);

    if (activeTab === "completed") {
      return isSuccessfulBooking(item);
    }
    if (activeTab === "cancelled") {
      return reqState === "CANCELLED" || reqState === "PENDING_APPROVAL";
    }
    return true;
  });

  return (
    <Box sx={{ backgroundColor: "#f8fafc", minHeight: "100vh", color: "#0f172a", pb: 12 }}>
      <Navbar />

      <Container maxWidth="lg" sx={{ py: 4, display: "flex", flexDirection: "column", gap: 3.5 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 2 }}>
          <Box>
            <Typography variant="caption" sx={{ color: "#dc2626", fontWeight: 800, letterSpacing: 1.5, textTransform: "uppercase" }}>
              RESERVATION PORTAL
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 900, color: "#0f172a", letterSpacing: "-0.5px", mt: 0.2 }}>
              ประวัติการจองของฉัน
            </Typography>
            <Typography variant="body2" sx={{ color: "#64748b", mt: 0.5 }}>
              ตรวจสอบกำหนดการเดินทาง จัดการเอกสารสัญญา และสถานะการชำระเงิน
            </Typography>
          </Box>
          <Button
            variant="contained"
            onClick={() => navigate("/")}
            sx={{
              backgroundColor: "#0f172a",
              color: "#ffffff",
              borderRadius: "12px",
              textTransform: "none",
              fontWeight: 700,
              fontSize: "14px",
              px: 3,
              py: 1.2,
              boxShadow: "0 4px 14px rgba(15, 23, 42, 0.15)",
              "&:hover": { backgroundColor: "#dc2626" },
            }}
          >
            + จองรถยนต์คันใหม่
          </Button>
        </Box>

        {/* Filter Tabs (ตัดแท็บรอชำระเงินออกแล้ว) */}
        <Box sx={{ display: "flex", gap: 1.2, overflowX: "auto", pb: 0.5 }}>
          {[
            { id: "all", label: `ทั้งหมด (${bookings.length})` },
            { id: "completed", label: `จองสำเร็จ (${stats.completed})` },
            { id: "cancelled", label: `ยกเลิก/คำร้อง (${stats.pendingApprovals})` },
          ].map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <Box
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                sx={{
                  px: 2.5,
                  py: 1,
                  borderRadius: "20px",
                  cursor: "pointer",
                  fontSize: "13.5px",
                  fontWeight: 700,
                  whiteSpace: "nowrap",
                  transition: "all 0.2s ease",
                  backgroundColor: isSelected ? "#0f172a" : "#ffffff",
                  color: isSelected ? "#ffffff" : "#64748b",
                  border: isSelected ? "1px solid #0f172a" : "1px solid #e2e8f0",
                  boxShadow: isSelected ? "0 4px 12px rgba(15, 23, 42, 0.12)" : "none",
                  "&:hover": {
                    borderColor: "#0f172a",
                    color: isSelected ? "#ffffff" : "#0f172a",
                  },
                }}
              >
                {tab.label}
              </Box>
            );
          })}
        </Box>

        {/* List of Bookings */}
        {loading ? (
          <Box sx={{ py: 14, textAlign: "center" }}>
            <CircularProgress size={40} sx={{ color: "#dc2626" }} />
            <Typography variant="body2" sx={{ color: "#64748b", mt: 2, fontWeight: 600 }}>
              กำลังโหลดข้อมูลการจอง...
            </Typography>
          </Box>
        ) : filteredBookings.length === 0 ? (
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
              ไม่พบประวัติรายการจอง
            </Typography>
            <Typography variant="body2" sx={{ color: "#64748b", mt: 0.5, mb: 3 }}>
              คุณยังไม่มีรายการจองรถยนต์ในหมวดหมู่นี้
            </Typography>
            <Button
              variant="contained"
              onClick={() => navigate("/")}
              sx={{
                bgcolor: "#dc2626",
                color: "#ffffff",
                borderRadius: "12px",
                textTransform: "none",
                fontWeight: 700,
                px: 3.5,
                py: 1.2,
                "&:hover": { bgcolor: "#b91c1c" },
              }}
            >
              ค้นหารถยนต์พร้อมใช้
            </Button>
          </Paper>
        ) : (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
            {filteredBookings.map((booking) => {
              const bookingCode = booking.booking_id || booking.BookingID;
              const carModel = booking.modelResolved || {};
              const car = booking.carResolved || {};

              const carTitle =
                carModel.name ||
                carModel.model_name ||
                carModel.car_model_name ||
                `${carModel.brand || ""} ${carModel.model || ""}`.trim() ||
                "รถยนต์ให้เช่า";

              const licensePlate =
                car.license_plate ||
                car.LicensePlate ||
                "-";

              const carImg =
                car.car_image ||
                carModel.car_image ||
                carModel.image ||
                "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&auto=format&fit=crop&q=80";

              const transmission = carModel.transmission || car.transmission || "Auto";
              const capacity = carModel.capacity || car.capacity || 5;

              const pickupData = booking.pickupResolved || booking.pickup_location || {};
              const returnData = booking.returnResolved || booking.return_location || {};

              const pickupName = pickupData.name || pickupData.location_name || "สาขาหลัก";
              const returnName = returnData.name || returnData.location_name || "สาขาหลัก";

              const startDateTime = booking.start_date_time || booking.start_date;
              const endDateTime = booking.end_date_time || booking.end_date;

              const startDateFormatted = formatDateTime(startDateTime);
              const endDateFormatted = formatDateTime(endDateTime);
              const days = calculateDays(startDateTime, endDateTime);

              const totalAmount = Number(booking.total_amount || booking.total_price || 0);

              return (
                <Paper
                  key={bookingCode}
                  elevation={0}
                  onClick={() => handleGoToBookingSummary(booking)}
                  sx={{
                    borderRadius: "20px",
                    border: "1px solid #e2e8f0",
                    bgcolor: "#ffffff",
                    overflow: "hidden",
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", md: "380px 1fr" },
                    transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                    boxShadow: "0 4px 16px rgba(0, 0, 0, 0.04)",
                    cursor: "pointer",
                    position: "relative",
                    "&:hover": {
                      boxShadow: "0 16px 36px rgba(15, 23, 42, 0.08)",
                      borderColor: "#dc2626",
                      transform: "translateY(-4px)",
                    },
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
                        transition: "transform 0.3s ease",
                        "&:hover": { transform: "scale(1.03)" },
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
                        boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
                        letterSpacing: 0.5,
                      }}
                    >
                      #{bookingCode}
                    </Box>
                  </Box>

                  <Box sx={{ p: { xs: 2.5, md: 3.5 }, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 2.5 }}>
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 1.5, flexWrap: "wrap" }}>
                      <Box>
                        <Typography variant="h5" sx={{ fontWeight: 900, color: "#0f172a", fontSize: "1.3rem", letterSpacing: "-0.3px" }}>
                          {carTitle}
                        </Typography>
                        <Typography variant="caption" sx={{ color: "#64748b", fontWeight: 600, display: "block", mt: 0.3 }}>
                          ทะเบียนรถ: <span style={{ color: "#0f172a", fontWeight: 700 }}>{licensePlate}</span> • ความจุ: {capacity} ที่นั่ง • ระบบเกียร์: {transmission}
                        </Typography>
                      </Box>
                      {renderStatusBadge(booking)}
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
                      <Box sx={{ display: "flex", flexDirection: "column", gap: 0.4 }}>
                        <Typography sx={{ fontSize: "11px", fontWeight: 800, color: "#0284c7", display: "flex", alignItems: "center", gap: 0.6 }}>
                          <EnvironmentOutlined /> สถานที่รับรถ
                        </Typography>
                        <Typography sx={{ fontWeight: 800, fontSize: "14px", color: "#0f172a" }}>
                          {pickupName}
                        </Typography>
                        <Typography sx={{ fontSize: "12px", color: "#64748b", fontWeight: 600, display: "flex", alignItems: "center", gap: 0.5 }}>
                          <CalendarOutlined style={{ fontSize: 11 }} /> {startDateFormatted}
                        </Typography>
                      </Box>

                      <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 0.3, px: 1 }}>
                        <Chip
                          label={`${days} วัน`}
                          size="small"
                          sx={{
                            bgcolor: "#ffffff",
                            color: "#0f172a",
                            fontWeight: 800,
                            fontSize: "11px",
                            border: "1px solid #e2e8f0",
                            height: "22px",
                          }}
                        />
                        <ArrowRightOutlined style={{ color: "#dc2626", fontSize: 14 }} />
                      </Box>

                      <Box sx={{ display: "flex", flexDirection: "column", gap: 0.4 }}>
                        <Typography sx={{ fontSize: "11px", fontWeight: 800, color: "#e11d48", display: "flex", alignItems: "center", gap: 0.6 }}>
                          <EnvironmentOutlined /> สถานที่คืนรถ
                        </Typography>
                        <Typography sx={{ fontWeight: 800, fontSize: "14px", color: "#0f172a" }}>
                          {returnName}
                        </Typography>
                        <Typography sx={{ fontSize: "12px", color: "#64748b", fontWeight: 600, display: "flex", alignItems: "center", gap: 0.5 }}>
                          <CalendarOutlined style={{ fontSize: 11 }} /> {endDateFormatted}
                        </Typography>
                      </Box>
                    </Box>

                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #f1f5f9", pt: 2, flexWrap: "wrap", gap: 1.5 }}>
                      <Box>
                        <Typography variant="caption" sx={{ color: "#64748b", fontWeight: 600, display: "block" }}>
                          ยอดรวมสุทธิ ({days} วัน)
                        </Typography>
                        <Typography variant="h5" sx={{ fontWeight: 900, color: "#dc2626", letterSpacing: "-0.5px" }}>
                          ฿{totalAmount.toLocaleString()}
                        </Typography>
                      </Box>

                      <Box sx={{ display: "flex", gap: 1.5, alignItems: "center" }}>
                        <Button
                          variant="contained"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleGoToBookingSummary(booking);
                          }}
                          endIcon={<ArrowRightOutlined />}
                          sx={{
                            bgcolor: "#0f172a",
                            color: "#ffffff",
                            borderRadius: "12px",
                            textTransform: "none",
                            fontWeight: 700,
                            fontSize: "13.5px",
                            px: 2.8,
                            py: 1,
                            boxShadow: "0 4px 12px rgba(15, 23, 42, 0.15)",
                            "&:hover": { bgcolor: "#dc2626" },
                          }}
                        >
                          ดูสรุปการจอง (BookingSummary)
                        </Button>
                      </Box>
                    </Box>
                  </Box>
                </Paper>
              );
            })}
          </Box>
        )}
      </Container>
    </Box>
  );
}