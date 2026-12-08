// frontend/src/components/AdminNavbar.tsx

import { useState, useEffect } from "react";

import {
  Box,
  Typography,
  Menu,
  MenuItem,
  Divider,
  ListItemIcon,
  ListItemText,
} from "@mui/material";

import { useLocation, useNavigate } from "react-router-dom";

import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";

import { useAuth } from "../auth/useAuth";

const getPositionLabel = (role: string, position?: string) => {
  if (position === "Insurance Officer") return "เจ้าหน้าที่ประกันภัย";
  if (position === "Service Staff") return "พนักงานบริการ";
  if (position === "Manager" || role === "Manager") return "ผู้จัดการ";
  if (role === "Admin") return "ผู้ดูแลระบบ";
  if (role === "Employee") return "พนักงานบริการ";
  return "ลูกค้า";
};

interface UserProfile {
  first_name: string;
  last_name: string;
  role: string;
  position?: string;
  email: string;
}

export default function AdminNavbar() {
  const location = useLocation();
  const navigate = useNavigate();

  const { logout } = useAuth();

  const [profile, setProfile] = useState<UserProfile>({
    first_name: "ผู้ใช้งาน",
    last_name: "ระบบ",
    role: "Employee",
    email: "",
  });

  // Dropdown
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const handleOpenMenu = (
    event: React.MouseEvent<HTMLElement>
  ) => {
    setAnchorEl(event.currentTarget);
  };

  const handleCloseMenu = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    handleCloseMenu();

    // logout ผ่าน AuthProvider
    logout();

    // ล้าง key เก่าที่อาจยังค้างอยู่
    localStorage.removeItem("role");
    localStorage.removeItem("user_role");

    sessionStorage.clear();

    navigate("/", { replace: true });
  };

  useEffect(() => {
    const userStr = localStorage.getItem("user");

    if (userStr) {
      try {
        const userObj = JSON.parse(userStr);

        // แสดงเฉพาะ Role หลังบ้าน
        if (
          userObj.role &&
          userObj.role.toLowerCase() !== "customer"
        ) {
          setProfile({
            first_name:
              userObj.first_name ||
              userObj.firstName ||
              "เจ้าหน้าที่",

            last_name:
              userObj.last_name ||
              userObj.lastName ||
              "",

            role:
              userObj.role ||
              userObj.Role ||
              "Employee",

            position:
              userObj.position ||
              userObj.Position ||
              "",

            email:
              userObj.email ||
              "",
          });
        }
      } catch (error) {
        console.error("Error reading user profile:", error);
      }
    }
  }, []);

  const getPageInfo = () => {
    const path = location.pathname;

    if (path === "/dashboard") {
      return {
        title: "แดชบอร์ด",
      };
    }

    if (path === "/contract") {
      return {
        title: "จัดการสัญญา",
      };
    }

    if (path === "/create-contract") {
      return {
        title: "สร้างสัญญาใหม่",
      };
    }

    if (path === "/Schedule") {
      return {
        title: "ควบคุมตารางเวลาจอง",
      };
    }

    if (path === "/payment") {
      return {
        title: "ชำระเงินและคืนมัดจำ",
      };
    }

    if (path === "/CarList") {
      return {
        title: "จัดการรถยนต์",
      };
    }

    if (path === "/new-accident") {
      return {
        title: "บันทึกข้อมูลและหลักฐานอุบัติเหตุ",
      };
    }

    if (
      path === "/AccidentList" ||
      path === "/accidentlist"
    ) {
      return {
        title: "รายการอุบัติเหตุ",
      };
    }

    if (path === "/ReturnCar") {
      return {
        title: "รับคืนรถและตรวจสภาพ",
      };
    }

    if (path === "/FineWaiverPage") {
      return {
        title: "คำร้องลดหย่อนค่าปรับ",
      };
    }

    if (
      path === "/InvoicePage" ||
      path === "/invoice"
    ) {
      return {
        title: "ใบเสร็จรับเงิน / ใบแจ้งหนี้",
      };
    }

    if (path === "/booking-requests") {
      return {
        title: "คำขอจองรถ",
      };
    }

    // Promotion
    if (path === "/promotions") {
      return {
        title: "จัดการโปรโมชั่น",
      };
    }

    if (path === "/promotions/create") {
      return {
        title: "สร้างโปรโมชั่น",
      };
    }

    if (
      path.startsWith("/promotions/") &&
      path.endsWith("/edit")
    ) {
      return {
        title: "แก้ไขโปรโมชั่น",
      };
    }

    return {
      title: "ระบบจัดการ CARRENT",
      subtitle: "",
    };
  };

  const pageInfo = getPageInfo();

  const fullName =
    `${profile.first_name} ${profile.last_name}`.trim();

  const roleDisplay =
    getPositionLabel(profile.role, profile.position);

  return (
    <Box
      sx={{
        bgcolor: "white",
        borderBottom: "1px solid #e5e7eb",
        px: 4,
        py: 2.2,
        minHeight: 78,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      {/* ชื่อหน้า */}
      <Box>
        <Typography
          variant="h6"
          sx={{
            fontWeight: 900,
            color: "#0F172A",
            fontSize: "1.7rem",
            fontFamily: "Kanit, sans-serif",
          }}
        >
          {pageInfo.title}
        </Typography>

        {pageInfo.subtitle && (
          <Typography
            sx={{
              mt: 0.2,
              color: "#64748b",
              fontSize: "0.85rem",
              fontFamily: "Kanit, sans-serif",
            }}
          >
            {pageInfo.subtitle}
          </Typography>
        )}
      </Box>

      {/* Profile */}
      <>
        <Box
          onClick={handleOpenMenu}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.2,
            cursor: "pointer",
          }}
        >
          <PersonOutlineOutlinedIcon
            sx={{
              color: "#CD0D13",
              fontSize: 28,
            }}
          />

          <Box>
            <Typography
              sx={{
                fontWeight: 700,
                color: "#1A1A1A",
                fontSize: "0.9rem",
                lineHeight: 1.2,
                fontFamily: "Kanit, sans-serif",
              }}
            >
              {fullName}
            </Typography>

            <Typography
              sx={{
                color: "#CD0D13",
                fontSize: "0.72rem",
                fontWeight: 600,
                mt: 0.3,
                lineHeight: 1.2,
                fontFamily: "Kanit, sans-serif",
              }}
            >
              {roleDisplay}
            </Typography>
          </Box>
        </Box>

        {/* Dropdown */}
        <Menu
          anchorEl={anchorEl}
          open={open}
          onClose={handleCloseMenu}
          autoFocus={false}
          disableAutoFocusItem
          anchorOrigin={{
            vertical: "bottom",
            horizontal: "right",
          }}
          transformOrigin={{
            vertical: "top",
            horizontal: "right",
          }}
          slotProps={{
            paper: {
              elevation: 4,
              sx: {
                minWidth: 230,
                borderRadius: 2.5,
                mt: 1.5,
                p: 0.5,
                border: "1px solid #E2E8F0",
              },
            },
          }}
        >
          {/* ข้อมูลผู้ใช้ */}
          <Box sx={{ px: 2, py: 1.5 }}>
            <Typography
              sx={{
                fontWeight: 700,
                color: "#0F172A",
                fontFamily: "Kanit, sans-serif",
              }}
            >
              {fullName}
            </Typography>

            <Typography
              sx={{
                color: "#64748B",
                fontSize: "0.78rem",
                mt: 0.2,
                fontFamily: "Kanit, sans-serif",
              }}
            >
              {profile.email}
            </Typography>

            <Typography
              sx={{
                color: "#CD0D13",
                fontSize: "0.75rem",
                fontWeight: 600,
                mt: 0.3,
                fontFamily: "Kanit, sans-serif",
              }}
            >
              {roleDisplay}
            </Typography>
          </Box>

          <Divider sx={{ my: 0.5 }} />

          {/* หน้าแรก */}
          <MenuItem
            onClick={() => {
              handleCloseMenu();
              navigate("/");
            }}
            sx={{
              borderRadius: 1.5,
              py: 1,
              "&:hover": {
                backgroundColor: "#F8FAFC",
              },
            }}
          >
            <ListItemIcon
              sx={{
                minWidth: 36,
                color: "#64748B",
              }}
            >
              <HomeOutlinedIcon fontSize="small" />
            </ListItemIcon>

            <ListItemText>
              <Typography
                sx={{
                  fontSize: "0.9rem",
                  fontWeight: 500,
                  fontFamily: "Kanit, sans-serif",
                }}
              >
                หน้าแรก
              </Typography>
            </ListItemText>
          </MenuItem>

          {/* Profile */}
          <MenuItem
            onClick={() => {
              handleCloseMenu();
              navigate("/profile");
            }}
            sx={{
              borderRadius: 1.5,
              py: 1,
              "&:hover": {
                backgroundColor: "#F8FAFC",
              },
            }}
          >
            <ListItemIcon
              sx={{
                minWidth: 36,
                color: "#64748B",
              }}
            >
              <PersonOutlineOutlinedIcon fontSize="small" />
            </ListItemIcon>

            <ListItemText>
              <Typography
                sx={{
                  fontSize: "0.9rem",
                  fontWeight: 500,
                  fontFamily: "Kanit, sans-serif",
                }}
              >
                โปรไฟล์ของฉัน
              </Typography>
            </ListItemText>
          </MenuItem>

          <Divider sx={{ my: 0.5 }} />

          {/* Logout */}
          <MenuItem
            onClick={handleLogout}
            sx={{
              borderRadius: 1.5,
              py: 1,
              color: "#CD0D13",
              "&:hover": {
                backgroundColor: "#FEF2F2",
              },
            }}
          >
            <ListItemIcon
              sx={{
                minWidth: 36,
                color: "#CD0D13",
              }}
            >
              <LogoutOutlinedIcon fontSize="small" />
            </ListItemIcon>

            <ListItemText>
              <Typography
                sx={{
                  fontSize: "0.9rem",
                  fontWeight: 600,
                  color: "#CD0D13",
                  fontFamily: "Kanit, sans-serif",
                }}
              >
                ออกจากระบบ
              </Typography>
            </ListItemText>
          </MenuItem>
        </Menu>
      </>
    </Box>
  );
}