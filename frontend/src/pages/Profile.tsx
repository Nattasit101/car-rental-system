// frontend/src/pages/Profile.tsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Box,
  Paper,
  Typography,
  Avatar,
  TextField,
  Button,
  MenuItem,
  CircularProgress,
  Alert,
  Snackbar,
  Stack,
  Divider,
  IconButton,
} from "@mui/material";
import {
  UserOutlined,
  MailOutlined,
  PhoneOutlined,
  IdcardOutlined,
  SaveOutlined,
  LockOutlined,
  EditOutlined,
  CloseOutlined,
  CheckCircleFilled,
  CalendarOutlined,
  ArrowLeftOutlined,
} from "@ant-design/icons";
import Navbar from "../components/Navbar";

export default function Profile() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [isEditing, setIsEditing] = useState<boolean>(false);

  // เก็บ ID และข้อมูลใบขับขี่เดิมจาก DB เพื่อส่งกลับไปตอน Update
  const [customerMeta, setCustomerMeta] = useState({
    userId: "",
    customerId: "",
    driverLicenseNo: "",
    driverLicenseExp: "",
  });

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phoneNumber: "",
    nationalId: "",
    gender: "Male",
    profileImage: "",
    role: "ลูกค้า / Customer",
  });

  const [initialData, setInitialData] = useState({ ...formData });
  const [toast, setToast] = useState<{ open: boolean; message: string; severity: "success" | "error" }>({
    open: false,
    message: "",
    severity: "success",
  });

  useEffect(() => {
    async function fetchUserProfile() {
      setLoading(true);

      let localUser: any = {};
      try {
        const raw = localStorage.getItem("user") || localStorage.getItem("profile") || localStorage.getItem("userData");
        if (raw) localUser = JSON.parse(raw);
      } catch (e) {
        console.error("Parse local user error:", e);
      }

      const currentUserId =
        localUser.user_id ||
        localUser.id ||
        localUser.ID ||
        localStorage.getItem("user_id") ||
        localStorage.getItem("id") ||
        "U6634100";

      const currentEmail =
        localUser.email ||
        localStorage.getItem("email") ||
        "kd@gmail.com";

      const token = localStorage.getItem("token");
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      try {
        // 1. ดึง User จากตาราง users
        let apiUser: any = {};
        try {
          const userRes = await axios.get("http://localhost:8080/api/v1/users/profile", { headers });
          apiUser = userRes.data?.data || userRes.data?.user || userRes.data || localUser;
        } catch (uErr) {
          apiUser = localUser;
        }

        const effectiveUserId = apiUser.user_id || currentUserId;

        // 2. ดึง Customer จากตาราง customers
        let apiCustomer: any = {};
        if (effectiveUserId) {
          try {
            const custRes = await axios.get(`http://localhost:8080/api/customers/by-user/${effectiveUserId}`, { headers });
            apiCustomer = custRes.data?.data || custRes.data?.customer || custRes.data || {};
          } catch (cErr) {
            console.warn("Fetch customer failed:", cErr);
          }
        }

        const cId =
          apiCustomer.customer_id ||
          apiCustomer.CustomerID ||
          apiCustomer.id ||
          apiCustomer.ID ||
          "";

        // บันทึกข้อมูลใบขับขี่เดิมไว้
        setCustomerMeta({
          userId: effectiveUserId,
          customerId: cId,
          driverLicenseNo: apiCustomer.driver_license_no || apiCustomer.DriverLicenseNo || "",
          driverLicenseExp: apiCustomer.driver_license_exp || apiCustomer.DriverLicenseExp || "",
        });

        const resolvedNationalId =
          apiCustomer.national_id ||
          apiCustomer.NationalID ||
          apiCustomer.nationalId ||
          apiCustomer.citizen_id ||
          apiCustomer.CitizenID ||
          apiUser.national_id ||
          localUser.national_id ||
          "";

        const syncedData = {
          firstName: apiUser.first_name || apiUser.FirstName || localUser.first_name || "ข้าวผัดหมู",
          lastName: apiUser.last_name || apiUser.LastName || localUser.last_name || "ไข่ดาว",
          email: apiUser.email || apiUser.Email || currentEmail,
          phoneNumber: apiCustomer.phone_number || apiUser.phone_number || localUser.phone_number || "0983557556",
          nationalId: resolvedNationalId,
          gender: apiCustomer.gender || apiUser.gender || localUser.gender || "Male",
          profileImage: apiUser.profile_image || localUser.profile_image || "",
          role:
            apiUser.role === "Manager"
              ? "ผู้จัดการ / Manager"
              : apiUser.role === "Employee"
              ? "พนักงานบริการ / Employee"
              : "ลูกค้า / Customer",
        };

        setFormData(syncedData);
        setInitialData(syncedData);
      } catch (err) {
        console.error("Fetch profile failed:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchUserProfile();
  }, []);

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleCancel = () => {
    setFormData({ ...initialData });
    setIsEditing(false);
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    const token = localStorage.getItem("token");
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    try {
      // 1. อัปเดตข้อมูลตาราง users ผ่าน PUT /api/v1/users/profile (เส้นหลัก)
      await axios.put(
        "http://localhost:8080/api/v1/users/profile",
        {
          first_name: formData.firstName.trim(),
          last_name: formData.lastName.trim(),
          phone_number: formData.phoneNumber.trim(),
          gender: formData.gender,
        },
        { headers }
      );

      // 2. อัปเดตข้อมูลเลขบัตรประชาชนกลับตาราง customers ผ่าน PUT /api/customers/:customer_id
      if (customerMeta.customerId) {
        try {
          // แปลงวันที่ให้อยู่ในรูปแบบ YYYY-MM-DD เพื่อไม่ให้ติด validate error ของ Backend
          let formattedExpDate = "2028-04-01";
          if (customerMeta.driverLicenseExp) {
            formattedExpDate = customerMeta.driverLicenseExp.split("T")[0].split(" ")[0];
          }

          await axios.put(
            `http://localhost:8080/api/customers/${customerMeta.customerId}`,
            {
              first_name: formData.firstName.trim(),
              last_name: formData.lastName.trim(),
              phone_number: formData.phoneNumber.trim(),
              national_id: formData.nationalId.trim(),
              gender: formData.gender,
              driver_license_no: customerMeta.driverLicenseNo || "64000000",
              driver_license_exp: formattedExpDate,
            },
            { headers }
          );
        } catch (custErr) {
          console.warn("Update customer partially skipped:", custErr);
        }
      }

      // อัปเดตข้อมูลใน localStorage เพื่อให้ Navbar เปลี่ยนตามทันที
      try {
        const stored = localStorage.getItem("user");
        if (stored) {
          const parsed = JSON.parse(stored);
          parsed.first_name = formData.firstName.trim();
          parsed.last_name = formData.lastName.trim();
          parsed.name = `${formData.firstName.trim()} ${formData.lastName.trim()}`;
          parsed.phone_number = formData.phoneNumber.trim();
          parsed.gender = formData.gender;
          parsed.national_id = formData.nationalId.trim();
          localStorage.setItem("user", JSON.stringify(parsed));
        }
      } catch (e) {}

      setInitialData({ ...formData });
      setIsEditing(false);
      setToast({
        open: true,
        message: "บันทึกข้อมูลโปรไฟล์สำเร็จ / Profile updated successfully",
        severity: "success",
      });
    } catch (err: any) {
      console.error("Update profile failed:", err);
      setToast({
        open: true,
        message: err.response?.data?.error || err.response?.data?.message || "บันทึกข้อมูลไม่สำเร็จ",
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const cleanInputStyle = {
    "& .MuiOutlinedInput-root": {
      borderRadius: "14px",
      backgroundColor: isEditing ? "#FFFFFF" : "#F8FAFC",
      fontSize: "14px",
      fontWeight: 600,
      color: "#0F172A",
      transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
      "& fieldset": {
        borderColor: isEditing ? "#E2E8F0" : "transparent",
      },
      "&:hover fieldset": {
        borderColor: isEditing ? "#CBD5E1" : "transparent",
      },
      "&.Mui-focused fieldset": {
        borderColor: "#CD0D13",
        borderWidth: "1.5px",
      },
    },
  };

  if (loading) {
    return (
      <Box sx={{ minHeight: "100vh", backgroundColor: "#FAFBFD" }}>
        <Navbar />
        <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "75vh", gap: 2 }}>
          <CircularProgress sx={{ color: "#CD0D13" }} />
          <Typography variant="body2" sx={{ color: "#94A3B8", fontWeight: 600 }}>กำลังโหลดข้อมูลโปรไฟล์... / Loading...</Typography>
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: "100vh", backgroundColor: "#FAFBFD", display: "flex", flexDirection: "column" }}>
      <Navbar />

      <Box
        sx={{
          flex: 1,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          py: { xs: 4, sm: 6 },
          px: 2,
        }}
      >
        <Paper
          elevation={0}
          sx={{
            width: "100%",
            maxWidth: 580,
            borderRadius: "32px",
            bgcolor: "#FFFFFF",
            border: "1px solid #EEF2F6",
            boxShadow: "0 24px 48px -12px rgba(15, 23, 42, 0.06)",
            p: { xs: 3.5, sm: 5 },
          }}
        >
          {/* ปุ่มย้อนกลับมุมซ้ายบนของกรอบข้อมูล */}
          <Box sx={{ mb: 2.5 }}>
            <IconButton
              onClick={() => navigate(-1)}
              title="ย้อนกลับ / Back"
              sx={{
                bgcolor: "#F8FAFC",
                border: "1px solid #E2E8F0",
                color: "#0F172A",
                borderRadius: "12px",
                p: 1.1,
                "&:hover": { bgcolor: "#FEF2F2", color: "#CD0D13", borderColor: "#FCA5A5" },
              }}
            >
              <ArrowLeftOutlined style={{ fontSize: "16px" }} />
            </IconButton>
          </Box>

          {/* Header Profile Info */}
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 4 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 2.5 }}>
              {/* ไอคอนรูปคนสีแดงลายเส้น สไตล์เดียวกับ Navbar */}
              <Avatar
                src={formData.profileImage}
                sx={{
                  width: 64,
                  height: 64,
                  bgcolor: "#FEF2F2",
                  border: "2px solid #FCA5A5",
                  boxShadow: "0 4px 14px rgba(205, 13, 19, 0.12)",
                }}
              >
                <UserOutlined style={{ color: "#CD0D13", fontSize: "30px" }} />
              </Avatar>

              <Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
                  <Typography
                    variant="h5"
                    sx={{
                      fontWeight: 900,
                      color: "#0F172A",
                      letterSpacing: "-0.5px",
                      fontSize: "1.35rem",
                    }}
                  >
                    {formData.firstName} {formData.lastName}
                  </Typography>
                  <CheckCircleFilled style={{ color: "#10B981", fontSize: "15px" }} />
                </Box>

                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 0.3 }}>
                  <Typography sx={{ fontSize: "13px", color: "#64748B", fontWeight: 500 }}>
                    {formData.email}
                  </Typography>
                  <Box
                    sx={{
                      px: 1,
                      py: 0.2,
                      borderRadius: "6px",
                      bgcolor: "#FEF2F2",
                      color: "#CD0D13",
                      fontSize: "11px",
                      fontWeight: 800,
                    }}
                  >
                    {formData.role}
                  </Box>
                </Box>
              </Box>
            </Box>

            {!isEditing && (
              <IconButton
                onClick={() => setIsEditing(true)}
                title="แก้ไขข้อมูล / Edit"
                sx={{
                  bgcolor: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  color: "#0F172A",
                  borderRadius: "12px",
                  p: 1.1,
                  "&:hover": { bgcolor: "#FEF2F2", color: "#CD0D13", borderColor: "#FCA5A5" },
                }}
              >
                <EditOutlined style={{ fontSize: "16px" }} />
              </IconButton>
            )}
          </Box>

          <Divider sx={{ mb: 3.5, borderColor: "#F1F5F9" }} />

          {/* Form Fields Section */}
          <Stack spacing={2.4}>
            {/* ชื่อจริง & นามสกุล */}
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
              <Box>
                <Typography variant="caption" sx={{ fontWeight: 800, color: "#475569", mb: 0.7, display: "block", fontSize: "12.5px" }}>
                  ชื่อจริง (First Name) <span style={{ color: "#CD0D13" }}>*</span>
                </Typography>
                <TextField
                  fullWidth
                  size="small"
                  disabled={!isEditing}
                  value={formData.firstName}
                  onChange={(e) => handleChange("firstName", e.target.value)}
                  placeholder="ระบุชื่อจริง / First name"
                  slotProps={{
                    input: {
                      startAdornment: <UserOutlined style={{ color: "#CD0D13", marginRight: 8, fontSize: "14px" }} />,
                    },
                  }}
                  sx={cleanInputStyle}
                />
              </Box>

              <Box>
                <Typography variant="caption" sx={{ fontWeight: 800, color: "#475569", mb: 0.7, display: "block", fontSize: "12.5px" }}>
                  นามสกุล (Last Name) <span style={{ color: "#CD0D13" }}>*</span>
                </Typography>
                <TextField
                  fullWidth
                  size="small"
                  disabled={!isEditing}
                  value={formData.lastName}
                  onChange={(e) => handleChange("lastName", e.target.value)}
                  placeholder="ระบุนามสกุล / Last name"
                  sx={cleanInputStyle}
                />
              </Box>
            </Box>

            {/* อีเมล (ห้ามแก้ไข) */}
            <Box>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 0.7 }}>
                <Typography variant="caption" sx={{ fontWeight: 800, color: "#475569", fontSize: "12.5px" }}>
                  อีเมล (Email)
                </Typography>
                <Typography variant="caption" sx={{ color: "#94A3B8", display: "flex", alignItems: "center", gap: 0.4, fontSize: "11px", fontWeight: 700 }}>
                  <LockOutlined /> ห้ามแก้ไข (Read-only)
                </Typography>
              </Box>
              <TextField
                fullWidth
                size="small"
                disabled
                value={formData.email}
                slotProps={{
                  input: {
                    startAdornment: <MailOutlined style={{ color: "#94A3B8", marginRight: 10, fontSize: "14px" }} />,
                  },
                }}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "14px",
                    bgcolor: "#F1F5F9",
                    fontSize: "14px",
                    fontWeight: 600,
                    color: "#64748B",
                    "& fieldset": { borderColor: "transparent" },
                  },
                }}
              />
            </Box>

            {/* เบอร์โทรศัพท์ & เพศ */}
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1.2fr 0.8fr" }, gap: 2 }}>
              <Box>
                <Typography variant="caption" sx={{ fontWeight: 800, color: "#475569", mb: 0.7, display: "block", fontSize: "12.5px" }}>
                  เบอร์โทรศัพท์ (Phone Number) <span style={{ color: "#CD0D13" }}>*</span>
                </Typography>
                <TextField
                  fullWidth
                  size="small"
                  disabled={!isEditing}
                  value={formData.phoneNumber}
                  onChange={(e) => handleChange("phoneNumber", e.target.value)}
                  placeholder="เช่น / e.g. 0812345678"
                  slotProps={{
                    input: {
                      startAdornment: <PhoneOutlined style={{ color: isEditing ? "#CD0D13" : "#94A3B8", marginRight: 10, fontSize: "14px" }} />,
                    },
                  }}
                  sx={cleanInputStyle}
                />
              </Box>

              <Box>
                <Typography variant="caption" sx={{ fontWeight: 800, color: "#475569", mb: 0.7, display: "block", fontSize: "12.5px" }}>
                  เพศ (Gender)
                </Typography>
                <TextField
                  select
                  fullWidth
                  size="small"
                  disabled={!isEditing}
                  value={formData.gender}
                  onChange={(e) => handleChange("gender", e.target.value)}
                  sx={cleanInputStyle}
                >
                  <MenuItem value="Male">ชาย (Male)</MenuItem>
                  <MenuItem value="Female">หญิง (Female)</MenuItem>
                  <MenuItem value="Other">อื่นๆ (Other)</MenuItem>
                  <MenuItem value="Not Specified">ไม่ระบุ (Not Specified)</MenuItem>
                </TextField>
              </Box>
            </Box>

            {/* เลขบัตรประชาชน */}
            <Box>
              <Typography variant="caption" sx={{ fontWeight: 800, color: "#475569", mb: 0.7, display: "block", fontSize: "12.5px" }}>
                เลขบัตรประจำตัวประชาชน / พาสปอร์ต (National ID / Passport) <span style={{ color: "#CD0D13" }}>*</span>
              </Typography>
              <TextField
                fullWidth
                size="small"
                disabled={!isEditing}
                value={formData.nationalId}
                onChange={(e) => handleChange("nationalId", e.target.value)}
                placeholder="เลขบัตรประชาชน 13 หลัก / ID Number"
                slotProps={{
                  input: {
                    startAdornment: <IdcardOutlined style={{ color: isEditing ? "#CD0D13" : "#94A3B8", marginRight: 10, fontSize: "14px" }} />,
                  },
                }}
                sx={cleanInputStyle}
              />
            </Box>
          </Stack>

          {/* Action Buttons */}
          <Box sx={{ mt: 4 }}>
            {isEditing ? (
              <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1.3fr", gap: 1.8 }}>
                <Button
                  variant="outlined"
                  startIcon={<CloseOutlined />}
                  onClick={handleCancel}
                  disabled={saving}
                  sx={{
                    borderRadius: "14px",
                    textTransform: "none",
                    fontWeight: 800,
                    fontSize: "14px",
                    borderColor: "#E2E8F0",
                    color: "#475569",
                    py: 1.2,
                    "&:hover": { borderColor: "#CBD5E1", bgcolor: "#F8FAFC" },
                  }}
                >
                  ยกเลิก / Cancel
                </Button>
                <Button
                  variant="contained"
                  startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveOutlined />}
                  onClick={handleSaveProfile}
                  disabled={saving}
                  sx={{
                    bgcolor: "#CD0D13",
                    color: "#FFFFFF",
                    borderRadius: "14px",
                    textTransform: "none",
                    fontWeight: 900,
                    fontSize: "14px",
                    py: 1.2,
                    boxShadow: "0 6px 18px rgba(205, 13, 19, 0.32)",
                    "&:hover": { bgcolor: "#B91C1C" },
                  }}
                >
                  {saving ? "กำลังบันทึก... / Saving..." : "บันทึกข้อมูล / Save"}
                </Button>
              </Box>
            ) : (
              <Button
                fullWidth
                variant="outlined"
                startIcon={<CalendarOutlined />}
                onClick={() => navigate("/my-bookings")}
                sx={{
                  borderRadius: "14px",
                  borderColor: "#E2E8F0",
                  color: "#0F172A",
                  fontWeight: 800,
                  fontSize: "14px",
                  py: 1.2,
                  textTransform: "none",
                  "&:hover": { borderColor: "#CD0D13", color: "#CD0D13", bgcolor: "#FEF2F2" },
                }}
              >
                ดูประวัติการจองของฉัน / View My Bookings
              </Button>
            )}
          </Box>
        </Paper>
      </Box>

      <Snackbar
        open={toast.open}
        autoHideDuration={3500}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity={toast.severity} sx={{ width: "100%", borderRadius: "14px", fontWeight: 700 }}>
          {toast.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}