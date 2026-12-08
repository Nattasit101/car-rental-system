// frontend/src/components/Navbar.tsx

import { useState } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  Stack,
  Menu,
  MenuItem,
  Divider,
  ListItemIcon,
  ListItemText,
} from '@mui/material';

import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import DirectionsCarOutlinedIcon from '@mui/icons-material/DirectionsCarOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import AddCircleOutlineOutlinedIcon from '@mui/icons-material/AddCircleOutlineOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';

import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();

  const { user, logout } = useAuth();

  const isEmployee = user?.role === 'Employee';

  const isManager =
    user?.role === 'Manager' ||
    user?.role === 'Admin';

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

  const handleGoToManagement = () => {
    handleCloseMenu();

    if (isManager) {
      navigate('/dashboard');
      return;
    }

    if (isEmployee) {
      navigate('/contract');
    }
  };

  const handleLogout = () => {
    handleCloseMenu();

    logout();
    sessionStorage.clear();

    navigate('/', { replace: true });
  };

  const getRoleLabel = () => {
    if (user?.position === 'Insurance Officer') return 'เจ้าหน้าที่ประกันภัย';
    if (user?.position === 'Service Staff') return 'พนักงานบริการ';
    switch (user?.role) {
      case 'Manager':
        return 'ผู้จัดการ';

      case 'Employee':
        return 'พนักงานบริการ';

      case 'Admin':
        return 'ผู้ดูแลระบบ';

      case 'Customer':
      default:
        return 'ลูกค้า';
    }
  };

  const handleGoToBooking = () => {
    handleCloseMenu();

    if (location.pathname === '/') {
      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      });
    } else {
      navigate('/');
    }
  };

  // เปลี่ยนเส้นทางไปหน้า MyBookings ทันที
  const handleGoToMyBookings = () => {
    handleCloseMenu();
    navigate('/my-bookings');
  };

  return (
    <AppBar
      position="sticky"
      sx={{
        backgroundColor: '#ffffff',
        color: '#000000',
        boxShadow: 1,
      }}
    >
      <Box
        sx={{
          width: '100%',
          px: {
            xs: 2,
            sm: 4,
            md: 6,
          },
        }}
      >
        <Toolbar
          disableGutters
          sx={{
            justifyContent: 'space-between',
            py: 1,
          }}
        >
          {/* Logo */}
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            <Typography
              variant="h5"
              component={Link}
              to="/"
              sx={{
                fontWeight: 900,
                letterSpacing: 1,
                textDecoration: 'none',
                color: '#000000',
              }}
            >
              CARRENT
            </Typography>
          </Box>

          {/* Menu ตรงกลาง */}
          <Stack
            direction="row"
            spacing={5}
            sx={{
              display: {
                xs: 'none',
                md: 'flex',
              },
            }}
          >
            {[
              'HOME',
              'CAR',
              'ABOUT',
              'CONTACT',
            ].map((item) => (
              <Typography
                key={item}
                component={Link}
                to={
                  item === 'HOME'
                    ? '/'
                    : `/${item.toLowerCase()}`
                }
                sx={{
                  textDecoration: 'none',
                  color:
                    item === 'HOME' &&
                    location.pathname === '/'
                      ? '#CD0D13'
                      : '#000000',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  borderBottom:
                    item === 'HOME' &&
                    location.pathname === '/'
                      ? '2px solid #CD0D13'
                      : 'none',
                  '&:hover': {
                    color: '#CD0D13',
                  },
                }}
              >
                {item}
              </Typography>
            ))}
          </Stack>

          {/* ด้านขวา */}
          {user ? (
            <>
              {/* Profile Button */}
              <Box
                onClick={handleOpenMenu}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.2,
                  cursor: 'pointer',
                  px: 1,
                  py: 0.5,
                  borderRadius: 2,
                }}
              >
                <PersonOutlineOutlinedIcon
                  sx={{
                    color: '#CD0D13',
                    fontSize: 28,
                  }}
                />

                <Box>
                  <Typography
                    sx={{
                      fontWeight: 700,
                      color: '#1A1A1A',
                      fontSize: '0.9rem',
                      lineHeight: 1.2,
                    }}
                  >
                    {`${user.first_name || ''} ${
                      user.last_name || ''
                    }`.trim() || 'ผู้ใช้งาน'}
                  </Typography>

                  <Typography
                    sx={{
                      color: '#CD0D13',
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      mt: 0.3,
                      lineHeight: 1.2,
                    }}
                  >
                    {getRoleLabel()}
                  </Typography>
                </Box>
              </Box>

              {/* Dropdown Menu */}
              <Menu
                anchorEl={anchorEl}
                open={open}
                onClose={handleCloseMenu}
                autoFocus={false}
                disableAutoFocusItem
                anchorOrigin={{
                  vertical: 'bottom',
                  horizontal: 'right',
                }}
                transformOrigin={{
                  vertical: 'top',
                  horizontal: 'right',
                }}
                slotProps={{
                  paper: {
                    elevation: 4,
                    sx: {
                      minWidth: 230,
                      borderRadius: 2.5,
                      mt: 1.5,
                      p: 0.5,
                      border: '1px solid #E2E8F0',
                    },
                  },
                }}
              >
                {/* User info */}
                <Box sx={{ px: 2, py: 1.5 }}>
                  <Typography
                    variant="subtitle2"
                    sx={{
                      fontWeight: 'bold',
                      color: '#0F172A',
                    }}
                  >
                    {`${user.first_name || ''} ${
                      user.last_name || ''
                    }`.trim() || 'ผู้ใช้งาน'}
                  </Typography>

                  <Typography
                    variant="caption"
                    sx={{
                      color: '#64748B',
                      display: 'block',
                    }}
                  >
                    {user.email}
                  </Typography>

                  <Typography
                    variant="caption"
                    sx={{
                      color: '#CD0D13',
                      display: 'block',
                      fontWeight: 600,
                      mt: 0.3,
                    }}
                  >
                    {getRoleLabel()}
                  </Typography>
                </Box>

                <Divider sx={{ my: 0.5 }} />

                {/* ระบบพนักงาน / ระบบจัดการ */}
                {(isEmployee || isManager) && (
                  <MenuItem
                    onClick={handleGoToManagement}
                    sx={{
                      borderRadius: 1.5,
                      py: 1,
                      '&:hover': {
                        backgroundColor: '#F8FAFC',
                      },
                    }}
                  >
                    <ListItemIcon
                      sx={{
                        color: '#64748B',
                        minWidth: 36,
                      }}
                    >
                      <DashboardOutlinedIcon fontSize="small" />
                    </ListItemIcon>

                    <ListItemText>
                      <Typography
                        sx={{
                          fontSize: '0.9rem',
                          fontWeight: 500,
                        }}
                      >
                        {isManager
                          ? 'ระบบจัดการ'
                          : 'ระบบพนักงาน'}
                      </Typography>
                    </ListItemText>
                  </MenuItem>
                )}

                {/* จองรถ */}
                <MenuItem
                  onClick={handleGoToBooking}
                  sx={{
                    borderRadius: 1.5,
                    py: 1,
                    '&:hover': {
                      backgroundColor: '#F8FAFC',
                    },
                  }}
                >
                  <ListItemIcon
                    sx={{
                      color: '#64748B',
                      minWidth: 36,
                    }}
                  >
                    <AddCircleOutlineOutlinedIcon fontSize="small" />
                  </ListItemIcon>

                  <ListItemText>
                    <Typography
                      sx={{
                        fontSize: '0.9rem',
                        fontWeight: 500,
                      }}
                    >
                      จองรถยนต์
                    </Typography>
                  </ListItemText>
                </MenuItem>

                {/* Profile */}
                <MenuItem
                  onClick={() => {
                    handleCloseMenu();
                    navigate('/profile');
                  }}
                  sx={{
                    borderRadius: 1.5,
                    py: 1,
                    '&:hover': {
                      backgroundColor: '#F8FAFC',
                    },
                  }}
                >
                  <ListItemIcon
                    sx={{
                      color: '#64748B',
                      minWidth: 36,
                    }}
                  >
                    <PersonOutlineOutlinedIcon fontSize="small" />
                  </ListItemIcon>

                  <ListItemText>
                    <Typography
                      sx={{
                        fontSize: '0.9rem',
                        fontWeight: 500,
                      }}
                    >
                      โปรไฟล์ของฉัน
                    </Typography>
                  </ListItemText>
                </MenuItem>

                {/* Booking History (เปลี่ยนให้เด้งไปหน้า MyBookings) */}
                <MenuItem
                  onClick={handleGoToMyBookings}
                  sx={{
                    borderRadius: 1.5,
                    py: 1,
                    '&:hover': {
                      backgroundColor: '#F8FAFC',
                    },
                  }}
                >
                  <ListItemIcon
                    sx={{
                      color: '#64748B',
                      minWidth: 36,
                    }}
                  >
                    <DirectionsCarOutlinedIcon fontSize="small" />
                  </ListItemIcon>

                  <ListItemText>
                    <Typography
                      sx={{
                        fontSize: '0.9rem',
                        fontWeight: 500,
                      }}
                    >
                      ประวัติการจอง
                    </Typography>
                  </ListItemText>
                </MenuItem>

                {/* 📌 เพิ่มเมนู "ขอเปลี่ยนรถ" ตรงนี้ */}
                <MenuItem
                  onClick={() => {
                    handleCloseMenu();
                    navigate('/change-car'); // พาไปหน้า ChangeCar ที่เราสร้างขึ้น
                  }}
                  sx={{
                    borderRadius: 1.5,
                    py: 1,
                    '&:hover': {
                      backgroundColor: '#F8FAFC',
                    },
                  }}
                >
                  <ListItemIcon
                    sx={{
                      color: '#64748B',
                      minWidth: 36,
                    }}
                  >
                    <SwapHorizIcon fontSize="small" />
                  </ListItemIcon>

                  <ListItemText>
                    <Typography
                      sx={{
                        fontSize: '0.9rem',
                        fontWeight: 500,
                      }}
                    >
                      ขอเปลี่ยนรถ
                    </Typography>
                  </ListItemText>
                </MenuItem>

                {/* Payment History */}
                <MenuItem
                  onClick={() => {
                    handleCloseMenu();
                    navigate('/payments');
                  }}
                  sx={{
                    borderRadius: 1.5,
                    py: 1,
                    '&:hover': {
                      backgroundColor: '#F8FAFC',
                    },
                  }}
                >
                  <ListItemIcon
                    sx={{
                      color: '#64748B',
                      minWidth: 36,
                    }}
                  >
                    <ReceiptLongOutlinedIcon fontSize="small" />
                  </ListItemIcon>

                  <ListItemText>
                    <Typography
                      sx={{
                        fontSize: '0.9rem',
                        fontWeight: 500,
                      }}
                    >
                      ประวัติการชำระเงิน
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
                    color: '#CD0D13',
                    '&:hover': {
                      backgroundColor: '#FEF2F2',
                    },
                  }}
                >
                  <ListItemIcon
                    sx={{
                      color: '#CD0D13',
                      minWidth: 36,
                    }}
                  >
                    <LogoutOutlinedIcon fontSize="small" />
                  </ListItemIcon>

                  <ListItemText>
                    <Typography
                      sx={{
                        fontSize: '0.9rem',
                        fontWeight: 600,
                        color: '#CD0D13',
                      }}
                    >
                      ออกจากระบบ
                    </Typography>
                  </ListItemText>
                </MenuItem>
              </Menu>
            </>
          ) : (
            /* ยังไม่ Login */
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
              }}
            >
              <PersonOutlineOutlinedIcon
                sx={{
                  color: '#CD0D13',
                  fontSize: 28,
                }}
              />

              <Typography
                component={Link}
                to="/login"
                sx={{
                  textDecoration: 'none',
                  color: '#1A1A1A',
                  fontWeight: 600,
                  fontSize: '0.95rem',
                  '&:hover': {
                    color: '#CD0D13',
                  },
                }}
              >
                เข้าสู่ระบบ
              </Typography>

              <Typography sx={{ color: '#CCCCCC' }}>
                |
              </Typography>

              <Typography
                component={Link}
                to="/register"
                sx={{
                  textDecoration: 'none',
                  color: '#1A1A1A',
                  fontWeight: 600,
                  fontSize: '0.95rem',
                  '&:hover': {
                    color: '#CD0D13',
                  },
                }}
              >
                สมัครสมาชิก
              </Typography>
            </Box>
          )}
        </Toolbar>
      </Box>
    </AppBar>
  );
}