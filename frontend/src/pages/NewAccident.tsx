import React, { useState, useEffect } from "react";
import { supabase, SUPABASE_INCIDENT_BUCKET } from "../services/https/supabase";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  TextField,
  Button,
  MenuItem,
  Paper,
  Grid,
  Snackbar,
  Alert,
} from "@mui/material";

import {
  Search as SearchIcon,
  DirectionsCarOutlined as CarIcon,
  ReceiptLongOutlined as FileTextIcon,
  CloudUploadOutlined as UploadIcon,
  LocationOnOutlined as MapPinIcon,
  Close as CloseIcon,
  Send as SendIcon,
} from "@mui/icons-material";

export default function NewAccident() {
  const navigate = useNavigate();
  const locationState = useLocation(); // [เพิ่มตรงนี้] เรียกใช้งาน useLocation
  const accidentData = locationState.state || {}; // [เพิ่มตรงนี้] ดึงข้อมูล state ที่ส่งข้ามมา

  const [searchCar, setSearchCar] = useState("");

  const [licensePlate, setLicensePlate] = useState("");
  const [bookingNo, setBookingNo] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [carID, setCarID] = useState("");
  const [rentalStartDate, setRentalStartDate] = useState("");

  const formatToDatetimeLocal = (dateStr: string): string => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "";
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  useEffect(() => {
    if (accidentData.addEvidenceOnly && accidentData.editAccidentId) {
      const fetchIncidentDetails = async () => {
        try {
          const response = await fetch(
            `http://localhost:8080/api/incidents/${accidentData.editAccidentId}/review`
          );
          const result = await response.json();
          if (response.ok && result.success && result.data) {
            const d = result.data;
            if (d.car) {
              setCarID(d.car.car_id);
              setLicensePlate(d.car.license_plate);
            }
            if (d.rental_contract) {
              setBookingNo(d.rental_contract.rental_contract_id);
            }
            if (d.customer) {
              setCustomerName(`${d.customer.first_name} ${d.customer.last_name}`);
              setPhone(d.customer.phone);
            }
            if (d.incident) {
              setLocation(d.incident.location || "");
              setDescription(d.incident.description || "");
              setAccidentType(d.incident.type || "moderate");
              if (d.incident.date_time) {
                setAccidentDate(formatToDatetimeLocal(d.incident.date_time));
              }
            }
          }
        } catch (err) {
          console.error("Error fetching incident details:", err);
        }
      };
      fetchIncidentDetails();
      return;
    }

    if (accidentData.contractId) {
      setBookingNo(accidentData.contractId);
      setSearchCar(accidentData.contractId);
    }
    if (accidentData.plateNo) {
      setLicensePlate(accidentData.plateNo);
    }
    if (accidentData.customerName) {
      setCustomerName(accidentData.customerName);
    }
  }, [accidentData]);

  const [accidentDate, setAccidentDate] = useState(
    "2026-08-25T14:30"
  );

  const [accidentType, setAccidentType] = useState("moderate");

  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");

  const [openSnackbar, setOpenSnackbar] = useState(false);
  const [snackbarMsg, setSnackbarMsg] = useState("");

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // =====================================================
  // ค้นหารถ / สัญญา
  // =====================================================

  const executeSearch = async () => {
    if (!searchCar.trim()) return;

    try {
      const response = await fetch(
        `http://localhost:8080/api/search-booking?q=${encodeURIComponent(
          searchCar
        )}`
      );

      const result = await response.json();

      console.log("Search result:", result);

      if (response.ok && result.success) {
        setCarID(result.data.carID);
        setLicensePlate(result.data.licensePlate);
        setBookingNo(result.data.bookingNo);
        setCustomerName(result.data.customerName);
        setPhone(result.data.phone);

        if (result.data.rentalStartDate) {
          const formattedStart = formatToDatetimeLocal(
            result.data.rentalStartDate
          );
          setRentalStartDate(formattedStart);

          if (formattedStart && accidentDate < formattedStart) {
            setAccidentDate(formattedStart);
          }
        } else {
          setRentalStartDate("");
        }

        setSnackbarMsg("✅ พบข้อมูลผู้เช่าเรียบร้อยแล้ว");
        setOpenSnackbar(true);
      } else {
        setSnackbarMsg(
          "❌ " +
            (result.error ||
              "ไม่พบข้อมูลจากป้ายทะเบียนหรือรหัสสัญญานี้")
        );

        setOpenSnackbar(true);

        handleClearFields();
      }
    } catch (error) {
      console.error("Search error:", error);

      setSnackbarMsg(
        "❌ เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์"
      );

      setOpenSnackbar(true);
    }
  };

  // =====================================================
  // กด Enter เพื่อค้นหา
  // =====================================================

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLDivElement>
  ) => {
    if (e.key === "Enter") {
      e.preventDefault();
      executeSearch();
    }
  };

  // =====================================================
  // ล้างข้อมูลรถ
  // =====================================================

  const handleClearFields = () => {
    setCarID("");
    setLicensePlate("");
    setBookingNo("");
    setCustomerName("");
    setPhone("");
    setRentalStartDate("");
  };

  // =====================================================
  // Reset form
  // =====================================================

  const handleResetForm = () => {
    setSearchCar("");

    handleClearFields();

    setLocation("");
    setDescription("");

    setSelectedFiles([]);
  };

  // =====================================================
  // Upload รูปขึ้น Supabase
  // =====================================================

  // =====================================================
