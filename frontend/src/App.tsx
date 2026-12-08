// frontend/src/App.tsx
import { BrowserRouter } from 'react-router-dom';
import { MainRoutes } from './routes';
import { CssBaseline, ThemeProvider, createTheme } from '@mui/material';
import { AuthProvider } from './auth/AuthProvider';

// กำหนด Font Family รวมของระบบ
const theme = createTheme({
  typography: {
    fontFamily: ['Inter', 'Kanit', 'sans-serif'].join(','),
  },
});

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <AuthProvider>
        <CssBaseline />
        <BrowserRouter>
          <MainRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}