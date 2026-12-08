import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { 
    Box, Typography, Button, Container, Paper, TextField, InputAdornment, 
    FormControl, CircularProgress, IconButton, Dialog, DialogTitle, 
    DialogContent, DialogActions, Radio, MenuItem 
} from "@mui/material";
import { 
    UserOutlined, SettingOutlined, CheckOutlined, ArrowRightOutlined, 
    WarningOutlined, EditOutlined, ArrowLeftOutlined, IdcardOutlined, 
    GlobalOutlined, UploadOutlined 
} from "@ant-design/icons";
import { fetchCarById } from "../services/https/Car";
import Navbar from "../components/Navbar";
interface LocationItem {
    ID: number;
    name: string;
}
export default function Booking() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const carId = searchParams.get("car_id") || sessionStorage.getItem("booking_car_id");
    const pickupId = searchParams.get("pickup_id") || sessionStorage.getItem("booking_pickup_id");
    const returnId = searchParams.get("return_id") || sessionStorage.getItem("booking_return_id");
    const startStr = searchParams.get("start") || sessionStorage.getItem("booking_start");
    const endStr = searchParams.get("end") || sessionStorage.getItem("booking_end");

    const [car, setCar] = useState<any | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [locations, setLocations] = useState<LocationItem[]>([]);
    const [customerId, setCustomerId] = useState("");
    const [availablePromotions, setAvailablePromotions] = useState<any[]>([]);
    const [appliedPromotion, setAppliedPromotion] = useState<any | null>(null);

    const [promotionDialogOpen, setPromotionDialogOpen] = useState(false);
    const [selectedPromotion, setSelectedPromotion] = useState<any | null>(null);

    type BookingQuote = {
        pricing_policy_id?: string | null;
        rental_rate: number;
        rental_days: number;
        base_rental_amount: number;
        rental_discount_rate: number;
        rental_discount_amount: number;
        final_rental_amount: number;
        deposit_rate: number;
        base_deposit_amount: number;
        deposit_discount_rate: number;
        deposit_discount_amount: number;
        final_deposit_amount: number;
    };

    const [quote, setQuote] = useState<BookingQuote | null>(null);
    const [quoteLoading, setQuoteLoading] = useState(false);
    const [quoteError, setQuoteError] = useState("");


    const handleOpenPromotionDialog = () => {
        setSelectedPromotion(appliedPromotion);
        setPromotionDialogOpen(true);
    };

    const handleClosePromotionDialog = () => {
        setPromotionDialogOpen(false);
    };

    const handleConfirmPromotion = () => {
        setAppliedPromotion(selectedPromotion);
        setPromotionDialogOpen(false);
    };
    const [formData, setFormData] = useState({
        email: "",
        firstName: "",
        phone: "",
        licenseType: "thai",
        driverLicense: "",
        driverLicenseExpiry: "",
        driverLicenseIssue: "",
        licenseDuration: "ส่วนบุคคล (5 ปี)",
        nationalId: "",
        passportNo: "",
    });
    const [licenseFile, setLicenseFile] = useState<File | null>(null);
    const [licenseFileName, setLicenseFileName] = useState<string>("");
    const [licensePreview, setLicensePreview] = useState<string | null>(null);
    const handleLicenseFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setLicenseFile(file);
            setLicenseFileName(file.name);
            setLicensePreview(URL.createObjectURL(file));
            setFormData((prev) => ({
                ...prev,
                driverLicense: "64000000",
                driverLicenseIssue: "2021-04-01",
                driverLicenseExpiry: "2028-04-01",
                licenseDuration: "ส่วนบุคคล (5 ปี)",
            }));
        }
    };
    const formatDisplayDateTime = (dateTimeStr?: string | null) => {
        if (!dateTimeStr)
            return "-";
        const date = new Date(dateTimeStr);
        if (isNaN(date.getTime())) return dateTimeStr;
        return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
    };
    const getLocationName = (id?: string | null) => {
        if (!id) return "-";
        const found = locations.find((loc) => String(loc.ID) === String(id));
        return found ? found.name : `สาขา ID: ${id}`;
    };
    const calculateDays = (start?: string | null, end?: string | null) => {
        if (!start || !end) return 1;
        const startDate = new Date(start);
        const endDate = new Date(end);
        const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays > 0 ? diffDays : 1;
    };
    const calculatedDays = calculateDays(startStr, endStr);
    useEffect(() => {
        axios.get("http://localhost:8080/api/locations")
            .then((res) => {
                const resultData = Array.isArray(res.data) ? res.data : res.data.data || res.data.locations || [];
                setLocations(Array.isArray(resultData) ? resultData : []);
            })
            .catch((err) => console.error("Error fetching locations:", err));
    }, []);

    useEffect(() => {
        async function loadCarData() {
            if (!carId) { setLoading(false); return; }
            setLoading(true);
            try {
                const response: any = await fetchCarById(carId);
                setCar(response?.data || response);
            } catch (err) {
                console.error("Failed to fetch car detail", err);
            } finally {
                setLoading(false);
            }
        }
        loadCarData();
    }, [carId]);

    useEffect(() => {
        const token = localStorage.getItem("token");
        if (!token) return;

        axios.get("http://localhost:8080/api/v1/users/profile", { headers: { Authorization: `Bearer ${token}` } })
        .then((res) => {
            const profile = res.data.data || res.data;
            if (!profile?.customer) return;
            
            const cId = profile.customer.customer_id || "";
            setCustomerId(cId);

            setFormData((prev) => ({
                ...prev,
                firstName: `${profile.user.first_name || ""} ${profile.user.last_name || ""}`.trim(),
                phone: profile.user.phone_number || "",
                email: profile.user.email || "",
                nationalId: profile.customer.national_id || "",
            }));

            if (cId) {
                axios.get(`http://localhost:8080/api/driving-licenses/customer/${cId}`)
                    .then((licenseRes) => {
                        if (licenseRes.data.success && licenseRes.data.data) {
                            const lic = licenseRes.data.data;
                            const dbCategory = lic.license_category ? lic.license_category.trim().toLowerCase() : "thai";

                            if (dbCategory === formData.licenseType) {
                                setFormData((prev) => ({
                                    ...prev,
                                    driverLicense: lic.license_number || "",
                                    driverLicenseExpiry: lic.expiry_date ? lic.expiry_date.slice(0, 10) : "",
                                    driverLicenseIssue: lic.issue_date ? lic.issue_date.slice(0, 10) : "",
                                    licenseDuration: lic.license_type || "ส่วนบุคคล (5 ปี)",
                                }));
                                if (lic.document_file_path) {
                                    setLicensePreview(lic.document_file_path);
                                    setLicenseFileName("ใบขับขี่เดิมในระบบ.png");
                                }
                            } else {
                                setFormData((prev) => ({
                                    ...prev,
                                    driverLicense: "",
                                    driverLicenseExpiry: "",
                                    driverLicenseIssue: "",
                                    licenseDuration: "ส่วนบุคคล (5 ปี)",
                                    passportNo: "",
                                }));
                                setLicensePreview(null);
                                setLicenseFileName("");
                                setLicenseFile(null);
                            }
                        }
                    })
                    .catch(() => {
                        setFormData((prev) => ({ ...prev, driverLicense: "", driverLicenseExpiry: "", driverLicenseIssue: "", passportNo: "" }));
                        setLicensePreview(null);
                        setLicenseFileName("");
                        setLicenseFile(null);
                    });
            }
        })
        .catch((err) => console.error("โหลดข้อมูล profile ไม่สำเร็จ:", err));
    }, [formData.licenseType]);

    const brand = car?.car_model?.brand || car?.CarModel?.Brand || car?.brand || car?.Brand || "";
    const modelName = car?.car_model?.model_name || car?.CarModel?.ModelName || car?.model_name || car?.ModelName || car?.name || "";
    const carFullName = `${brand} ${modelName}`.trim() || (loading ? "กำลังโหลด..." : "ไม่พบข้อมูลรถยนต์");
    const imageUrl = car?.car_image || car?.CarImage || car?.image_url || car?.ImageURL || car?.image || "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=1000&auto=format&fit=crop&q=80";
    const seats = car?.car_model?.capacity || car?.car_model?.Capacity || car?.seats || car?.Seats || 5;
    const transmission = car?.transmission || car?.Transmission || "A";

    const returnFee = pickupId !== returnId && returnId ? 500 : 0;
    
    // Values from Quote SSOT
    const dailyRate = quote?.rental_rate ?? 0;
    const bookingDays = quote?.rental_days ?? calculatedDays;
    const rentalFee = quote?.base_rental_amount ?? 0;
    const rentalDiscountRate = quote?.rental_discount_rate ?? 0;
    const rentalDiscountAmount = quote?.rental_discount_amount ?? 0;
    const discountedRentalFee = quote?.final_rental_amount ?? 0;
    const totalAmount = discountedRentalFee + returnFee;
    
    const depositRate = quote?.deposit_rate ?? 0;
    const baseDepositAmount = quote?.base_deposit_amount ?? 0;
    const depositDiscountRate = quote?.deposit_discount_rate ?? 0;
    const depositDiscountAmount = quote?.deposit_discount_amount ?? 0;
    const finalDepositAmount = quote?.final_deposit_amount ?? 0;

    const carModelId = car?.car_model?.car_model_id || car?.CarModel?.CarModelID || car?.car_model_id || car?.CarModelID || "";

    useEffect(() => {
        const selectedCarId = car?.id || car?.ID || car?.CarID || carId;
        if (!selectedCarId || !startStr || !endStr) return;
        setQuoteLoading(true);
        setQuoteError("");
        
        axios.post("http://localhost:8080/api/v1/bookings/quote", {
            car_id: selectedCarId,
            start_date_time: startStr,
            end_date_time: endStr,
            promotion_id: appliedPromotion?.promotion_id || null,
            customer_id: customerId || null
        })
        .then((res) => {
            if (res.data.success) {
                setQuote(res.data.quote);
            } else {
                setQuote(null);
                setQuoteError("ไม่สามารถคำนวณราคาได้ กรุณาลองใหม่");
            }
        })
        .catch((err) => {
            console.error("Error fetching quote:", err);
            setQuote(null);
            setQuoteError("ไม่สามารถคำนวณราคาได้ กรุณาลองใหม่");
        })
        .finally(() => {
            setQuoteLoading(false);
        });
    }, [car, carId, startStr, endStr, appliedPromotion, customerId]);

    useEffect(() => {
        if (!customerId || !carModelId || !startStr) return;
        axios.get("http://localhost:8080/api/promotions/available", {
            params: { customer_id: customerId, car_model_id: carModelId, booking_date: startStr.slice(0, 10) },
        })
        .then((res) => setAvailablePromotions(res.data.promotions || []))
        .catch(() => setAvailablePromotions([]));
    }, [customerId, carModelId, startStr]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type, checked, } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox"
                ? checked
                : value,
        }));
    };


    const getMinimumLicenseExpiryDate = () => {
        if (!endStr) return null;
        const returnDate = new Date(endStr);
        if (isNaN(returnDate.getTime())) return null;
        returnDate.setDate(returnDate.getDate() + 1);
        returnDate.setHours(0, 0, 0, 0);
        return returnDate;
    };

    const formatDateOnly = (date: Date | null) => {
        if (!date) return "-";
        return date.toLocaleDateString("th-TH", { day: "2-digit", month: "2-digit", year: "numeric" });
    };

    const isLicenseExpired = () => {
        if (!formData.driverLicenseExpiry) return false;
        const expiryDate = new Date(`${formData.driverLicenseExpiry}T00:00:00`);
        const minimumDate = getMinimumLicenseExpiryDate();
        if (!minimumDate || isNaN(expiryDate.getTime())) return false;
        return expiryDate < minimumDate;
    };
    const isFormValid = () => {
        const commonValid = formData.email.trim() !== "" &&
            formData.firstName.trim() !== "" &&
            formData.phone.trim() !== "" &&
            formData.driverLicense.trim() !== "" &&
            formData.driverLicenseExpiry !== "" &&
            formData.driverLicenseIssue !== "" &&
            !isLicenseExpired();
        if (formData.licenseType === "thai") {
            return commonValid && formData.nationalId.trim() !== "";
        }
        return commonValid && formData.passportNo.trim() !== "";
    };
    // =============================
    // Proceed To Payment
    // =============================
    const handleProceedToPayment = async () => {
        if (!isFormValid())
            return;
        setIsSubmitting(true);
        try {
            const selectedCarId = car?.id || car?.ID || car?.CarID || carId;
            if (!customerId) {
                alert("ไม่พบข้อมูลลูกค้า");
                return;
            }
            if (licenseFile) {
                const licenseFormData = new FormData();
                licenseFormData.append("customer_id", customerId);
                licenseFormData.append("license_category", formData.licenseType); // 📌 ส่งประเภทหลัก (thai หรือ international) ไปบันทึก
                licenseFormData.append("license_number", formData.driverLicense);
                licenseFormData.append("license_type", formData.licenseDuration);
                licenseFormData.append("full_name_on_license", formData.firstName);
                licenseFormData.append("issue_date", formData.driverLicenseIssue);
                licenseFormData.append("expiry_date", formData.driverLicenseExpiry);
                
                const fileExt = licenseFile.name.substring(licenseFile.name.lastIndexOf('.'));
                const customFileName = `${formData.driverLicense}${fileExt}`;
                licenseFormData.append("license_file", licenseFile, customFileName);

                await axios.post("http://localhost:8080/api/driving-licenses", licenseFormData, {
                    headers: { "Content-Type": "multipart/form-data" }
                });
            }
            await axios.put(`http://localhost:8080/api/customers/${customerId}`, {
                national_id: formData.nationalId,
                driver_license_no: formData.driverLicense,
                driver_license_exp: formData.driverLicenseExpiry,
            });

            const bookingPayload = {
                car_id: selectedCarId,
                pickup_location_id: pickupId ? Number(pickupId) : 1,
                return_location_id: returnId ? Number(returnId) : 1,
                start_date_time: startStr,
                end_date_time: endStr,
                total_amount: totalAmount,
                promotion_id: appliedPromotion?.promotion_id ||
                    null,
                customer_id: customerId,
                customer_name: formData.firstName,
                phone_number: formData.phone,
                email: formData.email,
                national_id: formData.nationalId,
                driver_license: formData.driverLicense,
            };
            const response = await axios.post("http://localhost:8080/api/v1/bookings", bookingPayload);
            const savedBooking = response.data.data || response.data;
            const realBookingId = savedBooking?.booking_id || savedBooking?.BookingID || savedBooking?.ID || `BK-${Date.now().toString().slice(-6)}`;
            navigate(`/Payment?booking_id=${realBookingId}&tab=1`, {
                state: {
                    carData: car,
                    bookingData: {
                        bookingDays: bookingDays,
                        totalPrice: totalAmount,
                        customerName: formData.firstName,
                        phone: formData.phone,
                        email: formData.email,
                        nationalId: formData.nationalId,
                        driverLicense: formData.driverLicense,
                    },
                },
            });
        } catch (err) {
            console.error("Failed to create booking in database:", err);
            alert("เกิดข้อผิดพลาดในการบันทึกข้อมูลการจองลงฐานข้อมูล กรุณาลองใหม่อีกครั้ง");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) {
        return (
            <Box sx={{ p: 6, textAlign: "center" }}>
                <Typography variant="h6">กำลังโหลดข้อมูลการจอง...</Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ backgroundColor: "#f8fafc", minHeight: "100vh", color: "#1e293b", pb: 5 }}>
            <Navbar />
            
            <Box component="header" sx={{ p: "24px 32px 0 32px", display: "flex", justifyContent: "space-between", alignItems: "center", maxWidth: "1280px", mx: "auto" }}>
                <Typography variant="h5" sx={{ color: "#0f172a", fontWeight: 900 }}>ตรวจสอบและดำเนินการจอง</Typography>
            </Box>

            <Container maxWidth="lg" sx={{ py: 4, display: "flex", flexDirection: "column", gap: 3 }}>
                
                {/* Step Bar */}
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" }, gap: 2, width: "100%" }}>
                    
                    {/* STEP 1 */}
                    <Paper elevation={1} sx={{ backgroundColor: "#1e1e1e", borderRadius: 2, p: "14px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", border: "1px solid #333333" }}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0 }}>
                            <Box sx={{ backgroundColor: "#dc2626", color: "#ffffff", width: 36, height: 36, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold", fontSize: "16px", flexShrink: 0 }}>1</Box>
                            <Box sx={{ display: "flex", flexDirection: "column", gap: "2px", minWidth: 0 }}>
                                <Typography sx={{ fontSize: "11px", color: "#94a3b8" }}><Box component="span" sx={{ color: "#38bdf8", fontWeight: 600 }}>รับ:</Box> {getLocationName(pickupId)}</Typography>
                                <Typography sx={{ fontSize: "11px", color: "#cbd5e1" }}>{formatDisplayDateTime(startStr)}</Typography>
                                <Typography sx={{ fontSize: "11px", color: "#94a3b8", mt: "2px" }}><Box component="span" sx={{ color: "#f87171", fontWeight: 600 }}>คืน:</Box> {getLocationName(returnId)}</Typography>
                                <Typography sx={{ fontSize: "11px", color: "#cbd5e1" }}>{formatDisplayDateTime(endStr)}</Typography>
                            </Box>
                        </Box>
                        <EditOutlined style={{ color: "#ef4444", cursor: "pointer", fontSize: "18px", marginLeft: "8px", flexShrink: 0 }} title="แก้ไขสถานที่และเวลา" onClick={() => navigate(`/?car_id=${carId}&pickup_id=${pickupId}&return_id=${returnId}&start=${startStr}&end=${endStr}`)} />
                    </Paper>

                    {/* STEP 2 */}
                    <Paper elevation={1} sx={{ backgroundColor: "#1e1e1e", borderRadius: 2, p: "14px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", border: "1px solid #333333" }}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 2, minWidth: 0 }}>
                            <Box sx={{ backgroundColor: "#dc2626", color: "#ffffff", width: 36, height: 36, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold", fontSize: "16px", flexShrink: 0 }}>2</Box>
                            <Box sx={{ display: "flex", flexDirection: "column", gap: "3px", minWidth: 0 }}>
                                <Typography sx={{ fontSize: "12px", color: "#a1a1aa" }}>รถ</Typography>
                                <Typography sx={{ fontSize: "14px", fontWeight: "bold", color: "#f4f4f5", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{carFullName}</Typography>
                                <Typography sx={{ fontSize: "12px", color: "#a1a1aa" }}>{totalAmount.toLocaleString()} บาท</Typography>
                            </Box>
                        </Box>
                        <EditOutlined style={{ color: "#ef4444", cursor: "pointer", fontSize: "18px", marginLeft: "8px", flexShrink: 0 }} title="เปลี่ยนคันที่เลือก" onClick={() => navigate(`/?pickup_id=${pickupId}&return_id=${returnId}&start=${startStr}&end=${endStr}`)} />
                    </Paper>

                    {/* STEP 3 */}
                    <Paper elevation={2} sx={{ backgroundColor: "#dc2626", color: "#ffffff", borderRadius: 2, p: "14px 18px", display: "flex", alignItems: "center", gap: 2, boxShadow: "0 4px 14px rgba(220,38,38,0.4)", border: "1px solid #ef4444" }}>
                        <Box sx={{ backgroundColor: "#ffffff", color: "#dc2626", width: 36, height: 36, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold", fontSize: "16px", flexShrink: 0 }}>3</Box>
                        <Box sx={{ display: "flex", flexDirection: "column" }}>
                            <Typography sx={{ fontSize: "14px", fontWeight: "bold" }}>ตรวจสอบการจองของคุณ</Typography>
                        </Box>
                    </Paper>
                </Box>

                {/* Title */}
                <Box>
                    <Typography variant="h5" sx={{ fontWeight: "bold", color: "#0f172a" }}>ตรวจสอบการจองของคุณ</Typography>
                    <Typography variant="body2" sx={{ color: "#64748b", mt: 0.5 }}>ตรวจสอบการจองของคุณและชำระเงินและยืนยันตัวตนให้เสร็จสิ้นภายใน 8 นาที มิฉะนั้นเซสชันการจองนี้อาจหมดอายุ</Typography>
                </Box>

                {/* CAR SECTION */}
                <Paper elevation={1} sx={{ backgroundColor: "#ffffff", borderRadius: 3, p: 3, border: "1px solid #f1f5f9" }}>
                    <Box sx={{ borderBottom: "1px solid #f1f5f9", pb: 2, mb: 3, display: "flex", alignItems: "center", gap: 1.5, px: 1 }}>
                        <IconButton onClick={() => navigate(`/?pickup_id=${pickupId}&return_id=${returnId}&start=${startStr}&end=${endStr}`)} title="ย้อนกลับไปเลือกรถคันใหม่" sx={{ border: "1px solid #cbd5e1", borderRadius: 2, color: "#334155", bgcolor: "#ffffff", padding: "6px", ml: 0.5, "&:hover": { bgcolor: "#f1f5f9", borderColor: "#94a3b8" } }}>
                            <ArrowLeftOutlined style={{ fontSize: "18px" }} />
                        </IconButton>
                        <Typography variant="h6" sx={{ fontWeight: "bold" }}>รถที่เลือก</Typography>
                    </Box>

                    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1.2fr 1fr" }, gap: 4, alignItems: "start" }}>
                        
                        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%" }}>
                            <Box component="img" src={imageUrl} alt={carFullName} sx={{ width: "100%", height: "auto", maxHeight: "380px", objectFit: "contain" }} />
                        </Box>

                        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                            <Box>
                                <Typography variant="h6" component="span" sx={{ fontWeight: "bold" }}>{carFullName}</Typography>
                                <Typography component="span" sx={{ fontSize: "14px", color: "#94a3b8", ml: 1 }}>(หรือเทียบเท่า)</Typography>
                            </Box>
                            
                            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, fontSize: "13px", color: "#475569", backgroundColor: "#f8fafc", p: "10px 14px", borderRadius: 2 }}>
                                <Typography variant="body2"><UserOutlined /> {seats} ที่นั่ง</Typography>
                                <Typography variant="body2"><SettingOutlined /> {transmission}</Typography>
                                <Typography variant="body2">❄️ A/C</Typography>
                            </Box>

                            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 1, fontSize: "13px", color: "#334155" }}>
                                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}><CheckOutlined style={{ color: "#22c55e" }} /><Typography variant="body2">ศูนย์ช่วยเหลือทางโทรศัพท์ตลอด 24 ชม.</Typography></Box>
                                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}><CheckOutlined style={{ color: "#22c55e" }} /><Typography variant="body2">รวมประกันภัยพื้นฐาน</Typography></Box>
                                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}><CheckOutlined style={{ color: "#22c55e" }} /><Typography variant="body2">ไมล์ไม่จำกัด</Typography></Box>
                            </Box>

                            {/* PRICE + PROMOTION */}
                            <Box sx={{ borderTop: "1px solid #f1f5f9", pt: 2, display: "flex", flexDirection: "column", gap: 1 }}>
                                <Box sx={{ borderTop: "1px dashed #cbd5e1", mt: 1.5, pt: 1.5 }}>
                                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, mb: 1 }}>
                                        <Typography variant="body2" sx={{ fontWeight: "bold", color: "#0f172a" }}>โปรโมชั่น</Typography>
                                        {availablePromotions.length > 0 && (
                                            <Button size="small" variant="outlined" onClick={handleOpenPromotionDialog} sx={{ color: "#dc2626", borderColor: "#dc2626", borderRadius: 2, fontWeight: 700, textTransform: "none", "&:hover": { borderColor: "#b91c1c", backgroundColor: "#fef2f2" } }}>
                                                เลือก / เปลี่ยนโปรโมชั่น
                                            </Button>
                                        )}
                                    </Box>

                                    {availablePromotions.length === 0 ? (
                                        <Box sx={{ p: 1.5, border: "1px solid #e2e8f0", borderRadius: 2, backgroundColor: "#f8fafc" }}>
                                            <Typography variant="caption" sx={{ color: "#64748b" }}>ไม่มีโปรโมชั่นที่ใช้ได้สำหรับการจองนี้</Typography>
                                        </Box>
                                    ) : appliedPromotion ? (
                                        <Box sx={{ p: 2, border: "1px solid #fecaca", borderRadius: 2, backgroundColor: "#fef2f2" }}>
                                            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 2 }}>
                                                <Box>
                                                    <Typography variant="body2" sx={{ fontWeight: 800, color: "#0f172a" }}>{appliedPromotion.promotion_name}</Typography>
                                                    <Typography variant="caption" sx={{ display: "block", color: "#64748b" }}>{appliedPromotion.promotion_code}</Typography>
                                                </Box>
                                                <Box sx={{ px: 1.2, py: 0.4, borderRadius: 10, backgroundColor: "#dcfce7" }}>
                                                    <Typography variant="caption" sx={{ color: "#15803d", fontWeight: 700 }}>✓ เลือกแล้ว</Typography>
                                                </Box>
                                            </Box>
                                            
                                            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.8, mt: 1.2 }}>
                                                {Number(appliedPromotion.rental_discount_rate) > 0 && (
                                                    <Box sx={{ px: 1.2, py: 0.5, borderRadius: 10, backgroundColor: "#dcfce7" }}>
                                                        <Typography variant="caption" sx={{ color: "#15803d", fontWeight: 700 }}>ลดค่าเช่า {appliedPromotion.rental_discount_rate}%</Typography>
                                                    </Box>
                                                )}
                                                {Number(appliedPromotion.deposit_discount_rate) > 0 && (
                                                    <Box sx={{ px: 1.2, py: 0.5, borderRadius: 10, backgroundColor: "#dcfce7" }}>
                                                        <Typography variant="caption" sx={{ color: "#15803d", fontWeight: 700 }}>ลดค่ามัดจำ {appliedPromotion.deposit_discount_rate}%</Typography>
                                                    </Box>
                                                )}
                                                {Number(appliedPromotion.penalty_discount_rate) > 0 && (
                                                    <Box sx={{ px: 1.2, py: 0.5, borderRadius: 10, backgroundColor: "#dcfce7" }}>
                                                        <Typography variant="caption" sx={{ color: "#15803d", fontWeight: 700 }}>ลดค่าปรับคืนล่าช้า {appliedPromotion.penalty_discount_rate}%</Typography>
                                                    </Box>
                                                )}
                                            </Box>

                                            {Number(appliedPromotion.rental_discount_rate) > 0 && (
                                                <Typography variant="body2" sx={{ display: "block", mt: 1.2, color: "#16a34a", fontWeight: 800 }}>
                                                    ประหยัดค่าเช่า {(rentalFee * (Number(appliedPromotion.rental_discount_rate) / 100)).toLocaleString()} บาท
                                                </Typography>
                                            )}

                                            {(Number(appliedPromotion.deposit_discount_rate) > 0 || Number(appliedPromotion.penalty_discount_rate) > 0) && (
                                                <Box sx={{ mt: 1.2, pt: 1.2, borderTop: "1px dashed #fecaca" }}>
                                                    {Number(appliedPromotion.deposit_discount_rate) > 0 && <Typography variant="caption" sx={{ display: "block", color: "#64748b", lineHeight: 1.7 }}>• ส่วนลดค่ามัดจำจะถูกใช้ในขั้นตอนชำระเงินมัดจำ</Typography>}
                                                    {Number(appliedPromotion.penalty_discount_rate) > 0 && <Typography variant="caption" sx={{ display: "block", color: "#64748b", lineHeight: 1.7 }}>• ส่วนลดค่าปรับจะใช้เฉพาะกรณีมีค่าปรับคืนรถล่าช้า</Typography>}
                                                </Box>
                                            )}
                                        </Box>
                                    ) : (
                                        <Box onClick={handleOpenPromotionDialog} sx={{ p: 2, border: "1px dashed #cbd5e1", borderRadius: 2, backgroundColor: "#ffffff", cursor: "pointer", transition: "all 0.2s", "&:hover": { borderColor: "#dc2626", backgroundColor: "#fffafa" } }}>
                                            <Typography variant="body2" sx={{ fontWeight: 700, color: "#334155" }}>ยังไม่ได้เลือกโปรโมชั่น</Typography>
                                            <Typography variant="caption" sx={{ color: "#64748b" }}>คลิกเพื่อดูโปรโมชั่นที่ใช้ได้</Typography>
                                        </Box>
                                    )}
                                </Box>

                                {/* Total Calculation Section */}
                                <Box sx={{ borderTop: "1px dashed #cbd5e1", mt: 1.5, pt: 1.5, display: "flex", flexDirection: "column", gap: 0 }}>
                                    <Typography variant="subtitle1" sx={{ fontWeight: "bold", color: "#0f172a", mb: 1 }}>สรุปค่าใช้จ่าย</Typography>
                                    
                                    <Box sx={{ display: "flex", justifyContent: "space-between", color: "#475569", mb: 0.5 }}>
                                        <Typography variant="body2">ค่าเช่ารถ ({dailyRate.toLocaleString()} บาท × {bookingDays} วัน)</Typography>
                                        <Typography variant="body2" sx={{ fontWeight: "bold", color: "#0f172a" }}>{rentalFee.toLocaleString()} บาท</Typography>
                                    </Box>

                                    {rentalDiscountAmount > 0 && (
                                        <Box sx={{ display: "flex", justifyContent: "space-between", color: "#16a34a", mb: 0.5 }}>
                                            <Typography variant="body2">ส่วนลดค่าเช่ารถ {rentalDiscountRate}%</Typography>
                                            <Typography variant="body2" sx={{ fontWeight: "bold", color: "#16a34a" }}>-{rentalDiscountAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} บาท</Typography>
                                        </Box>
                                    )}

                                    {returnFee > 0 && (
                                        <Box sx={{ display: "flex", justifyContent: "space-between", color: "#475569", mb: 0.5 }}>
                                            <Typography variant="body2">ค่าคืนรถต่างสาขา</Typography>
                                            <Typography variant="body2" sx={{ fontWeight: "bold", color: "#0f172a" }}>{returnFee.toLocaleString()} บาท</Typography>
                                        </Box>
                                    )}

                                    <Box sx={{ display: "flex", justifyContent: "space-between", mt: 0.75, pt: 0.75, borderTop: "1px solid #e2e8f0" }}>
                                        <Typography variant="body2" sx={{ fontWeight: 800, color: "#0f172a" }}>ค่าเช่าสุทธิ</Typography>
                                        <Typography variant="body2" sx={{ fontWeight: 800, color: "#0f172a" }}>{totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} บาท</Typography>
                                    </Box>
                                    <Typography variant="caption" sx={{ color: "#64748b", mt: 0.5, mb: 1 }}>*ค่าเช่าสุทธิชำระในวันรับรถ</Typography>
                                    
                                    <Box sx={{ borderTop: "1px dashed #cbd5e1", mt: 0.5, mb: 1 }} />
                                    <Typography variant="subtitle2" sx={{ fontWeight: "bold", color: "#0f172a", mb: 0.5 }}>ที่ต้องชำระตอนนี้</Typography>
                                    <Box sx={{ borderTop: "1px dashed #cbd5e1", mb: 1 }} />
                                    
                                    <Box sx={{ display: "flex", justifyContent: "space-between", color: "#475569", mb: 0.5 }}>
                                        <Typography variant="body2">ค่ามัดจำ ({depositRate}% ของค่าเช่าก่อนส่วนลด)</Typography>
                                        <Typography variant="body2" sx={{ fontWeight: "bold", color: "#0f172a" }}>{baseDepositAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} บาท</Typography>
                                    </Box>

                                    {depositDiscountAmount > 0 && (
                                        <Box sx={{ display: "flex", justifyContent: "space-between", color: "#16a34a", mb: 0.5 }}>
                                            <Typography variant="body2">ส่วนลดค่ามัดจำ {depositDiscountRate}%</Typography>
                                            <Typography variant="body2" sx={{ fontWeight: "bold", color: "#16a34a" }}>-{depositDiscountAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} บาท</Typography>
                                        </Box>
                                    )}

                                    <Box sx={{ borderTop: "1px dashed #cbd5e1", mt: 0.5, mb: 1 }} />
                                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                                        <Typography variant="subtitle1" sx={{ fontWeight: "bold", color: "#0f172a" }}>ยอดชำระตอนนี้</Typography>
                                        <Typography variant="h5" sx={{ fontWeight: 800, color: "#dc2626" }}>
                                            {finalDepositAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{" "}
                                            <Box component="span" sx={{ fontSize: "16px", color: "#0f172a", fontWeight: 400 }}>บาท</Box>
                                        </Typography>
                                    </Box>
                                </Box>
                            </Box>

                            {/* Pickup / Return location text */}
                            <Box sx={{ borderTop: "1px solid #f1f5f9", pt: 2, display: "flex", flexDirection: "column", gap: 1 }}>
                                <Box sx={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                                    <Typography variant="body2" sx={{ color: "#64748b" }}>รับรถ</Typography>
                                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{getLocationName(pickupId)}, {formatDisplayDateTime(startStr)}</Typography>
                                </Box>
                                <Box sx={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                                    <Typography variant="body2" sx={{ color: "#64748b" }}>คืนรถ</Typography>
                                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{getLocationName(returnId)}, {formatDisplayDateTime(endStr)}</Typography>
                                </Box>
                            </Box>

                        </Box>
                    </Box>
                </Paper>

                {/* CUSTOMER INFO & LICENSE FORM */}
                <Paper elevation={1} sx={{ backgroundColor: "#ffffff", borderRadius: 3, p: 3, border: "1px solid #f1f5f9", display: "flex", flexDirection: "column", gap: 2 }}>
                    <Box>
                        <Typography variant="h6" sx={{ fontWeight: "bold" }}>ข้อมูลของคุณ (Your Information)</Typography>
                        <Typography variant="caption" sx={{ color: "#94a3b8" }}>กรุณากรอกข้อมูลให้ถูกต้องตามความเป็นจริง (Please fill in your actual information correctly)</Typography>
                    </Box>

                    <Box component="form" sx={{ display: "flex", flexDirection: "column", gap: 2 }} onSubmit={(e) => e.preventDefault()}>
                        <FormControl fullWidth>
                            <Typography variant="caption" sx={{ fontWeight: 600, mb: 1 }}>อีเมล (Email) <Box component="span" sx={{ color: "#ef4444" }}>*</Box></Typography>
                            <TextField type="email" name="email" value={formData.email} onChange={handleInputChange} size="small" fullWidth />
                        </FormControl>

                        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                            <FormControl fullWidth>
                                <Typography variant="caption" sx={{ fontWeight: 600, mb: 1 }}>ชื่อ-นามสกุล (Full Name) <Box component="span" sx={{ color: "#ef4444" }}>*</Box></Typography>
                                <TextField type="text" name="firstName" value={formData.firstName} onChange={handleInputChange} size="small" fullWidth />
                            </FormControl>

                            <FormControl fullWidth>
                                <Typography variant="caption" sx={{ fontWeight: 600, mb: 1 }}>โทรศัพท์ (Phone Number) <Box component="span" sx={{ color: "#ef4444" }}>*</Box></Typography>
                                <TextField type="tel" name="phone" value={formData.phone} onChange={handleInputChange} size="small" fullWidth slotProps={{ input: { startAdornment: <InputAdornment position="start">+66</InputAdornment> } }} />
                            </FormControl>
                        </Box>

                        {/* License Type Selection */}
                        <Box>
                            <Typography variant="caption" sx={{ fontWeight: 600, mb: 1, display: "block" }}>ประเภทใบอนุญาตขับขี่ (Driving License Type) <Box component="span" sx={{ color: "#ef4444" }}>*</Box></Typography>
                            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                                
                                <Box onClick={() => setFormData((prev) => ({ ...prev, licenseType: "thai" }))} sx={{ p: 2, minHeight: 92, border: formData.licenseType === "thai" ? "2px solid #dc2626" : "1px solid #e2e8f0", borderRadius: 2.5, bgcolor: formData.licenseType === "thai" ? "#fef2f2" : "#ffffff", display: "flex", alignItems: "center", gap: 2, cursor: "pointer", transition: "all 0.2s", "&:hover": { borderColor: "#dc2626" } }}>
                                    <Box sx={{ width: 46, height: 46, borderRadius: "50%", bgcolor: formData.licenseType === "thai" ? "#fee2e2" : "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                                        <IdcardOutlined style={{ fontSize: 22, color: formData.licenseType === "thai" ? "#dc2626" : "#64748b" }} />
                                    </Box>
                                    <Box sx={{ flex: 1 }}>
                                        <Typography sx={{ fontWeight: 800, color: formData.licenseType === "thai" ? "#dc2626" : "#0f172a" }}>ใบอนุญาตขับขี่ไทย</Typography>
                                        <Typography variant="caption" sx={{ color: "#64748b" }}>สำหรับคนไทย (Thai Driving License)</Typography>
                                    </Box>
                                    <Radio checked={formData.licenseType === "thai"} sx={{ color: "#cbd5e1", "&.Mui-checked": { color: "#dc2626" } }} />
                                </Box>

                                <Box onClick={() => setFormData((prev) => ({ ...prev, licenseType: "international" }))} sx={{ p: 2, minHeight: 92, border: formData.licenseType === "international" ? "2px solid #dc2626" : "1px solid #e2e8f0", borderRadius: 2.5, bgcolor: formData.licenseType === "international" ? "#fef2f2" : "#ffffff", display: "flex", alignItems: "center", gap: 2, cursor: "pointer", transition: "all 0.2s", "&:hover": { borderColor: "#dc2626" } }}>
                                    <Box sx={{ width: 46, height: 46, borderRadius: "50%", bgcolor: formData.licenseType === "international" ? "#fee2e2" : "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                                        <GlobalOutlined style={{ fontSize: 22, color: formData.licenseType === "international" ? "#dc2626" : "#64748b" }} />
                                    </Box>
                                    <Box sx={{ flex: 1 }}>
                                        <Typography sx={{ fontWeight: 800, color: formData.licenseType === "international" ? "#dc2626" : "#0f172a" }}>ใบอนุญาตขับขี่สากล</Typography>
                                        <Typography variant="caption" sx={{ color: "#64748b" }}>สำหรับชาวต่างชาติ (Intl. Permit / IDP)</Typography>
                                    </Box>
                                    <Radio checked={formData.licenseType === "international"} sx={{ color: "#cbd5e1", "&.Mui-checked": { color: "#dc2626" } }} />
                                </Box>

                            </Box>
                        </Box>

                        {/* License File Upload */}
                        <FormControl fullWidth sx={{ mt: 1 }}>
                            <Typography variant="caption" sx={{ fontWeight: 600, mb: 1 }}>อัปโหลดรูปภาพใบขับขี่ (Driving License Image) <Box component="span" sx={{ color: "#ef4444" }}>*</Box></Typography>
                            <Button variant="outlined" component="label" startIcon={<UploadOutlined />} sx={{ borderColor: "#cbd5e1", color: "#334155", textTransform: "none", borderRadius: 2, justifyContent: "flex-start", py: 1, px: 2, "&:hover": { borderColor: "#dc2626", bgcolor: "#fffafa" } }}>
                                {licenseFileName ? `แนบไฟล์แล้ว: ${licenseFileName}` : "เลือกไฟล์รูปภาพใบขับขี่..."}
                                <input type="file" hidden accept="image/*" onChange={handleLicenseFileChange} />
                            </Button>

                            {licensePreview && (
                                <Box sx={{ mt: 2, display: "flex", alignItems: "center", gap: 2, p: 1.5, border: "1px solid #e2e8f0", borderRadius: 2, bgcolor: "#f8fafc" }}>
                                    <Box component="img" src={licensePreview} alt="Preview" sx={{ width: 100, height: 65, objectFit: "cover", borderRadius: 1, border: "1px solid #cbd5e1" }} />
                                    <Box>
                                        <Typography variant="body2" sx={{ fontWeight: 700, color: "#0f172a" }}>สแกนใบขับขี่สำเร็จอัตโนมัติ ✨</Typography>
                                        <Typography variant="caption" sx={{ color: "#64748b" }}>ระบบดึงข้อมูลเลขที่ใบขับขี่และวันใช้งานมากรอกให้เรียบร้อยแล้ว</Typography>
                                    </Box>
                                </Box>
                            )}
                        </FormControl>

                        {/* Duration & Issue Date */}
                        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                            <FormControl fullWidth>
                                <Typography variant="caption" sx={{ fontWeight: 600, mb: 1 }}>ประเภทใบขับขี่ (Duration) <Box component="span" sx={{ color: "#ef4444" }}>*</Box></Typography>
                                <TextField select name="licenseDuration" value={formData.licenseDuration} onChange={handleInputChange} size="small" fullWidth>
                                    <MenuItem value="ส่วนบุคคล (5 ปี)">ส่วนบุคคล (5 ปี)</MenuItem>
                                    <MenuItem value="ชั่วคราว (2 ปี)">ชั่วคราว (2 ปี)</MenuItem>
                                    <MenuItem value="สาธารณะ (3 ปี)">สาธารณะ (3 ปี)</MenuItem>
                                </TextField>
                            </FormControl>

                            <FormControl fullWidth>
                                <Typography variant="caption" sx={{ fontWeight: 600, mb: 1 }}>วันที่ออกใบอนุญาต (Issue Date) <Box component="span" sx={{ color: "#ef4444" }}>*</Box></Typography>
                                <TextField type="date" name="driverLicenseIssue" value={formData.driverLicenseIssue} onChange={handleInputChange} size="small" fullWidth slotProps={{ inputLabel: { shrink: true } }} />
                            </FormControl>
                        </Box>

                        {/* License Number & Expiry Date */}
                        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                            <FormControl fullWidth>
                                <Typography variant="caption" sx={{ fontWeight: 600, mb: 1 }}>
                                    {formData.licenseType === "thai" ? "หมายเลขใบอนุญาตขับขี่ไทย (Thai Driving License No.)" : "หมายเลขใบอนุญาตขับขี่สากล (International Driving Permit No.)"}{" "}
                                    <Box component="span" sx={{ color: "#ef4444" }}>*</Box>
                                </Typography>
                                <TextField type="text" name="driverLicense" value={formData.driverLicense} onChange={handleInputChange} size="small" placeholder={formData.licenseType === "thai" ? "เช่น 12345678" : "e.g. DL-12345678 or IDP number"} fullWidth />
                            </FormControl>

                            <FormControl fullWidth>
                                <Typography variant="caption" sx={{ fontWeight: 600, mb: 1 }}>
                                    {formData.licenseType === "thai" ? "วันหมดอายุใบอนุญาตขับขี่ (License Expiry Date)" : "วันหมดอายุใบอนุญาตขับขี่สากล (IDP Expiry Date)"}{" "}
                                    <Box component="span" sx={{ color: "#ef4444" }}>*</Box>
                                </Typography>
                                <TextField type="date" name="driverLicenseExpiry" value={formData.driverLicenseExpiry} onChange={handleInputChange} size="small" fullWidth error={isLicenseExpired()} />
                                {isLicenseExpired() && (
                                    <Typography variant="caption" sx={{ color: "#ef4444", mt: 0.5, display: "flex", alignItems: "center", gap: 0.5 }}>
                                        <WarningOutlined /> ใบอนุญาตขับขี่ต้องมีอายุอย่างน้อยถึง {formatDateOnly(getMinimumLicenseExpiryDate())} (หลังวันคืนรถ 1 วัน)
                                    </Typography>
                                )}
                            </FormControl>
                        </Box>

                        {/* National ID / Passport */}
                        {formData.licenseType === "thai" ? (
                            <FormControl fullWidth>
                                <Typography variant="caption" sx={{ fontWeight: 600, mb: 1 }}>เลขบัตรประจำตัวประชาชน (National ID Card No.) <Box component="span" sx={{ color: "#ef4444" }}>*</Box></Typography>
                                <TextField type="text" name="nationalId" value={formData.nationalId} onChange={handleInputChange} size="small" placeholder="x-xxxx-xxxxx-xx-x" slotProps={{ htmlInput: { maxLength: 13 } }} fullWidth />
                            </FormControl>
                        ) : (
                            <FormControl fullWidth>
                                <Typography variant="caption" sx={{ fontWeight: 600, mb: 1 }}>เลขหนังสือเดินทาง / Passport No. <Box component="span" sx={{ color: "#ef4444" }}>*</Box></Typography>
                                <TextField type="text" name="passportNo" value={formData.passportNo} onChange={handleInputChange} size="small" placeholder="e.g. A12345678" fullWidth />
                            </FormControl>
                        )}
                    </Box>
                </Paper>

                {/* Next Button */}
                <Box sx={{ display: "flex", justifyContent: "flex-end", pt: 2, alignItems: "center", gap: 2 }}>
                    {quoteError && (
                        <Typography variant="body2" sx={{ color: "#ef4444", fontWeight: "bold" }}>
                            {quoteError}
                        </Typography>
                    )}
                    <Button type="button" disabled={!isFormValid() || isSubmitting || quoteLoading || !!quoteError} onClick={handleProceedToPayment} variant="contained" sx={{ backgroundColor: isFormValid() && !isSubmitting && !quoteLoading && !quoteError ? "#dc2626" : "#94a3b8", color: "#ffffff", py: 1.5, px: 4.5, borderRadius: 6, fontWeight: "bold", textTransform: "none", fontSize: "15px", display: "flex", alignItems: "center", gap: 1, boxShadow: isFormValid() && !isSubmitting && !quoteLoading && !quoteError ? "0 4px 14px rgba(220,38,38,0.35)" : "none", "&:hover": { backgroundColor: isFormValid() && !isSubmitting && !quoteLoading && !quoteError ? "#b91c1c" : "#94a3b8" } }}>
                        {isSubmitting || quoteLoading ? <CircularProgress size={22} color="inherit" /> : <><span style={{ marginRight: 8 }}>ถัดไป</span><ArrowRightOutlined /></>}
                    </Button>
                </Box>

                {/* PROMOTION DIALOG */}
                <Dialog open={promotionDialogOpen} onClose={handleClosePromotionDialog} fullWidth maxWidth="sm" slotProps={{ paper: { sx: { borderRadius: 3, maxHeight: "80vh" } } }}>
                    <DialogTitle sx={{ fontWeight: 800, color: "#0f172a", pb: 1 }}>เลือกโปรโมชั่น</DialogTitle>
                    <DialogContent>
                        <Typography variant="body2" sx={{ color: "#64748b", mb: 2 }}>เลือกโปรโมชั่นที่ต้องการใช้กับการจองนี้</Typography>
                        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.2 }}>
                            
                            <Box onClick={() => setSelectedPromotion(null)} sx={{ p: 1.5, display: "flex", alignItems: "center", gap: 1, border: selectedPromotion === null ? "2px solid #dc2626" : "1px solid #e2e8f0", borderRadius: 2, backgroundColor: selectedPromotion === null ? "#fef2f2" : "#ffffff", cursor: "pointer", transition: "all 0.2s", "&:hover": { borderColor: "#dc2626" } }}>
                                <Radio checked={selectedPromotion === null} sx={{ color: "#94a3b8", "&.Mui-checked": { color: "#dc2626" } }} />
                                <Box>
                                    <Typography variant="body2" sx={{ fontWeight: 700, color: "#0f172a" }}>ไม่ใช้โปรโมชั่น</Typography>
                                    <Typography variant="caption" sx={{ color: "#64748b" }}>ชำระค่าเช่าในราคาปกติ</Typography>
                                </Box>
                            </Box>

                            {availablePromotions.map((promotion) => {
                                const selected = selectedPromotion?.promotion_id === promotion.promotion_id;
                                const promoRentalRate = Number(promotion.rental_discount_rate) || 0;
                                const savingRentalAmount = rentalFee * (promoRentalRate / 100);
                                return (
                                    <Box key={promotion.promotion_id} onClick={() => setSelectedPromotion(promotion)} sx={{ p: 1.5, display: "flex", alignItems: "flex-start", gap: 1, border: selected ? "2px solid #dc2626" : "1px solid #e2e8f0", borderRadius: 2, backgroundColor: selected ? "#fef2f2" : "#ffffff", cursor: "pointer", transition: "all 0.2s", "&:hover": { borderColor: "#dc2626" } }}>
                                        <Radio checked={selected} sx={{ mt: -0.5, color: "#94a3b8", "&.Mui-checked": { color: "#dc2626" } }} />
                                        <Box sx={{ flex: 1 }}>
                                            <Typography variant="body2" sx={{ fontWeight: 800, color: "#0f172a" }}>{promotion.promotion_name}</Typography>
                                            <Typography variant="caption" sx={{ display: "block", color: "#64748b", mb: 0.8 }}>{promotion.promotion_code}</Typography>
                                            
                                            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.7 }}>
                                                {Number(promotion.rental_discount_rate) > 0 && (
                                                    <Box sx={{ px: 1, py: 0.4, borderRadius: 10, backgroundColor: "#dcfce7" }}>
                                                        <Typography variant="caption" sx={{ color: "#15803d", fontWeight: 700 }}>ลดค่าเช่า {promotion.rental_discount_rate}%</Typography>
                                                    </Box>
                                                )}
                                                {Number(promotion.deposit_discount_rate) > 0 && (
                                                    <Box sx={{ px: 1, py: 0.4, borderRadius: 10, backgroundColor: "#dcfce7" }}>
                                                        <Typography variant="caption" sx={{ color: "#15803d", fontWeight: 700 }}>ลดค่ามัดจำ {promotion.deposit_discount_rate}%</Typography>
                                                    </Box>
                                                )}
                                                {Number(promotion.penalty_discount_rate) > 0 && (
                                                    <Box sx={{ px: 1, py: 0.4, borderRadius: 10, backgroundColor: "#dcfce7" }}>
                                                        <Typography variant="caption" sx={{ color: "#15803d", fontWeight: 700 }}>ลดค่าปรับคืนล่าช้า {promotion.penalty_discount_rate}%</Typography>
                                                    </Box>
                                                )}
                                            </Box>
                                            {promoRentalRate > 0 && (
                                                <Typography variant="caption" sx={{ display: "block", color: "#16a34a", fontWeight: 700, mt: 1 }}>ประหยัดค่าเช่า {savingRentalAmount.toLocaleString()} บาท</Typography>
                                            )}
                                        </Box>
                                    </Box>
                                );
                            })}
                        </Box>
                    </DialogContent>
                    <DialogActions sx={{ px: 3, py: 2, gap: 1, borderTop: "1px solid #f1f5f9" }}>
                        <Button onClick={handleClosePromotionDialog} variant="outlined" sx={{ borderColor: "#cbd5e1", color: "#334155", borderRadius: 2, fontWeight: 700, textTransform: "none" }}>ยกเลิก</Button>
                        <Button onClick={handleConfirmPromotion} variant="contained" sx={{ backgroundColor: "#dc2626", color: "#ffffff", borderRadius: 2, fontWeight: 700, textTransform: "none", "&:hover": { backgroundColor: "#b91c1c" } }}>
                            {selectedPromotion ? "ใช้โปรโมชั่นนี้" : "ไม่ใช้โปรโมชั่น"}
                        </Button>
                    </DialogActions>
                </Dialog>

            </Container>
        </Box>
    );
}