// Upload รูปขึ้น Supabase
// =====================================================

const uploadImages = async (
  accidentID: string
): Promise<string[]> => {
  const imageURLs: string[] = [];

  for (let i = 0; i < selectedFiles.length; i++) {
    const file = selectedFiles[i];

    const fileExt =
      file.name.split(".").pop()?.toLowerCase() || "jpg";

    // สร้างชื่อไฟล์ unique ป้องกันชื่อซ้ำใน Supabase
    const uniqueId = crypto.randomUUID();

    const fileName =
      `${accidentID}-${uniqueId}-${i + 1}.${fileExt}`;

    const filePath =
      `accidents/${accidentID}/${fileName}`;

    const { error: uploadError } =
      await supabase.storage
        .from(SUPABASE_INCIDENT_BUCKET)
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
        });

    if (uploadError) {
      throw new Error(
        `อัปโหลดรูป ${file.name} ไม่สำเร็จ: ${uploadError.message}`
      );
    }

    const { data } = supabase.storage
      .from(SUPABASE_INCIDENT_BUCKET)
      .getPublicUrl(filePath);

    imageURLs.push(data.publicUrl);
  }

  return imageURLs;
};

  // =====================================================
  // Submit
  // =====================================================

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (accidentData.addEvidenceOnly && accidentData.editAccidentId) {
      if (!location.trim()) {
        setSnackbarMsg("❌ กรุณาระบุสถานที่เกิดเหตุ");
        setOpenSnackbar(true);
        return;
      }

      if (!description.trim()) {
        setSnackbarMsg("❌ กรุณาระบุรายละเอียดอุบัติเหตุ");
        setOpenSnackbar(true);
        return;
      }

      try {
        setIsSubmitting(true);
        const accidentID = accidentData.editAccidentId;

        // 1. อัปเดตข้อมูล Location และ Description
        const updateResponse = await fetch(
          `http://localhost:8080/api/incidents/${accidentID}`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              location: location.trim(),
              description: description.trim(),
            }),
          }
        );

        const updateResult = await updateResponse.json();
        if (!updateResponse.ok || !updateResult.success) {
          throw new Error(updateResult.error || "ไม่สามารถอัปเดตข้อมูลอุบัติเหตุได้");
        }

        // 2. Upload รูปถ้ามีรูปใหม่
        if (selectedFiles.length > 0) {
          const imageURLs = await uploadImages(accidentID);

          const imageResponse = await fetch(
            `http://localhost:8080/api/incidents/${accidentID}/images`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                image_urls: imageURLs,
              }),
            }
          );

          const imageText = await imageResponse.text();
          let imageResult;
          try {
            imageResult = JSON.parse(imageText);
          } catch {
            throw new Error("Backend ส่ง response รูปภาพที่ไม่ใช่ JSON");
          }

          if (!imageResponse.ok || !imageResult.success) {
            throw new Error(
              imageResult.error || "บันทึกข้อมูลรูปภาพไม่สำเร็จ"
            );
          }
        }

        setSnackbarMsg(`✅ บันทึกข้อมูลเพิ่มเติมสำเร็จ (เลขที่ ${accidentID})`);
        setOpenSnackbar(true);

        setTimeout(() => {
          navigate(`/claim-review/${accidentID}`);
        }, 1200);
      } catch (error) {
        console.error("Add evidence error:", error);
        setSnackbarMsg(
          `❌ ${
            error instanceof Error ? error.message : "เกิดข้อผิดพลาด"
          }`
        );
        setOpenSnackbar(true);
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (!carID) {
    setSnackbarMsg("❌ กรุณาค้นหารถก่อน");
    setOpenSnackbar(true);
    return;
  }

  if (!location.trim()) {
    setSnackbarMsg("❌ กรุณาระบุสถานที่เกิดเหตุ");
    setOpenSnackbar(true);
    return;
  }

  if (!description.trim()) {
    setSnackbarMsg("❌ กรุณาระบุรายละเอียดอุบัติเหตุ");
    setOpenSnackbar(true);
    return;
  }

  if (selectedFiles.length === 0) {
  setSnackbarMsg("❌ กรุณาแนบรูปภาพหลักฐานอย่างน้อย 1 รูป");
  setOpenSnackbar(true);
  return;
}

  try {
    setIsSubmitting(true);

    // =========================
    // 1. สร้าง Incident ก่อน
    // =========================
    const incidentPayload = {
      car_id: carID,
      date_time: new Date(accidentDate).toISOString(),
      location: location.trim(),
      description: description.trim(),
      type: accidentType,
    };

    const incidentResponse = await fetch(
      "http://localhost:8080/api/incidents",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(incidentPayload),
      }
    );

    const incidentText = await incidentResponse.text();

    let incidentResult;

    try {
      incidentResult = JSON.parse(incidentText);
    } catch {
      console.error("Incident response:", incidentText);

      throw new Error(
        "Backend ส่ง response ที่ไม่ใช่ JSON"
      );
    }

    if (!incidentResponse.ok || !incidentResult.success) {
      throw new Error(
        incidentResult.error ||
          "ไม่สามารถบันทึกเหตุการณ์ได้"
      );
    }

    const accidentID = incidentResult.accident_id;

    // =========================
    // 2. Upload รูป Supabase
    // =========================
    let imageURLs: string[] = [];

    if (selectedFiles.length > 0) {
      imageURLs = await uploadImages(accidentID);
    }

    // =========================
    // 3. บันทึก URL รูป
    // =========================
    if (imageURLs.length > 0) {
      const imageResponse = await fetch(
        `http://localhost:8080/api/incidents/${accidentID}/images`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            image_urls: imageURLs,
          }),
        }
      );

      const imageText = await imageResponse.text();

      let imageResult;

      try {
        imageResult = JSON.parse(imageText);
      } catch {
        console.error("Image response:", imageText);

        throw new Error(
          "Backend ส่ง response รูปภาพที่ไม่ใช่ JSON"
        );
      }

      if (!imageResponse.ok || !imageResult.success) {
        throw new Error(
          imageResult.error ||
            "บันทึกข้อมูลรูปภาพไม่สำเร็จ"
        );
      }
    }

    setSnackbarMsg(
      `✅ บันทึกสำเร็จ เลขที่ ${accidentID}`
    );

    setOpenSnackbar(true);

    handleResetForm();

