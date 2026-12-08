// frontend/src/routes/MainRoutes.tsx
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';

import ChangeCar from '../pages/ChangeCar'
import LandingPage from '../pages/Landing';
import Contract from '../pages/Contract';
import CreateContract from '../pages/CreateContract';
import PaymentPage from '../pages/Payment'; // หน้าชำระเงิน
import PaymentHistoryPage from '../pages/PaymentHistory';
import Booking from '../pages/Booking';
import BookingSummary from '../pages/BookingSummary';
import ReturnCarPage from '../pages/ReturnCar';
import NewAccident from "../pages/NewAccident";
import AccidentList from "../pages/AccidentList";
import CheckInsurance from "../pages/CheckInsurance";
import CarListPage from '../pages/CarListpage';
import AddCarPage from '../pages/Addcarpage';
import EditCarPage from '../pages/Editcarpage';
import CarSettingsPage from '../pages/CarSettingsPage';
import BookingSchedule from '../pages/BookingSchedule';
import InvoicePage from '../pages/InvoicePage';
import LoginPage from '../pages/authentication/Login/login';
import RegisterPage from '../pages/authentication/Register/register';
import BookingRequestPage from '../pages/BookingRequestPage';
import BookingSuccessPage from '../pages/BookingSuccess';
import PromotionList from '../pages/PromotionList';
import PromotionForm from '../pages/PromotionForm';
import PricingPolicyList from '../pages/PricingPolicyList';
import PricingPolicyForm from '../pages/PricingPolicyForm';
import Dashboard from '../pages/Dashboard';
import ClaimReview from '../pages/ClaimReview';
import MyBookings from '../pages/MyBookings';
import Profile from '../pages/Profile'; // 📌 1. นำเข้าหน้าโปรไฟล์ของฉัน
import MainLayout from '../layout/MainLayout';
import { type UserRole, getUserRole } from '../services/https/menuConfig';

// ================= RoleGuard =================
interface RoleGuardProps {
  allowedRoles: UserRole[];
}

function RoleGuard({ allowedRoles }: RoleGuardProps) {
  const userRole = getUserRole();

  const isAllowed = allowedRoles.some(
    (allowed) => allowed.toLowerCase() === userRole.toLowerCase()
  );

  if (!isAllowed) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export function MainRoutes() {
  return (
    <Routes>
      {/* 1. กลุ่มหน้าฝั่งลูกค้าทั่วไป (Public เข้าได้ทุกคน รวมถึง Customer) */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/booking" element={<Booking />} />
      <Route path="/Booking" element={<Booking />} />
      <Route path="/booking-summary" element={<BookingSummary />} />
      <Route path="/booking-success" element={<BookingSuccessPage />} />

      <Route path="/change-car" element={<ChangeCar />} />
      
      
      {/* เปิดให้ลูกค้าเข้าหน้า Payment ได้ */}
      <Route path="/payment" element={<PaymentPage />} />
      <Route path="/Payment" element={<PaymentPage />} />

      {/* หน้าประวัติการจองของฉัน (MyBookings) */}
      <Route path="/my-bookings" element={<MyBookings />} />
      <Route path="/MyBookings" element={<MyBookings />} />



      {/* 2. เพิ่ม Route สำหรับหน้าโปรไฟล์ของฉัน */}
      <Route path="/profile" element={<Profile />} />
      <Route path="/Profile" element={<Profile />} />
      {/* หน้าประวัติการชำระเงิน (รองรับทั้งตัวพิมพ์เล็กและพิมพ์ใหญ่) */}
      <Route path="/payments" element={<PaymentHistoryPage />} />
      <Route path="/Payments" element={<PaymentHistoryPage />} />

      {/* 2. กลุ่มหน้าระบบจัดการ (MainLayout) */}
      <Route element={<MainLayout />}>
        {/* หน้าแรก: ถ้าเป็น Employee จะมี Sidebar / ถ้าเป็น Customer จะแสดงเต็มจอปกติ */}
        <Route path="/" element={<LandingPage />} />

        {/* สิทธิ์ทั่วไป: Employee, Manager, Admin */}
        <Route element={<RoleGuard allowedRoles={['Employee', 'Manager', 'Admin']} />}>
          <Route path="/contract" element={<Contract />} />
          <Route path="/create-contract" element={<CreateContract />} />
          <Route path="/Schedule" element={<BookingSchedule />} />
          <Route path="/CarList" element={<CarListPage />} />
          <Route path="/CarList/new" element={<AddCarPage />} />
          <Route path="/CarList/edit/:id" element={<EditCarPage />} />
          <Route path="/cars/:id/settings" element={<CarSettingsPage />} />
          <Route path="/ReturnCar" element={<ReturnCarPage />} />
          <Route path="/new-accident" element={<NewAccident />} />
          <Route path="/accidentlist" element={<AccidentList />} />
          <Route path="/AccidentList" element={<AccidentList />} />
          <Route path="/check-insurance" element={<CheckInsurance />} />
          <Route path="/claim-review/:id" element={<ClaimReview />} />
          <Route path="/invoice" element={<InvoicePage />} />
          <Route path="/InvoicePage" element={<InvoicePage />} />
          <Route path="/booking-requests" element={<BookingRequestPage />} />
        </Route>

        {/* สิทธิ์เฉพาะระดับผู้จัดการ: Manager, Admin */}
        <Route element={<RoleGuard allowedRoles={['Manager', 'Admin']} />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/promotions" element={<PromotionList />} />
          <Route path="/promotions/create" element={<PromotionForm />} />
          <Route path="/promotions/:id/edit" element={<PromotionForm />} />
          <Route path="/pricing-policies" element={<PricingPolicyList />} />
          <Route path="/pricing-policies/create" element={<PricingPolicyForm />} />
          <Route path="/pricing-policies/:id/edit" element={<PricingPolicyForm />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default MainRoutes;