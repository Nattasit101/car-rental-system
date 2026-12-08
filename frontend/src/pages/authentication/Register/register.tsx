import React, { useState } from 'react';
import {
  Box,
  Button,
  CssBaseline,
  IconButton,
  InputAdornment,
  Link,
  Paper,
  TextField,
  Typography,
  ThemeProvider,
  createTheme,
  Alert,
  CircularProgress,
  MenuItem,
} from '@mui/material';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import { useNavigate } from 'react-router-dom';
import { register } from '../../../services/https/auth';

const lightAutomotiveTheme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#B71C1C' },
    background: { default: '#F4F6F8', paper: '#FFFFFF' },
    text: { primary: '#1A1A1A', secondary: '#666666' },
  },
  typography: {
    fontFamily: '"Inter", "Kanit", "Roboto", sans-serif',
  },
  components: {
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            backgroundColor: '#FFFFFF',
            borderRadius: 8,
            color: '#1A1A1A',
            '& fieldset': { borderColor: '#E0E0E0' },
            '&:hover fieldset': { borderColor: '#888888' }, 
            '&.Mui-focused fieldset': { borderColor: '#666666', borderWidth: '1.5px' },
          },
          '& .MuiInputBase-input': {
            padding: '12px 14px',
            '&:-webkit-autofill, &:-webkit-autofill:hover, &:-webkit-autofill:focus, &:-webkit-autofill:active': {
              transition: 'background-color 5000s ease-in-out 0s',
              WebkitTextFillColor: '#1A1A1A !important',
              WebkitBoxShadow: '0 0 0 100px #FFFFFF inset !important',
            },
          },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          textTransform: 'none',
          fontWeight: 600,
          padding: '10px 0',
        },
      },
    },
  },
});