if (accidentData.fromReturnCar) {
  setTimeout(() => {
    navigate('/ReturnCar', { 
      state: { 
        autoSearchContract: accidentData.contractId 
      } 
    });
  }, 1500);
}

  } catch (error) {
    console.error("Create incident error:", error);

    setSnackbarMsg(
      `❌ ${
        error instanceof Error
          ? error.message
          : "เกิดข้อผิดพลาด"
      }`
    );

    setOpenSnackbar(true);

  } finally {
    setIsSubmitting(false);
  }
};

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "#F4F5F7",
        pb: 6,
        width: "100%",
        fontFamily: "sans-serif",
      }}
    >
      <Box
        sx={{
          p: {
            xs: 2,
            md: "24px",
          },

          width: "100%",
          maxWidth: "none",
          mx: "auto",
        }}
      >
        <Box
          component="form"
          onSubmit={handleSubmit}
        >
          <Grid container spacing={3}>

            {/* ================= ฝั่งซ้าย ================= */}

            <Grid size={{ xs: 12, lg: 8 }}>

              {/* ================= ข้อมูลรถ ================= */}

              <Paper
                sx={{
                  p: "24px",
                  borderRadius: "12px",
                  mb: "20px",
                  border: "1px solid #E5E7EB",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                  bgcolor: "#FFFFFF",
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    mb: "20px",
                    pb: "12px",
                  }}
                >
                  <Box
                    sx={{
                      color: "#e11d48",
                      display: "flex",
                    }}
                  >
                    <CarIcon sx={{ fontSize: 28 }} />
                  </Box>

                  <Box>
                    <Typography
                      variant="subtitle2"
                      sx={{
                        fontWeight: "bold",
                        fontSize: "18px",
                        color: "#1F2937",
                      }}
                    >
                      ข้อมูลรถและผู้เช่า
                    </Typography>
                  </Box>
                </Box>

                {/* Search */}

                {!accidentData.addEvidenceOnly && (
                  <Box
                    sx={{
                      display: "flex",
                      gap: "12px",
                      mb: "16px",
                    }}
                  >
                    <TextField
                      fullWidth
                      size="small"
                      placeholder="ค้นหาด้วยป้ายทะเบียน หรือรหัสสัญญา..."
                      value={searchCar}
                      onChange={(e) =>
                        setSearchCar(e.target.value)
                      }
                      onKeyDown={handleKeyDown}
                      slotProps={{
                        input: {
                          startAdornment: (
                            <SearchIcon
                              fontSize="small"
                              style={{
                                marginRight: 8,
                                color: "#9CA3AF",
                              }}
                            />
                          ),
                        },
                      }}
                      sx={{
                        bgcolor: "#FAFAFA",

                        "& .MuiOutlinedInput-root": {
                          borderRadius: "8px",
                        },
                      }}
                    />

                    <Button
                      variant="contained"
                      onClick={executeSearch}
                      sx={{
                        bgcolor: "#e11d48",
                        color: "#fff",
                        borderRadius: "10px",
                        fontWeight: 700,
                        textTransform: "none",
                        minWidth: "100px",
                        boxShadow: "0 8px 20px rgba(225, 29, 72, 0.25)",

                        "&:hover": {
                          bgcolor: "#be123c",
                          boxShadow: "0 8px 20px rgba(190, 18, 60, 0.22)",
                        },
                      }}
                    >
                      ค้นหา
                    </Button>
                  </Box>
                )}

                <Grid container spacing={2}>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: "bold",
                        color: "#4B5563",
                        fontSize: "12px",
                        display: "block",
                        mb: "6px",
                      }}
                    >
                      ทะเบียนรถ
                    </Typography>

                    <TextField
                      fullWidth
                      size="small"
                      value={licensePlate}
                      slotProps={{
                        input: {
                          readOnly: true,
                        },
                      }}
                      sx={{
                        bgcolor: "#F9FAFB",

                        "& .MuiOutlinedInput-root": {
                          borderRadius: "8px",
                        },
                      }}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: "bold",
                        color: "#4B5563",
                        fontSize: "12px",
                        display: "block",
                        mb: "6px",
                      }}
                    >
                      หมายเลขการจอง / สัญญา
                    </Typography>

                    <TextField
                      fullWidth
                      size="small"
                      value={bookingNo}
                      slotProps={{
                        input: {
                          readOnly: true,
                        },
                      }}
                      sx={{
                        bgcolor: "#F9FAFB",

                        "& .MuiOutlinedInput-root": {
                          borderRadius: "8px",
                        },
                      }}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: "bold",
                        color: "#4B5563",
                        fontSize: "12px",
                        display: "block",
                        mb: "6px",
                      }}
                    >
                      ชื่อลูกค้า / ผู้ขับขี่
                    </Typography>

                    <TextField
                      fullWidth
                      size="small"
                      value={customerName}
                      slotProps={{
                        input: {
                          readOnly: true,
                        },
                      }}
                      sx={{
                        bgcolor: "#F9FAFB",

                        "& .MuiOutlinedInput-root": {
                          borderRadius: "8px",
                        },
                      }}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: "bold",
                        color: "#4B5563",
                        fontSize: "12px",
                        display: "block",
                        mb: "6px",
                      }}
                    >
                      เบอร์โทรศัพท์
                    </Typography>

                    <TextField
                      fullWidth
                      size="small"
                      value={phone}
                      slotProps={{
                        input: {
                          readOnly: true,
                        },
                      }}
                      sx={{
                        bgcolor: "#F9FAFB",

                        "& .MuiOutlinedInput-root": {
                          borderRadius: "8px",
                        },
                      }}
                    />
                  </Grid>

                </Grid>
              </Paper>

              {/* ================= รายละเอียดอุบัติเหตุ ================= */}

              <Paper
                sx={{
                  p: "24px",
                  borderRadius: "12px",
                  mb: "20px",
                  border: "1px solid #E5E7EB",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                  bgcolor: "#FFFFFF",
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    mb: "20px",
                    pb: "12px",
                  }}
                >
                  <Box
                    sx={{
                      color: "#e11d48",
                      display: "flex",
                    }}
                  >
                    <FileTextIcon sx={{ fontSize: 28 }} />
                  </Box>

                  <Typography
                    variant="subtitle2"
                    sx={{
                      fontWeight: "bold",
                      fontSize: "18px",
                      color: "#1F2937",
                    }}
                  >
                    ข้อมูลรายละเอียดอุบัติเหตุ
                  </Typography>
                </Box>

                <Grid
                  container
                  spacing={2}
                  sx={{
                    mb: "16px",
                  }}
                >
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: "bold",
                        color: "#4B5563",
                        fontSize: "12px",
                        display: "block",
                        mb: "6px",
                      }}
                    >
                      วัน-เวลาที่เกิดเหตุ *
                    </Typography>

                    <TextField
                      type="datetime-local"
                      fullWidth
                      size="small"
                      disabled={Boolean(accidentData.addEvidenceOnly)}
                      value={accidentDate}
                      onChange={(e) =>
                        setAccidentDate(e.target.value)
                      }
                      slotProps={{
                        htmlInput: {
                          min: rentalStartDate || undefined,
                        },
                      }}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: "bold",
                        color: "#4B5563",
                        fontSize: "12px",
                        display: "block",
                        mb: "6px",
                      }}
                    >
                      ระดับความเสียหาย / ประเภทอุบัติเหตุ *
                    </Typography>

                    <TextField
                      select
                      fullWidth
                      size="small"
                      disabled={Boolean(accidentData.addEvidenceOnly)}
                      value={accidentType}
                      onChange={(e) =>
                        setAccidentType(e.target.value)
                      }
                    >
                      <MenuItem value="minor">
                        เล็กน้อย (ขูดขีดเบา)
                      </MenuItem>

                      <MenuItem value="moderate">
                        ปานกลาง (มีรอยบุบ/เสียหาย)
                      </MenuItem>

                      <MenuItem value="major">
                        รุนแรง (โครงสร้างเสียหาย)
                      </MenuItem>
                    </TextField>
                  </Grid>
                </Grid>

                <Box sx={{ mb: "16px" }}>
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: "bold",
                      color: "#4B5563",
                      fontSize: "12px",
                      display: "block",
                      mb: "6px",
                    }}
                  >
                    สถานที่เกิดเหตุ *
                  </Typography>

                  <TextField
                    fullWidth
                    size="small"
                    placeholder="ระบุสถานที่ หรือจุดเกิดเหตุ..."
                    value={location}
                    onChange={(e) =>
                      setLocation(e.target.value)
                    }
                    slotProps={{
                      input: {
                        startAdornment: (
                          <MapPinIcon
                            fontSize="small"
                            style={{
                              marginRight: 8,
                              color: "#9CA3AF",
                            }}
                          />
                        ),
                      },
                    }}
                  />
                </Box>

                <Box>
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: "bold",
                      color: "#4B5563",
                      fontSize: "12px",
                      display: "block",
                      mb: "6px",
                    }}
                  >
                    อธิบายเหตุการณ์คร่าวๆ *
                  </Typography>

                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    placeholder="เช่น ถอยชนเสาปูนบริเวณลานจอดรถ..."
                    value={description}
                    onChange={(e) =>
                      setDescription(e.target.value)
                    }
                  />
                </Box>
              </Paper>

              {/* ================= Upload ================= */}

              <Paper
                sx={{
                  p: "24px",
                  borderRadius: "12px",
                  border: "1px solid #E5E7EB",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                  bgcolor: "#FFFFFF",
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    mb: "20px",
                    pb: "12px",
                  }}
                >
                  <Box
                    sx={{
                      color: "#e11d48",
                      display: "flex",
                    }}
                  >
                    <UploadIcon sx={{ fontSize: 28 }} />
                  </Box>

                  <Box>
                    <Typography
                      variant="subtitle2"
                      sx={{
                        fontWeight: "bold",
                        fontSize: "18px",
                        color: "#1F2937",
                      }}
                    >
                      แนบภาพถ่ายหลักฐาน / จุดเสียหาย
                      <Box component="span" sx={{ color: "#e11d48", ml: 0.5 }}>
                        *
                      </Box>
                    </Typography>

                    <Typography
                      variant="caption"
                      sx={{
                        color: "#9CA3AF",
                        fontSize: "12px",
                      }}
                    >
                      อัปโหลดรูปภาพสภาพรถหรือจุดเกิดเหตุทั้งหมด
                      (รองรับหลายไฟล์)
                    </Typography>
                  </Box>
                </Box>

                <Box
                  component="label"
                  sx={{
                    display: "block",
                    border: "1.5px dashed #D1D5DB",
                    borderRadius: "8px",
                    p: "32px",
                    textAlign: "center",
                    bgcolor: "#FAFAFA",
                    cursor: "pointer",

                    "&:hover": {
                      bgcolor: "#F3F4F6",
                      borderColor: "#9CA3AF",
                    },
                  }}
                >
                  <input
                    type="file"
                    hidden
                    multiple
                    accept="image/png,image/jpeg,image/jpg"
                    onChange={(e) => {
                      if (e.target.files) {
                        setSelectedFiles(
                          Array.from(e.target.files)
                        );
                      }
                    }}
                  />

                  <Box
                    sx={{
                      display: "inline-flex",
                      p: "12px",
                      bgcolor: "#FFFFFF",
                      borderRadius: "50%",
                      color: "#e11d48",
                      mb: "12px",
                    }}
                  >
                    <UploadIcon />
                  </Box>

                  <Typography
                    variant="subtitle2"
                    sx={{
                      fontWeight: "bold",
                      color: "#1F2937",
                      fontSize: "14px",
                      mb: "4px",
                    }}
                  >
                    คลิกเพื่ออัปโหลดรูปภาพ
                  </Typography>

                  <Typography
                    variant="caption"
                    sx={{
                      color: "#9CA3AF",
                      fontSize: "12px",
                    }}
                  >
                    PNG, JPG หรือ JPEG
                    (สามารถเลือกได้หลายรูปพร้อมกัน)
                  </Typography>

                  {selectedFiles.length > 0 && (
                    <Typography
                      variant="caption"
                      sx={{
                        display: "block",
                        mt: 1,
                        color: "#16A34A",
                        fontWeight: "bold",
                      }}
                    >
                      เลือกแล้ว {selectedFiles.length} รูป
                    </Typography>
                  )}
                </Box>
              </Paper>

            </Grid>

            {/* ================= ฝั่งขวา ================= */}

            <Grid size={{ xs: 12, lg: 4 }}>
              <Box
                sx={{
                  position: "sticky",
                  top: "24px",
                }}
              >
                <Paper
                  sx={{
                    p: "24px",
                    borderRadius: "12px",
                    bgcolor: "#FFFFFF",
                    border: "1px solid #E5E7EB",
                  }}
                >
                  <Typography
                    variant="subtitle1"
                    sx={{
                      fontWeight: "bold",
                      fontSize: "18px",
                      mb: "16px",
                    }}
                  >
                    สรุปข้อมูล
                  </Typography>

                  <Box
                    sx={{
                      p: "16px",
                      mb: "16px",
                      bgcolor: "#FAFAFA",
                      borderRadius: "8px",
                    }}
                  >
                    <Typography variant="caption">
                      ทะเบียนรถ: <b>{licensePlate || "-"}</b>
                    </Typography>

                    <br />

                    <Typography variant="caption">
                      หมายเลขการจอง: <b>{bookingNo || "-"}</b>
                    </Typography>

                    <br />

                    <Typography variant="caption">
                      ผู้ขับขี่: <b>{customerName || "-"}</b>
                    </Typography>
                  </Box>

                  <Box
                    sx={{
                      display: "flex",
                      gap: "12px",
                    }}
                  >
                    <Button
                      type="button"
                      onClick={() => {
                        if (accidentData.addEvidenceOnly && accidentData.editAccidentId) {
                          navigate(`/claim-review/${accidentData.editAccidentId}`);
                        } else {
                          handleResetForm();
                        }
                      }}
                      variant="outlined"
                      fullWidth
                      startIcon={<CloseIcon />}
                      sx={{
                        color: "#475569",
                        borderColor: "#cbd5e1",
                        borderRadius: "10px",
                        fontWeight: 700,
                        textTransform: "none",
                        "&:hover": {
                          borderColor: "#e11d48",
                          color: "#e11d48",
                          bgcolor: "#fff1f2",
                        },
                      }}
                    >
                      ยกเลิก
                    </Button>

                    <Button
                      type="submit"
                      variant="contained"
                      fullWidth
                      disabled={isSubmitting}
                      startIcon={<SendIcon />}
                      sx={{
                        bgcolor: "#e11d48",
                        color: "#ffffff",
                        borderRadius: "10px",
                        fontWeight: 700,
                        textTransform: "none",
                        boxShadow: "0 8px 20px rgba(225, 29, 72, 0.25)",

                        "&:hover": {
                          bgcolor: "#be123c",
                          boxShadow: "0 8px 20px rgba(190, 18, 60, 0.22)",
                        },
                      }}
                    >
                      {isSubmitting
                        ? "กำลังบันทึก..."
                        : accidentData.addEvidenceOnly
                        ? "บันทึกข้อมูลเพิ่มเติม"
                        : "บันทึกเหตุการณ์"}
                    </Button>
                  </Box>
                </Paper>
              </Box>
            </Grid>

          </Grid>
        </Box>
      </Box>

      <Snackbar
        open={openSnackbar}
        autoHideDuration={3000}
        onClose={() => setOpenSnackbar(false)}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "center",
        }}
      >
        <Alert
          severity={
            snackbarMsg.includes("❌")
              ? "error"
              : "success"
          }
          variant="filled"
          onClose={() => setOpenSnackbar(false)}
        >
          {snackbarMsg}
        </Alert>
      </Snackbar>

    </Box>
  );
}