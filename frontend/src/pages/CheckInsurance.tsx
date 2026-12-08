import { useState } from "react";
import { 
  Box, 
  Typography, 
  TextField, 
  Button, 
  MenuItem, 
  Paper, 
  Grid 
} from "@mui/material";
import { FileText, Car, CheckCircle, Save } from "lucide-react";
import Sidebar from "../components/Sidebar";
import { useParams } from "react-router-dom"; // เพิ่มการ import ตรงนี้

export default function CheckInsurance() {
  const { id } = useParams(); // รับค่า id ที่ส่งมาจากตาราง
  const [status, setStatus] = useState("ยื่นเรื่องเคลม");
  const [remark, setRemark] = useState("");

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    alert(`บันทึกสถานะเรียบร้อยสำหรับรายการที่: ${id}`); // แสดง id ที่ตรวจสอบ
  };

  return (
    <Box sx={{ display: "flex", height: "100vh", bgcolor: "#f9fafb" }}>
      <Sidebar />

      <Box sx={{ flex: 1, display: "flex", flexDirection: "column", overflowY: "auto" }}>
        
        {/* Top Header */}
        <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e5e7eb", px: 4, py: 2, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Typography variant="body2" color="text.secondary">
            ตรวจสอบกรมธรรม์และอัปเดตสถานะรถยนต์ <Box component="span" sx={{ mx: 1 }}>-</Box> <Box component="span" sx={{ color: "text.primary", fontWeight: 500 }}>เจ้าหน้าที่ประกันภัย</Box>
          </Typography>
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <Box sx={{ textAlign: "right" }}>
              <Typography variant="body2" sx={{ fontWeight: "bold", color: "text.primary" }}>Ravi Kumar</Typography>
              <Typography variant="caption" color="text.secondary">เจ้าหน้าที่ประกันภัย</Typography>
            </Box>
            <Box
              component="img"
              src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&q=80"
              alt="Profile"
              sx={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover", border: "1px solid #ccc" }}
            />
          </Box>
        </Box>

        {/* Content Body */}
        <Box component="main" sx={{ p: 4 }}>
          <Typography variant="h5" sx={{ fontWeight: "bold", mb: 3, color: "#111" }}>
            ตรวจสอบกรมธรรม์ (รายการที่: {id})
          </Typography>

          <Grid container spacing={3}>
            
            {/* คอลัมน์ซ้าย: ข้อมูลเหตุการณ์และหลักฐาน */}
            <Grid size={{ xs: 12, lg: 7 }}>
              <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: "1px solid #e5e7eb", bgcolor: "white", height: "100%" }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 3, fontWeight: 600, color: "#374151" }}>
                  <FileText size={18} color="red" />
                  <Typography variant="subtitle2" sx={{ fontWeight: "bold" }}>ข้อมูลเหตุการณ์และหลักฐาน</Typography>
                </Box>

                <Grid container spacing={2} sx={{ mb: 3 }}>
                  <Grid size={6}>
                    <Typography variant="caption" color="text.secondary">วันที่และเวลาเกิดเหตุ</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 500, color: "#111" }}>24 ก.ค. 2026 | 08:30 น.</Typography>
                  </Grid>
                  <Grid size={6}>
                    <Typography variant="caption" color="text.secondary">ชื่อลูกค้า</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 500, color: "#111" }}>สมชาย ใจดี</Typography>
                  </Grid>
                </Grid>

                <Box sx={{ mb: 3 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>รายละเอียดเหตุการณ์</Typography>
                  <Box sx={{ p: 2, bgcolor: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: 2, minHeight: 70 }}>
                    <Typography variant="body2" color="text.secondary">
                      ลูกค้าขับรถเฉี่ยวชนกับกำแพงขณะถอยจอดที่ลานจอดรถห้างสรรพสินค้า ไม่มีคู่กรณี และไม่มีผู้ได้รับบาดเจ็บ มีรอยถลอกที่กันชนหลังด้านซ้าย
                    </Typography>
                  </Box>
                </Box>

                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>รูปภาพหลักฐาน</Typography>
                  <Grid container spacing={2}>
                    <Grid size={6}>
                      <Box
                        component="img"
                        src="https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=400&q=80"
                        alt="Accident 1"
                        sx={{ width: "100%", height: 140, objectFit: "cover", borderRadius: 2, border: "1px solid #e5e7eb" }}
                      />
                    </Grid>
                    <Grid size={6}>
                      <Box
                        component="img"
                        src="https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=400&q=80"
                        alt="Accident 2"
                        sx={{ width: "100%", height: 140, objectFit: "cover", borderRadius: 2, border: "1px solid #e5e7eb" }}
                      />
                    </Grid>
                  </Grid>
                </Box>
              </Paper>
            </Grid>

            {/* คอลัมน์ขวา: ข้อมูลรถยนต์และกรมธรรม์ และ อัปเดตสถานะการเคลม */}
            <Grid size={{ xs: 12, lg: 5 }}>
              
              <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: "1px solid #e5e7eb", bgcolor: "white", mb: 3 }}>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, fontWeight: 600, color: "#374151" }}>
                    <Car size={18} color="red" />
                    <Typography variant="subtitle2" sx={{ fontWeight: "bold" }}>ข้อมูลรถยนต์และกรมธรรม์</Typography>
                  </Box>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, bgcolor: "#d1fae5", color: "#065f46", px: 1.5, py: 0.5, borderRadius: 2, fontSize: "12px", fontWeight: 600 }}>
                    <CheckCircle size={14} /> Active
                  </Box>
                </Box>
                {/* รายละเอียดกรมธรรม์ */}
                <Box sx={{ fontSize: "14px" }}>
                  <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.8, borderBottom: "1px solid #f3f4f6" }}>
                    <Typography variant="body2" color="text.secondary">รุ่นรถยนต์</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>Toyota Vios</Typography>
                  </Box>
                  <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.8, borderBottom: "1px solid #f3f4f6" }}>
                    <Typography variant="body2" color="text.secondary">ทะเบียน</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>งก 1234</Typography>
                  </Box>
                  <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.8, borderBottom: "1px solid #f3f4f6" }}>
                    <Typography variant="body2" color="text.secondary">บริษัทประกัน</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>ABC Insurance (Type 1)</Typography>
                  </Box>
                  <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.8, borderBottom: "1px solid #f3f4f6" }}>
                    <Typography variant="body2" color="text.secondary">เลขที่กรมธรรม์</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 500, bgcolor: "#f3f4f6", px: 1, borderRadius: 1 }}>POL - 889900</Typography>
                  </Box>
                  <Box sx={{ display: "flex", justifyContent: "space-between", pt: 0.8 }}>
                    <Typography variant="body2" color="text.secondary">ระยะเวลาความคุ้มครอง</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>24 ก.ค. 2025 - 24 ส.ค. 2026</Typography>
                  </Box>
                </Box>
              </Paper>

              <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: "1px solid #e5e7eb", bgcolor: "white" }}>
                <Typography variant="subtitle2" sx={{ fontWeight: "bold", mb: 2, color: "#374151" }}>อัปเดตสถานะการเคลม</Typography>

                <Box component="form" onSubmit={handleUpdate}>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.5 }}>สถานะปัจจุบัน</Typography>
                    <TextField
                      select
                      fullWidth
                      size="small"
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                    >
                      <MenuItem value="ยื่นเรื่องเคลม">ยื่นเรื่องเคลม</MenuItem>
                      <MenuItem value="รออนุมัติ">รออนุมัติ</MenuItem>
                      <MenuItem value="อนุมัติเคลม">อนุมัติเคลม</MenuItem>
                      <MenuItem value="ปฏิเสธเคลม">ปฏิเสธเคลม</MenuItem>
                    </TextField>
                  </Box>

                  <Box sx={{ mb: 3 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.5 }}>บันทึกเพิ่มเติม</Typography>
                    <TextField
                      fullWidth
                      multiline
                      rows={3}
                      placeholder="พิมพ์หมายเหตุ..."
                      value={remark}
                      onChange={(e) => setRemark(e.target.value)}
                    />
                  </Box>

                  <Button
                    type="submit"
                    variant="contained"
                    color="error"
                    fullWidth
                    startIcon={<Save size={18} />}
                    sx={{ bgcolor: "#dc2626", borderRadius: 2, py: 1.2, textTransform: "none" }}
                  >
                    บันทึกสถานะ
                  </Button>
                </Box>
              </Paper>
            </Grid>
          </Grid>
        </Box>
      </Box>
    </Box>
  );
}