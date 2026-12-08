// frontend/src/layout/MainLayout.tsx
import { Box } from '@mui/material';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar'; 
import AdminNavbar from '../components/AdminNavbar';

// 📌 ฟังก์ชันดึง Role และตรวจสอบสิทธิ์พนักงาน/ผู้จัดการอย่างแม่นยำ
const getCurrentRole = (): string => {
  try {
    // 1. ลองดึงจากคีย์ตรงๆ ดูก่อน
    let role = localStorage.getItem('role') || localStorage.getItem('user_role') || localStorage.getItem('Role');
    if (role) return role.trim();

    // 2. ถ้าไม่มี ให้แกะจาก object 'user' หรือ 'currentUser' ใน localStorage
    const userStr = localStorage.getItem('user') || localStorage.getItem('currentUser') || localStorage.getItem('profile');
    if (userStr) {
      const userObj = JSON.parse(userStr);
      // เช็คทุกฟิลด์ที่เป็นไปได้
      const foundRole = userObj.role || userObj.Role || userObj.user_role || userObj.user_type || userObj.UserType;
      if (foundRole) return foundRole.toString().trim();
    }
  } catch (err) {
    console.error("Error parsing user role:", err);
  }

  return 'Customer';
};

export default function MainLayout() {
  const location = useLocation();
  const rawRole = getCurrentRole().toLowerCase();
  
  // ตรวจสอบว่าเป็นบทบาทพนักงานหรือผู้จัดการหรือไม่ (Employee, Manager, Admin)
  // const isStaffOrManager = 
  //   rawRole.includes('employee') || 
  //   rawRole.includes('manager') || 
  //   rawRole.includes('admin') || 
  //   rawRole.includes('staff') ||
  //   rawRole.includes('พนักงาน') || 
  //   rawRole.includes('ผู้จัดการ');

  // ตรวจสอบว่าเป็นหน้า LandingPage หลัก (/) หรือไม่
  const isLandingPage = location.pathname === '/';

  // 🌟 เงื่อนไข: ถ้าเป็น Customer หรืออยู่หน้า LandingPage ถึงจะแสดงแบบไม่มี Sidebar
  // แต่ถ้าเป็นพนักงาน/ผู้จัดการ และเข้ามาในระบบหลังบ้าน (รวมถึงหน้า Booking) จะต้องบังคับแสดง Sidebar เสมอ!
  const isCustomerOnlyView = rawRole === 'customer' || isLandingPage;

  if (isCustomerOnlyView) {
    return (
      <Box sx={{ minHeight: '100vh', width: '100vw', bgcolor: '#ffffff', overflow: 'auto' }}>
        <Outlet />
      </Box>
    );
  }

  // 🛠️ กรณีที่เป็นพนักงาน / ผู้จัดการ แสดง Sidebar และ AdminNavbar ครบถ้วน
  return (
    <Box sx={{ display: 'flex', height: '100vh', width: '100vw', overflow: 'hidden' }}>
      <Sidebar />
      
      <Box 
        sx={{ 
          flexGrow: 1, 
          minWidth: 0, 
          display: 'flex', 
          flexDirection: 'column', 
          bgcolor: '#f5f5f5', 
          overflow: 'hidden' 
        }}
      >
        <AdminNavbar />
        <Box sx={{ flexGrow: 1, minWidth: 0, overflow: 'auto' }}>
          <Outlet /> 
        </Box>
      </Box>
    </Box>
  );
}