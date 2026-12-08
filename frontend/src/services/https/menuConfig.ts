// frontend/src/config/menuConfig.ts
export type UserRole = 'Customer' | 'Employee' | 'Manager' | 'Admin';

export interface MenuItemConfig {
  label: string;
  path: string;
  iconName: string;
  allowedRoles: UserRole[];
}

export const MENU_ITEMS: MenuItemConfig[] = [
  {
    label: 'รายการรถยนต์',
    path: '/CarList',
    iconName: 'DirectionsCar',
    allowedRoles: ['Employee', 'Manager', 'Admin'],
  },
  {
    label: 'เพิ่มรถยนต์',
    path: '/CarList/new',
    iconName: 'AddCircle',
    allowedRoles: ['Employee', 'Manager', 'Admin'],
  },
  {
    label: 'ตรวจสภาพรถ',
    path: '/cars/1/settings',
    iconName: 'Build',
    allowedRoles: ['Employee', 'Manager', 'Admin'],
  },
  {
    label: 'รับคืนรถยนต์',
    path: '/ReturnCar',
    iconName: 'AssignmentReturned',
    allowedRoles: ['Employee', 'Manager', 'Admin'],
  },
  {
    label: 'คำขอจองรถ',
    path: '/booking-requests',
    iconName: 'BookmarkBorder',
    allowedRoles: ['Employee', 'Manager', 'Admin'],
  },
  {
    label: 'จัดการสัญญา',
    path: '/contract',
    iconName: 'Assignment',
    allowedRoles: ['Employee', 'Manager', 'Admin'],
  },
  {
    label: 'ควบคุมตารางเวลาจอง',
    path: '/Schedule',
    iconName: 'CalendarMonth',
    allowedRoles: ['Employee', 'Manager', 'Admin'],
  },
  {
    label: 'แดชบอร์ด',
    path: '/dashboard',
    iconName: 'BarChart',
    allowedRoles: ['Manager', 'Admin'],
  },
  {
    label: 'จัดการโปรโมชัน',
    path: '/promotions',
    iconName: 'LocalOffer',
    allowedRoles: ['Manager', 'Admin'],
  },
  {
    label: 'นโยบายราคา',
    path: '/pricing-policies',
    iconName: 'MonetizationOn',
    allowedRoles: ['Manager', 'Admin'],
  },
];

// ฟังก์ชันแกะ Role จาก localStorage ที่รองรับทั้งแบบ string ตรงๆ และแบบ JSON user
export function getUserRole(): UserRole {
  const userStr = localStorage.getItem('user');

  // ใช้ user object ก่อน
  if (userStr) {
    try {
      const parsed = JSON.parse(userStr);

      const role =
        parsed.role ||
        parsed.Role ||
        parsed.user_role;

      if (role) {
        return role as UserRole;
      }
    } catch {
      // ถ้า parse ไม่ได้ ค่อย fallback
    }
  }

  // fallback สำหรับระบบเก่า
  const directRole =
    localStorage.getItem('role') ||
    localStorage.getItem('user_role');

  if (directRole) {
    return directRole as UserRole;
  }

  return 'Customer';
}