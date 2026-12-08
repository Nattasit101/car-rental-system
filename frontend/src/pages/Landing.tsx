import { Box } from '@mui/material';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';

export default function LandingPage() {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      
      {/* ใส่ Hero Section ต่อจาก Navbar */}
      <Hero />

    </Box>
  );
}