export default function Register() {
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [gender, setGender] = useState('Male');
  
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleClickShowPassword = () => setShowPassword((prev) => !prev);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!email || !password || !firstName || !lastName) {
      setErrorMessage('กรุณากรอกข้อมูลในช่องที่จำเป็นให้ครบถ้วน');
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        first_name: firstName,
        last_name: lastName,
        email: email,
        password: password,
        phone_number: phoneNumber,
        gender: gender,
        user_type: 'Member',
        role: 'Customer',
      });

      setSuccessMessage('สมัครสมาชิกสำเร็จ! กำลังนำไปหน้าเข้าสู่ระบบ...');
      setTimeout(() => {
        navigate('/login', { replace: true });
      }, 1500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'การสมัครสมาชิกล้มเหลว กรุณาลองใหม่อีกครั้ง';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ThemeProvider theme={lightAutomotiveTheme}>
      <CssBaseline />
      <Box sx={{ display: 'flex', minHeight: '100vh', backgroundColor: 'background.default' }}>
        
        {/* ฝั่งซ้าย: Hero Image */}
        <Box
          sx={{
            flex: { xs: 0, md: '0 0 41.666%' },
            position: 'relative',
            backgroundImage: 'url(https://images.unsplash.com/photo-1503376780353-7e6692767b70?q=80&w=1920&auto=format&fit=crop)',
            backgroundRepeat: 'no-repeat',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            display: { xs: 'none', md: 'flex' },
            alignItems: 'flex-end',
            p: 6,
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0, right: 0, bottom: 0, left: 0,
              background: 'linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.2) 50%, rgba(0,0,0,0.4) 100%)',
            },
          }}
        >
          <Box sx={{ position: 'relative', zIndex: 1, maxWidth: 600 }}>
            <Typography variant="h3" gutterBottom sx={{ fontWeight: 'bold', textShadow: '2px 2px 4px rgba(0,0,0,0.5)', color: '#FFFFFF' }}>
              สัมผัสประสบการณ์ยานยนต์ระดับพรีเมียม
            </Typography>
            <Typography variant="body1" sx={{ textShadow: '1px 1px 2px rgba(0,0,0,0.8)', color: '#E0E0E0' }}>
              สร้างบัญชีเพื่อเริ่มต้นการเดินทางของคุณกับยานยนต์สมรรถนะสูงที่เราคัดสรรมาให้คุณ
            </Typography>
          </Box>
        </Box>

        {/* ฝั่งขวา: Register Form */}
        <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 4, py: 6 }}>
          <Paper
            elevation={4}
            sx={{
              p: { xs: 4, sm: 5 },
              width: '100%',
              maxWidth: 560,
              borderRadius: 3,
              border: '1px solid #E0E0E0',
            }}
          >
            <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold', color: 'text.primary' }}>
              สร้างบัญชีผู้ใช้
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              กรอกข้อมูลของคุณเพื่อสมัครสมาชิกเช่ารถ
            </Typography>

            {errorMessage && (
              <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }} onClose={() => setErrorMessage(null)}>
                {errorMessage}
              </Alert>
            )}

            {successMessage && (
              <Alert severity="success" sx={{ mb: 2, borderRadius: 2 }}>
                {successMessage}
              </Alert>
            )}

            <Box component="form" onSubmit={handleSubmit}>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                
                {/* First Name & Last Name */}
                <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 500, mb: 1, color: 'text.primary' }}>ชื่อจริง</Typography>
                    <TextField
                      fullWidth
                      hiddenLabel
                      placeholder="สมชาย"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      disabled={isSubmitting}
                      autoComplete="off"
                      slotProps={{
                        input: {
                          startAdornment: (
                            <InputAdornment position="start">
                              <PersonOutlinedIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
                            </InputAdornment>
                          ),
                        },
                      }}
                    />
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 500, mb: 1, color: 'text.primary' }}>นามสกุล</Typography>
                    <TextField
                      fullWidth
                      hiddenLabel
                      placeholder="ใจดี"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      disabled={isSubmitting}
                      autoComplete="off"
                    />
                  </Box>
                </Box>

                {/* Email */}
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 500, mb: 1, color: 'text.primary' }}>อีเมล</Typography>
                  <TextField
                    fullWidth
                    hiddenLabel
                    type="email"
                    placeholder="somchai@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isSubmitting}
                    autoComplete="off"
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <EmailOutlinedIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                </Box>

                {/* Password */}
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 500, mb: 1, color: 'text.primary' }}>รหัสผ่าน</Typography>
                  <TextField
                    fullWidth
                    hiddenLabel
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isSubmitting}
                    autoComplete="new-password"
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <LockOutlinedIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
                          </InputAdornment>
                        ),
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton onClick={handleClickShowPassword} edge="end" sx={{ color: 'text.secondary' }}>
                              {showPassword ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                </Box>

                {/* Phone Number & Gender */}
                <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 500, mb: 1, color: 'text.primary' }}>เบอร์โทรศัพท์</Typography>
                    <TextField
                      fullWidth
                      hiddenLabel
                      placeholder="0812345678"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      disabled={isSubmitting}
                      autoComplete="off"
                      slotProps={{
                        input: {
                          startAdornment: (
                            <InputAdornment position="start">
                              <PhoneOutlinedIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
                            </InputAdornment>
                          ),
                        },
                      }}
                    />
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 500, mb: 1, color: 'text.primary' }}>เพศ</Typography>
                    <TextField
                      select
                      fullWidth
                      hiddenLabel
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      disabled={isSubmitting}
                      autoComplete="off"
                    >
                      <MenuItem value="Male">ชาย</MenuItem>
                      <MenuItem value="Female">หญิง</MenuItem>
                      <MenuItem value="Other">อื่นๆ</MenuItem>
                    </TextField>
                  </Box>
                </Box>

              </Box>

              {/* Submit Button */}
              <Button
                type="submit"
                fullWidth
                variant="contained"
                size="large"
                disabled={isSubmitting}
                sx={{ mt: 3, mb: 2, py: 1.2, fontSize: '1rem', color: '#FFFFFF' }}
                startIcon={isSubmitting ? <CircularProgress size={18} color="inherit" /> : null}
              >
                {isSubmitting ? 'กำลังสร้างบัญชี...' : 'สมัครสมาชิก'}
              </Button>

              {/* Back to Login */}
              <Typography variant="body2" align="center" color="text.secondary">
                มีบัญชีอยู่แล้วใช่หรือไม่?{' '}
                <Link href="/login" underline="hover" color="primary.main" sx={{ fontWeight: 'bold' }}>
                  เข้าสู่ระบบ
                </Link>
              </Typography>

            </Box>
          </Paper>
        </Box>

      </Box>
    </ThemeProvider>
  );
}