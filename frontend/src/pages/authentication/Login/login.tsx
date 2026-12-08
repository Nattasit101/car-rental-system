import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Checkbox,
  CssBaseline,
  FormControlLabel,
  Grid,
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
} from '@mui/material';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../../auth/useAuth';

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

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  // 1. อ่าน URL ที่ส่งมาจาก Navbar หรือ Hero (ถ้ามี)
  const incomingFrom = (location.state as { from?: string })?.from;

  useEffect(() => {
    if (incomingFrom) {
      sessionStorage.setItem('redirect_after_login', incomingFrom);
    }
  }, [incomingFrom]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleClickShowPassword = () => setShowPassword((prev) => !prev);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (!email || !password) {
      setErrorMessage('กรุณากรอกอีเมลและรหัสผ่านของคุณ');
      return;
    }

    setIsSubmitting(true);

    try {
      // 📌 แปลงอีเมลเป็นตัวพิมพ์เล็ก (Lowercase) และตัดช่องว่างอัตโนมัติ ป้องกันปัญหาพิมพ์ใหญ่-เล็ก
      const normalizedEmail = email.toLowerCase().trim();
      const loggedInUser = await login(normalizedEmail, password);

      const savedRedirect =
        sessionStorage.getItem('redirect_after_login');

      sessionStorage.removeItem('redirect_after_login');

      // ถ้ามีหน้าที่ต้องการกลับไปหลัง Login
      const targetUrl = incomingFrom || savedRedirect;

      if (targetUrl) {
        navigate(targetUrl, { replace: true });
        return;
      }

      // Login ปกติ → Redirect ตาม Role
      switch (loggedInUser.role) {
        case 'Manager':
        case 'Admin':
          navigate('/dashboard', { replace: true });
          break;

        case 'Employee':
          navigate('/contract', { replace: true });
          break;

        case 'Customer':
        default:
          navigate('/', { replace: true });
          break;
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง';

      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ThemeProvider theme={lightAutomotiveTheme}>
      <CssBaseline />
      <Grid container sx={{ minHeight: '100vh', backgroundColor: 'background.default' }}>

        {/* ฝั่งซ้าย: Hero Image */}
        <Grid
          size={{ xs: 12, md: 6 }}
          sx={{
            position: 'relative',
            backgroundImage:
              'url(https://images.unsplash.com/photo-1614200187524-dc4b892acf16?q=80&w=1920&auto=format&fit=crop)',
            backgroundRepeat: 'no-repeat',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            display: { xs: 'none', md: 'flex' },
            alignItems: 'flex-end',
            p: 6,
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              background:
                'linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.2) 50%, rgba(0,0,0,0.4) 100%)',
            },
          }}
        >
          <Box sx={{ position: 'relative', zIndex: 1, maxWidth: 500 }}>
            <Typography
              variant="h3"
              gutterBottom
              sx={{ fontWeight: 'bold', textShadow: '2px 2px 4px rgba(0,0,0,0.5)', color: '#FFFFFF' }}
            >
              สัมผัสประสบการณ์ยานยนต์ระดับพรีเมียม
            </Typography>
            <Typography
              variant="body1"
              sx={{ textShadow: '1px 1px 2px rgba(0,0,0,0.8)', color: '#E0E0E0' }}
            >
              เข้าสู่ระบบเพื่อจัดการการจองและเลือกยานยนต์สมรรถนะสูงสำหรับการเดินทางของคุณ
            </Typography>
          </Box>
        </Grid>

        {/* ฝั่งขวา: Login Form */}
        <Grid
          size={{ xs: 12, md: 6 }}
          sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 4 }}
        >
          <Paper
            elevation={4}
            sx={{
              p: { xs: 4, sm: 6 },
              width: '100%',
              maxWidth: 480,
              borderRadius: 3,
              border: '1px solid #E0E0E0',
            }}
          >
            <Typography variant="h4" gutterBottom sx={{ fontWeight: '600' }}>
              ยินดีต้อนรับสู่ CARRENT
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
              เชื่อมต่อกับเราและเริ่มต้นได้เลย
            </Typography>

            {/* Error Alert */}
            {errorMessage && (
              <Alert
                severity="error"
                sx={{ mb: 3, borderRadius: 2 }}
                onClose={() => setErrorMessage(null)}
              >
                {errorMessage}
              </Alert>
            )}

            <Box component="form" onSubmit={handleSubmit}>

              {/* Email */}
              <Box sx={{ mb: 3 }}>
                <Typography variant="body2" sx={{ fontWeight: 500, mb: 1, color: 'text.primary' }}>
                  อีเมล
                </Typography>
                <TextField
                  fullWidth
                  hiddenLabel
                  type="email"
                  placeholder="name@example.com"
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
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" sx={{ fontWeight: 500, mb: 1, color: 'text.primary' }}>
                  รหัสผ่าน
                </Typography>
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
                          <IconButton
                            onClick={handleClickShowPassword}
                            edge="end"
                            sx={{ color: 'text.secondary' }}
                          >
                            {showPassword ? (
                              <VisibilityOffOutlinedIcon fontSize="small" />
                            ) : (
                              <VisibilityOutlinedIcon fontSize="small" />
                            )}
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              </Box>

              {/* Remember Me & Forgot Password */}
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      size="small"
                      sx={{ color: 'text.secondary', '&.Mui-checked': { color: 'primary.main' } }}
                    />
                  }
                  label={<Typography variant="body2" color="text.secondary">จดจำรหัสผ่าน</Typography>}
                />
                <Link href="#" variant="body2" underline="hover" color="primary.main">
                  ลืมรหัสผ่านใช่หรือไม่?
                </Link>
              </Box>

              {/* Submit Button */}
              <Button
                type="submit"
                fullWidth
                variant="contained"
                size="large"
                disabled={isSubmitting}
                sx={{ mb: 3, py: 1.2, fontSize: '1rem', color: '#FFFFFF' }}
                startIcon={isSubmitting ? <CircularProgress size={18} color="inherit" /> : null}
              >
                {isSubmitting ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
              </Button>

              {/* Sign Up Link */}
              <Typography variant="body2" align="center" color="text.secondary">
                ยังไม่มีบัญชีผู้ใช้ใช่หรือไม่?{' '}
                <Link href="/register" underline="hover" color="primary.main" sx={{ fontWeight: 'bold' }}>
                  สมัครสมาชิก
                </Link>
              </Typography>

            </Box>
          </Paper>
        </Grid>
      </Grid>
    </ThemeProvider>
  );
}