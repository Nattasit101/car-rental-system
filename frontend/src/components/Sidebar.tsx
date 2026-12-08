// frontend/src/components/Sidebar.tsx
import { useState } from 'react';
import { Box, Typography, List, ListItem, ListItemButton, ListItemText, ListItemIcon } from '@mui/material';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import AssignmentIcon from '@mui/icons-material/Assignment';
import DashboardIcon from '@mui/icons-material/Dashboard';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import CarCrashIcon from '@mui/icons-material/CarCrash';
import LogoutIcon from '@mui/icons-material/Logout';
import CarRentalIcon from '@mui/icons-material/CarRental';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import ListAltIcon from '@mui/icons-material/ListAlt';
import EventBusyIcon from '@mui/icons-material/EventBusy'; // ไอคอนสำหรับคำร้องขอเปลี่ยน/ยกเลิก

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isHovered, setIsHovered] = useState(false);

  // ดึง Role จาก localStorage (รองรับทั้ง key ตรงๆ และ JSON string ใน 'user')
  const getCurrentRole = (): string => {
    let role = localStorage.getItem('role') || localStorage.getItem('user_role');
    if (!role) {
      try {
        const userObj = JSON.parse(localStorage.getItem('user') || '{}');
        role = userObj.role || userObj.Role || userObj.user_role;
      } catch {
        role = null;
      }
    }
    return (role || 'Customer').trim();
  };

  const currentRole = getCurrentRole();

  // ซ่อน Sidebar ทั้งหมดหากผู้ใช้เป็นลูกค้าทั่วไป
  if (currentRole.toLowerCase() === 'customer') {
    return null;
  }

  // ฟังก์ชันช่วยเช็กสิทธิ์ Role
  const hasRole = (allowedRoles: string[]) => {
    return allowedRoles.some((r) => r.toLowerCase() === currentRole.toLowerCase());
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  const navItem = (label: string, to: string, icon: React.ReactNode) => (
    <ListItem disablePadding key={to}>
      <ListItemButton
        component={Link}
        to={to}
        sx={{
          bgcolor: location.pathname === to ? '#333' : 'transparent',
          borderLeft: location.pathname === to ? '4px solid #CD0D13' : '4px solid transparent',
          px: isHovered ? 3 : 2,
          justifyContent: isHovered ? 'initial' : 'center',
          transition: 'background-color 0.2s',
          
          '&:hover': {
            // ถ้าเป็นหน้าปัจจุบันอยู่แล้วให้สีเดิม (#333) ถ้าไม่ใช่ให้เป็นสีเทาเข้ม (#2a2a2a)
            bgcolor: location.pathname === to ? '#333' : '#2a2a2a', 
          },
          
        }}
      >
        <ListItemIcon
          sx={{
            minWidth: 0,
            mr: isHovered ? 2 : 'auto',
            justifyContent: 'center',
            color: location.pathname === to ? 'white' : 'gray',
          }}
        >
          {icon}
        </ListItemIcon>
        <ListItemText 
          primary={label} 
          sx={{ 
            whiteSpace: 'nowrap', 
            opacity: isHovered ? 1 : 0, 
            transition: 'opacity 0.2s ease', 
            display: isHovered ? 'block' : 'none',
          }} 
        />
      </ListItemButton>
    </ListItem>
  );

  return (
    <Box
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      sx={{
        width: isHovered ? 250 : 60,
        flexShrink: 0,
        bgcolor: '#1e1e1e',
        color: 'white',
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        transition: 'width 0.3s ease',
        boxShadow: isHovered ? '4px 0 10px rgba(0,0,0,0.3)' : 'none',
        zIndex: 100,
      }}
    >
      {/* ลูกศรสีแดง */}
      <Box
        sx={{
          height: 60,
          minHeight: 60,
          display: 'flex',
          alignItems: 'center',
          justifyContent: isHovered ? 'flex-end' : 'center',
          px: isHovered ? 3 : 0,
          color: '#CD0D13',
          transition: 'all 0.3s ease',
        }}
      >
        {isHovered ? <ChevronLeftIcon fontSize="large" /> : <ChevronRightIcon fontSize="large" />}
      </Box>

      {/* โลโก้: ซ่อนทั้งหมดเมื่อไม่ได้เอาเมาส์วาง */}
      <Box sx={{ 
        pb: 3, 
        display: 'flex', 
        alignItems: 'center', 
        gap: 1.5, 
        minWidth: 250,
        pl: 3, 
        opacity: isHovered ? 1 : 0, // สั่งให้โปร่งใสเมื่อแถบหุบ
        visibility: isHovered ? 'visible' : 'hidden', // ป้องกันการเผลอเอาเมาส์ไปโดนตอนหุบ
        transition: 'opacity 0.2s ease',
      }}>
        <Box
          sx={{
            width: 36,
            height: 36,
            minWidth: 36,
            borderRadius: '10px',
            background: 'linear-gradient(135deg, #CD0D13 0%, #8B0000 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 8px rgba(205, 13, 19, 0.4)',
            color: 'white',
          }}
        >
          <CarRentalIcon sx={{ fontSize: 22 }} />
        </Box>
        <Typography 
          variant="h6" 
          sx={{ 
            fontWeight: 900, 
            letterSpacing: 1.2, 
            lineHeight: 1, 
            color: '#ffffff', 
            display: 'flex', 
            alignItems: 'center', 
          }}
        >
          CAR<Box component="span" sx={{ color: '#CD0D13' }}>RENT</Box>
        </Typography>
      </Box>

      {/* เมนู */}
      <List sx={{ flexGrow: 1, minWidth: 250 }}>
        <Typography 
          variant="caption" 
          sx={{ 
            px: 3, 
            color: 'gray', 
            display: isHovered ? 'block' : 'none', 
            mb: 1 
          }}
        >
          MENU
        </Typography>

        {/* เมนูสำหรับ Employee, Manager, Admin, Staff */}
        {hasRole(['Employee', 'Manager', 'Admin', 'Staff']) && navItem('จัดการสัญญา', '/contract', <AssignmentIcon />)}
        
        {/* เมนูคำขอขอยกเลิก/เปลี่ยนเวลา */}
        {hasRole(['Employee', 'Manager', 'Admin', 'Staff']) && navItem('คำร้องขอเปลี่ยน/ยกเลิก', '/Booking-requests', <EventBusyIcon />)}

        {/* เมนูเฉพาะ Manager, Admin */}
        {hasRole(['Manager', 'Admin']) && navItem('แดชบอร์ด', '/dashboard', <DashboardIcon />)}
        
        {/* เมนูสำหรับ Employee, Manager, Admin, Staff */}
        {hasRole(['Employee', 'Manager', 'Admin', 'Staff']) && navItem('ควบคุมตารางเวลาจอง', '/Schedule', <CalendarMonthIcon />)}
        {hasRole(['Employee', 'Manager', 'Admin', 'Staff']) && navItem('จัดการรถยนต์', '/CarList', <DirectionsCarIcon />)}
        
        {/* เมนูเฉพาะ Manager, Admin */}
        {hasRole(['Manager', 'Admin']) && navItem('จัดการโปรโมชั่น', '/promotions', <LocalOfferIcon />)}

        {/* เมนูเฉพาะ Manager, Admin */}
        {hasRole(['Manager', 'Admin']) && navItem('นโยบายราคา', '/pricing-policies', <MonetizationOnIcon />)}
        
        {/* เมนูสำหรับ Employee, Manager, Admin, Staff */}
        {hasRole(['Employee', 'Manager', 'Admin', 'Staff']) && navItem('บันทึกอุบัติเหตุ', '/new-accident', <CarCrashIcon />)}
        {hasRole(['Employee', 'Manager', 'Admin', 'Staff']) && navItem('รายการอุบัติเหตุ', '/accidentlist', <ListAltIcon />)}
        {hasRole(['Employee', 'Manager', 'Admin', 'Staff']) && navItem('รับคืนรถและตรวจสภาพ', '/ReturnCar', <FactCheckIcon />)}
      
      </List>

      {/* ปุ่ม Logout */}
      <Box sx={{ pb: 3, minWidth: 250 }}>
        <ListItem disablePadding>
          <ListItemButton
            onClick={handleLogout}
            sx={{
              px: isHovered ? 3 : 2,
              justifyContent: isHovered ? 'initial' : 'center',
              '&:hover': { bgcolor: '#2a2a2a' },
            }}
          >
            <ListItemIcon
              sx={{
                minWidth: 0,
                mr: isHovered ? 2 : 'auto',
                justifyContent: 'center',
                color: 'gray',
              }}
            >
              <LogoutIcon />
            </ListItemIcon>
            <ListItemText 
              primary="Logout" 
              sx={{ 
                color: 'gray', 
                whiteSpace: 'nowrap', 
                opacity: isHovered ? 1 : 0, 
                display: isHovered ? 'block' : 'none', 
              }} 
            />
          </ListItemButton>
        </ListItem>
      </Box>
    </Box>
  );
}