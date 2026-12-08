import { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Paper,
  Button,
  Chip,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  CircularProgress,
  Divider,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import SendIcon from "@mui/icons-material/Send";

// --- Interface Data Types ---
export interface KPIMetrics {
  total_net_revenue: number;
  active_rentals_count: number;
  total_fleet_count: number;
  fleet_utilization_rate: number;
}

export interface RevenueBreakdown {
  base_rental_revenue: number;
  total_late_fee: number;
  total_fuel_fee: number;
  total_damage_fee: number;
  total_refunded: number;
  payment_method_split: Record<string, number>;
}

export interface TopPerformingModel {
  model_name: string;
  brand: string;
  total_revenue: number;
  total_trips: number;
}

export interface FleetOverview {
  status_distribution: Record<string, number>;
  category_distribution: Record<string, number>;
  top_revenue_models: TopPerformingModel[];
}

export interface TopPromotion {
  promotion_code: string;
  used_count: number;
}

export interface LocationStat {
  location_name: string;
  booking_count: number;
}

export interface CustomerInsights {
  member_count: number;
  guest_count: number;
  top_promotions: TopPromotion[];
  top_pickup_locations: LocationStat[];
}

export interface ExpiringInsurance {
  license_plate: string;
  insurance_company: string;
  policy_no: string;
  end_date: string;
}

export interface RiskAndHealth {
  total_incidents_this_month: number;
  pending_claims_count: number;
  expiring_insurances: ExpiringInsurance[];
}

export interface PendingActions {
  unverified_slips_count: number;
  pending_fine_waivers_count: number;
  pending_change_cancel_count: number;
  pending_identity_verif_count: number;
}

export interface DashboardData {
  metrics: KPIMetrics;
  revenue_stream: RevenueBreakdown;
  fleet_overview: FleetOverview;
  customer_insights: CustomerInsights;
  risk_and_health: RiskAndHealth;
  pending_actions: PendingActions;
}

// --- API Service Function ---
const getDashboardSummary = async (): Promise<DashboardData> => {
  const response = await fetch("http://localhost:8080/api/v1/dashboard/summary", {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const res = await response.json();
  return res.data;
};

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = () => {
    setLoading(true);
    getDashboardSummary()
      .then((res: DashboardData) => {
        setData(res);
        setLoading(false);
      })
      .catch((err: Error) => {
        setError(err.message || "เกิดข้อผิดพลาดในการโหลดข้อมูล");
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <Box sx={{ display: "flex", height: "80vh", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 2.5 }}>
        <CircularProgress sx={{ color: "#CD0D13" }} size={45} />
        <Typography sx={{ color: "#6B7280", fontSize: "0.95rem", fontWeight: 500 }}>
          กำลังดึงข้อมูลแดชบอร์ด...
        </Typography>
      </Box>
    );
  }

  if (error || !data) {
    return (
      <Box sx={{ p: 5, m: 4, bgcolor: "#FEF2F2", border: "1px solid #FECACA", borderRadius: "20px", textAlign: "center" }}>
        <Typography sx={{ color: "#DC2626", fontWeight: 600, fontSize: "1rem" }}>
          {error || "ไม่สามารถเชื่อมต่อข้อมูลได้"}
        </Typography>
      </Box>
    );
  }

  const { metrics, revenue_stream, fleet_overview, customer_insights, risk_and_health, pending_actions } = data;

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#F8F9FA", p: { xs: 3, md: 5 }, maxWidth: "1680px", mx: "auto" }}>
      {/* 1. Header Section with Styled Action Buttons */}
      <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, justifyContent: "space-between", alignItems: { sm: "center" }, mb: 4, gap: 2.5 }}>
        <Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 1 }}>
            <Typography variant="h5" sx={{ fontWeight: 900, color: "#0F172A", letterSpacing: -0.5 }}>
              ภาพรวมระบบ CAR<Box component="span" sx={{ color: "#CD0D13" }}>RENT</Box>
            </Typography>
            <Chip
              label="สิทธิ์: ผู้บริหาร (Executive)"
              size="small"
              sx={{ bgcolor: "#FEE2E2", color: "#CD0D13", fontWeight: 700, fontSize: "0.75rem", border: "1px solid #FECACA", borderRadius: "8px", px: 0.5 }}
            />
          </Box>
          <Typography variant="body2" sx={{ color: "#64748B", fontSize: "0.9rem" }}>
            รายงานข้อมูลสถานะธุรกิจ อัตราการใช้งานรถ และกระแสเงินสดแบบเรียลไทม์
          </Typography>
        </Box>

        {/* Action Button Group */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
          {/* ปุ่มสไตล์ Outline (รีเฟรชข้อมูล) */}
          <Button
            variant="outlined"
            startIcon={<RefreshIcon sx={{ fontSize: "1.15rem !important" }} />}
            onClick={fetchDashboard}
            sx={{
              color: "#0F172A",
              borderColor: "#1E293B",
              borderWidth: "1.5px",
              bgcolor: "#FFFFFF",
              borderRadius: "10px",
              px: 2.5,
              py: 0.8,
              fontWeight: 700,
              fontSize: "0.9rem",
              textTransform: "none",
              boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
              "&:hover": {
                bgcolor: "#F8FAFC",
                borderColor: "#0F172A",
                borderWidth: "1.5px",
              },
            }}
          >
            รีเฟรชข้อมูล
          </Button>

          {/* ปุ่มสไตล์ Filled สีแดง Crimson Red (ส่งออกรายงานสรุป) */}
          <Button
            variant="contained"
            startIcon={
              <SendIcon
                sx={{
                  fontSize: "1.05rem !important",
                  transform: "rotate(-25deg)",
                  mb: 0.2,
                }}
              />
            }
            onClick={() => window.print()}
            sx={{
              bgcolor: "#CD0D13",
              color: "#FFFFFF",
              borderRadius: "10px",
              px: 3,
              py: 0.8,
              fontWeight: 700,
              fontSize: "0.9rem",
              textTransform: "none",
              boxShadow: "0 2px 8px rgba(205, 13, 19, 0.3)",
              "&:hover": {
                bgcolor: "#B00B10",
                boxShadow: "0 4px 12px rgba(205, 13, 19, 0.4)",
              },
            }}
          >
            ออกรายงานสรุป
          </Button>
        </Box>
      </Box>

      {/* 2. Pending Actions Alert Bar */}
      {(pending_actions.unverified_slips_count > 0 ||
        pending_actions.pending_fine_waivers_count > 0 ||
        pending_actions.pending_change_cancel_count > 0) && (
        <Paper
          elevation={0}
          sx={{
            p: 3,
            mb: 4,
            bgcolor: "#FFFBEB",
            border: "1px solid #FDE68A",
            borderLeft: "6px solid #D97706",
            borderRadius: "16px",
            boxShadow: "0 2px 4px rgba(217, 119, 6, 0.05)",
          }}
        >
          <Typography sx={{ fontWeight: 700, color: "#92400E", fontSize: "0.9rem", mb: 1 }}>
            ⚠️ รายการรอดำเนินการจากเจ้าหน้าที่:
          </Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 3.5 }}>
            <Typography sx={{ color: "#B45309", fontSize: "0.85rem" }}>
              • สลิปรอตรวจ: <strong>{pending_actions.unverified_slips_count}</strong> ใบ
            </Typography>
            <Typography sx={{ color: "#B45309", fontSize: "0.85rem" }}>
              • ขอยกเว้นค่าปรับ: <strong>{pending_actions.pending_fine_waivers_count}</strong> คำขอ
            </Typography>
            <Typography sx={{ color: "#B45309", fontSize: "0.85rem" }}>
              • ขอเปลี่ยน/ยกเลิก: <strong>{pending_actions.pending_change_cancel_count}</strong> คำขอ
            </Typography>
          </Box>
        </Paper>
      )}

      {/* 3. Top 4 KPI Metric Cards */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(4, 1fr)" },
          gap: 3,
          mb: 4,
        }}
      >
        <Paper elevation={0} sx={{ p: 3.5, borderRadius: "20px", border: "1px solid #E2E8F0", bgcolor: "#FFFFFF", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <Typography sx={{ fontSize: "0.8rem", color: "#64748B", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5 }}>
            รายได้สุทธิรวม (Net Revenue)
          </Typography>
          <Typography variant="h4" sx={{ fontWeight: 900, color: "#0F172A", my: 1.5, letterSpacing: -0.5 }}>
            ฿{metrics.total_net_revenue.toLocaleString("th-TH", { minimumFractionDigits: 2 })}
          </Typography>
          <Typography sx={{ fontSize: "0.8rem", color: "#059669", fontWeight: 600 }}>
            ✓ หักยอดเงินคืนแล้ว
          </Typography>
        </Paper>

        <Paper elevation={0} sx={{ p: 3.5, borderRadius: "20px", border: "1px solid #E2E8F0", bgcolor: "#FFFFFF", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <Typography sx={{ fontSize: "0.8rem", color: "#64748B", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5 }}>
            สัญญาเช่าที่กำลังใช้งาน
          </Typography>
          <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, my: 1.5 }}>
            <Typography variant="h3" sx={{ fontWeight: 900, color: "#2563EB", lineHeight: 1 }}>
              {metrics.active_rentals_count}
            </Typography>
            <Typography sx={{ color: "#94A3B8", fontSize: "0.95rem", fontWeight: 500 }}>
              / {metrics.total_fleet_count} คัน
            </Typography>
          </Box>
          <Typography sx={{ fontSize: "0.8rem", color: "#3B82F6", fontWeight: 600 }}>
            สัญญา Active ในระบบ
          </Typography>
        </Paper>

        <Paper elevation={0} sx={{ p: 3.5, borderRadius: "20px", border: "1px solid #E2E8F0", bgcolor: "#FFFFFF", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <Typography sx={{ fontSize: "0.8rem", color: "#64748B", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5 }}>
            อัตราการใช้งานรถ (Utilization)
          </Typography>
          <Typography variant="h3" sx={{ fontWeight: 900, color: "#CD0D13", my: 1.5, lineHeight: 1 }}>
            {metrics.fleet_utilization_rate.toFixed(1)}%
          </Typography>
          <Typography sx={{ fontSize: "0.8rem", color: "#64748B", fontWeight: 500 }}>
            สัดส่วนรถที่ถูกปล่อยเช่า
          </Typography>
        </Paper>

        <Paper elevation={0} sx={{ p: 3.5, borderRadius: "20px", border: "1px solid #E2E8F0", bgcolor: "#FFFFFF", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <Typography sx={{ fontSize: "0.8rem", color: "#64748B", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5 }}>
            อุบัติเหตุเดือนนี้
          </Typography>
          <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, my: 1.5 }}>
            <Typography variant="h3" sx={{ fontWeight: 900, color: "#1E293B", lineHeight: 1 }}>
              {risk_and_health.total_incidents_this_month}
            </Typography>
            <Typography sx={{ color: "#94A3B8", fontSize: "0.95rem", fontWeight: 500 }}>เคส</Typography>
          </Box>
          <Typography sx={{ fontSize: "0.8rem", color: "#E11D48", fontWeight: 600 }}>
            รอเคลม {risk_and_health.pending_claims_count} รายการ
          </Typography>
        </Paper>
      </Box>

      {/* 4. Financial Summary (Dark Card) & Fleet Status */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "1.85fr 1fr" },
          gap: 3.5,
          mb: 4,
        }}
      >
        {/* Dark Financial Card */}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 3, md: 4 },
            borderRadius: "20px",
            bgcolor: "#0F172A",
            color: "#FFFFFF",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            boxShadow: "0 8px 24px rgba(15, 23, 42, 0.12)",
          }}
        >
          <Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
              <Typography sx={{ fontSize: "0.85rem", fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: 1 }}>
                โครงสร้างรายได้และค่าธรรมเนียม
              </Typography>
              <Chip
                label="Financial Summary"
                size="small"
                sx={{ bgcolor: "rgba(255,255,255,0.12)", color: "#E2E8F0", fontSize: "0.75rem", fontWeight: 600, borderRadius: "6px" }}
              />
            </Box>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(4, 1fr)" },
                gap: 2.5,
              }}
            >
              <Box sx={{ p: 2.5, bgcolor: "rgba(255,255,255,0.04)", borderRadius: "14px", border: "1px solid rgba(255,255,255,0.08)", textAlign: "center" }}>
                <Typography sx={{ fontSize: "0.8rem", color: "#94A3B8", mb: 0.5 }}>ค่าเช่าหลัก</Typography>
                <Typography sx={{ fontSize: "1.2rem", fontWeight: 800, color: "#FFFFFF" }}>
                  ฿{revenue_stream.base_rental_revenue.toLocaleString()}
                </Typography>
              </Box>
              <Box sx={{ p: 2.5, bgcolor: "rgba(255,255,255,0.04)", borderRadius: "14px", border: "1px solid rgba(255,255,255,0.08)", textAlign: "center" }}>
                <Typography sx={{ fontSize: "0.8rem", color: "#FCD34D", mb: 0.5 }}>ค่าปรับคืนช้า</Typography>
                <Typography sx={{ fontSize: "1.2rem", fontWeight: 800, color: "#FDE68A" }}>
                  ฿{revenue_stream.total_late_fee.toLocaleString()}
                </Typography>
              </Box>
              <Box sx={{ p: 2.5, bgcolor: "rgba(255,255,255,0.04)", borderRadius: "14px", border: "1px solid rgba(255,255,255,0.08)", textAlign: "center" }}>
                <Typography sx={{ fontSize: "0.8rem", color: "#93C5FD", mb: 0.5 }}>ค่าน้ำมัน</Typography>
                <Typography sx={{ fontSize: "1.2rem", fontWeight: 800, color: "#BFDBFE" }}>
                  ฿{revenue_stream.total_fuel_fee.toLocaleString()}
                </Typography>
              </Box>
              <Box sx={{ p: 2.5, bgcolor: "rgba(255,255,255,0.04)", borderRadius: "14px", border: "1px solid rgba(255,255,255,0.08)", textAlign: "center" }}>
                <Typography sx={{ fontSize: "0.8rem", color: "#FDA4AF", mb: 0.5 }}>ค่าเสียหาย</Typography>
                <Typography sx={{ fontSize: "1.2rem", fontWeight: 800, color: "#FECDD3" }}>
                  ฿{revenue_stream.total_damage_fee.toLocaleString()}
                </Typography>
              </Box>
            </Box>
          </Box>

          <Box sx={{ mt: 4, pt: 3, borderTop: "1px solid rgba(255,255,255,0.1)", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 2 }}>
            <Typography sx={{ fontSize: "0.8rem", color: "#94A3B8" }}>ช่องทางชำระเงินที่ได้รับ:</Typography>
            {(Object.entries(revenue_stream.payment_method_split || {}) as [string, number][]).map(([method, amount]) => (
              <Chip
                key={method}
                label={`${method}: ฿${Number(amount).toLocaleString()}`}
                size="small"
                sx={{ bgcolor: "rgba(255,255,255,0.1)", color: "#34D399", fontWeight: 700, fontSize: "0.8rem", py: 1.5 }}
              />
            ))}
          </Box>
        </Paper>

        {/* Fleet Status */}
        <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, borderRadius: "20px", border: "1px solid #E2E8F0", bgcolor: "#FFFFFF", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <Box>
            <Typography sx={{ fontSize: "0.95rem", fontWeight: 800, color: "#0F172A", mb: 3 }}>
              สถานะความพร้อมของรถ
            </Typography>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              {(Object.entries(fleet_overview.status_distribution || {}) as [string, number][]).map(([status, count]) => (
                <Box key={status} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", pb: 1.5, borderBottom: "1px solid #F1F5F9" }}>
                  <Typography sx={{ fontSize: "0.9rem", color: "#475569", fontWeight: 600 }}>{status}</Typography>
                  <Chip label={`${count} คัน`} size="small" sx={{ bgcolor: "#F1F5F9", fontWeight: 700, fontSize: "0.8rem", color: "#1E293B" }} />
                </Box>
              ))}
            </Box>
          </Box>

          <Box sx={{ mt: 3, pt: 2.5, borderTop: "1px solid #F1F5F9" }}>
            <Typography sx={{ fontSize: "0.8rem", color: "#94A3B8", mb: 1.5, fontWeight: 500 }}>
              แบ่งตามหมวดหมู่ (Categories):
            </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
              {(Object.entries(fleet_overview.category_distribution || {}) as [string, number][]).map(([cat, count]) => (
                <Chip key={cat} label={`${cat} (${count})`} size="small" variant="outlined" sx={{ fontSize: "0.75rem", borderColor: "#CBD5E1", color: "#475569" }} />
              ))}
            </Box>
          </Box>
        </Paper>
      </Box>

      {/* 5. Top Models & Customer Analytics */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "1.85fr 1fr" },
          gap: 3.5,
          mb: 4,
        }}
      >
        {/* Top 5 Car Models Table */}
        <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, borderRadius: "20px", border: "1px solid #E2E8F0", bgcolor: "#FFFFFF" }}>
          <Typography sx={{ fontSize: "0.95rem", fontWeight: 800, color: "#0F172A", mb: 2.5 }}>
            5 อันดับรุ่นรถที่สร้างรายได้สูงสุด
          </Typography>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ color: "#94A3B8", fontSize: "0.8rem", fontWeight: 700, py: 2, borderBottom: "2px solid #F1F5F9" }}>รุ่น / แบรนด์</TableCell>
                <TableCell align="center" sx={{ color: "#94A3B8", fontSize: "0.8rem", fontWeight: 700, py: 2, borderBottom: "2px solid #F1F5F9" }}>จำนวนเที่ยวที่จอง</TableCell>
                <TableCell align="right" sx={{ color: "#94A3B8", fontSize: "0.8rem", fontWeight: 700, py: 2, borderBottom: "2px solid #F1F5F9" }}>รายได้สะสม</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {fleet_overview.top_revenue_models?.map((model: TopPerformingModel, idx: number) => (
                <TableRow key={idx} hover sx={{ "&:last-child td, &:last-child th": { border: 0 } }}>
                  <TableCell sx={{ fontWeight: 700, fontSize: "0.9rem", color: "#1E293B", py: 2.5 }}>
                    <Typography component="span" sx={{ color: "#94A3B8", mr: 1.5, fontSize: "0.85rem", fontWeight: 500 }}>
                      #{idx + 1}
                    </Typography>
                    {model.brand} {model.model_name}
                  </TableCell>
                  <TableCell align="center" sx={{ py: 2.5 }}>
                    <Chip label={`${model.total_trips} ครั้ง`} size="small" sx={{ bgcolor: "#F1F5F9", fontSize: "0.8rem", fontWeight: 600, color: "#475569" }} />
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 800, color: "#0F172A", fontSize: "0.95rem", py: 2.5 }}>
                    ฿{model.total_revenue.toLocaleString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>

        {/* Customer & Promo Stats */}
        <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, borderRadius: "20px", border: "1px solid #E2E8F0", bgcolor: "#FFFFFF", display: "flex", flexDirection: "column", gap: 3.5 }}>
          <Box>
            <Typography sx={{ fontSize: "0.95rem", fontWeight: 800, color: "#0F172A", mb: 2 }}>
              สัดส่วนกลุ่มลูกค้า
            </Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 2 }}>
              <Box sx={{ p: 2.5, bgcolor: "#FEF2F2", border: "1px solid #FECACA", borderRadius: "14px", textAlign: "center" }}>
                <Typography sx={{ fontSize: "0.8rem", color: "#CD0D13", fontWeight: 700, mb: 0.5 }}>สมาชิก (Member)</Typography>
                <Typography variant="h4" sx={{ fontWeight: 900, color: "#991B1B" }}>{customer_insights.member_count}</Typography>
              </Box>
              <Box sx={{ p: 2.5, bgcolor: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "14px", textAlign: "center" }}>
                <Typography sx={{ fontSize: "0.8rem", color: "#64748B", fontWeight: 700, mb: 0.5 }}>ทั่วไป (Guest)</Typography>
                <Typography variant="h4" sx={{ fontWeight: 900, color: "#1E293B" }}>{customer_insights.guest_count}</Typography>
              </Box>
            </Box>
          </Box>

          <Divider sx={{ borderColor: "#F1F5F9" }} />

          <Box>
            <Typography sx={{ fontSize: "0.85rem", fontWeight: 700, color: "#64748B", mb: 2, textTransform: "uppercase", letterSpacing: 0.5 }}>
              โปรโมชันยอดนิยม
            </Typography>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
              {customer_insights.top_promotions?.map((promo: TopPromotion, idx: number) => (
                <Box key={idx} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", p: 1.5, bgcolor: "#F8FAFC", border: "1px solid #F1F5F9", borderRadius: "10px" }}>
                  <Typography sx={{ fontWeight: 800, color: "#CD0D13", fontSize: "0.85rem" }}>{promo.promotion_code}</Typography>
                  <Typography sx={{ color: "#64748B", fontSize: "0.8rem", fontWeight: 500 }}>ใช้แล้ว {promo.used_count} ครั้ง</Typography>
                </Box>
              ))}
            </Box>
          </Box>
        </Paper>
      </Box>

      {/* 6. Expiring Insurance Watchlist */}
      {risk_and_health.expiring_insurances?.length > 0 && (
        <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, borderRadius: "20px", border: "1px solid #E2E8F0", bgcolor: "#FFFFFF" }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
            <Typography sx={{ fontSize: "0.95rem", fontWeight: 800, color: "#0F172A" }}>
              แจ้งเตือน: กรมธรรม์ประกันภัยที่ใกล้หมดอายุ (ภายใน 30 วัน)
            </Typography>
            <Chip
              label="ต้องต่ออายุ"
              size="small"
              sx={{ bgcolor: "#FEE2E2", color: "#CD0D13", fontWeight: 700, fontSize: "0.75rem", border: "1px solid #FECACA", borderRadius: "6px" }}
            />
          </Box>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ color: "#94A3B8", fontSize: "0.8rem", fontWeight: 700, py: 2, borderBottom: "2px solid #F1F5F9" }}>ทะเบียนรถ</TableCell>
                <TableCell sx={{ color: "#94A3B8", fontSize: "0.8rem", fontWeight: 700, py: 2, borderBottom: "2px solid #F1F5F9" }}>บริษัทประกัน</TableCell>
                <TableCell sx={{ color: "#94A3B8", fontSize: "0.8rem", fontWeight: 700, py: 2, borderBottom: "2px solid #F1F5F9" }}>เลขที่กรมธรรม์</TableCell>
                <TableCell align="right" sx={{ color: "#94A3B8", fontSize: "0.8rem", fontWeight: 700, py: 2, borderBottom: "2px solid #F1F5F9" }}>วันหมดอายุ</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {risk_and_health.expiring_insurances.map((item: ExpiringInsurance, idx: number) => (
                <TableRow key={idx} hover sx={{ "&:last-child td, &:last-child th": { border: 0 } }}>
                  <TableCell sx={{ fontWeight: 800, fontSize: "0.9rem", color: "#0F172A", py: 2.5 }}>{item.license_plate}</TableCell>
                  <TableCell sx={{ fontSize: "0.9rem", color: "#475569", py: 2.5 }}>{item.insurance_company}</TableCell>
                  <TableCell sx={{ fontSize: "0.85rem", color: "#94A3B8", py: 2.5 }}>{item.policy_no}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, color: "#DC2626", fontSize: "0.9rem", py: 2.5 }}>
                    {new Date(item.end_date).toLocaleDateString("th-TH")}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      )}
    </Box>
  );
}