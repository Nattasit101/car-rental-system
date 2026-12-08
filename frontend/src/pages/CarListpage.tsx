// frontend/src/pages/CarListPage.tsx
import { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  TextField,
  Button,
  InputAdornment,
  Fab,
  CircularProgress,
  Snackbar,
  Alert,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import { useNavigate, useSearchParams } from 'react-router-dom';
import CarCard from '../components/CarCard';
import { fetchCars, toCarCardProps } from '../services/https/Car';
import { MOCK_CARS } from '../pages/data/Cars';

export default function CarListPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // ดึง Search Params จาก URL
  const pickupId = searchParams.get('pickup_id');
  const returnId = searchParams.get('return_id');
  const start = searchParams.get('start');
  const end = searchParams.get('end');

  const [query, setQuery] = useState('');
  const [cars, setCars] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [rentedBlockOpen, setRentedBlockOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadCars() {
      setLoading(true);
      try {
        const params = {
          ...(pickupId && { pickup_id: pickupId }),
          ...(returnId && { return_id: returnId }),
          ...(start && { start }),
          ...(end && { end }),
        };

        // ยิงดึงข้อมูลจาก API
        const data: any = await fetchCars(Object.keys(params).length > 0 ? params : undefined);
        const carList = Array.isArray(data) ? data : (data?.data || []);

        if (!cancelled) {
          if (carList.length > 0) {
            // ถ้ายิง API สำเร็จและมีข้อมูล ให้แปลงข้อมูลด้วย toCarCardProps
            setCars(carList.map((c: any) => ({ ...toCarCardProps(c), originalData: c })));
          } else {
            // ถ้า API ไม่มีข้อมูล ให้ดึง MOCK_CARS มาใช้
            setCars(MOCK_CARS);
          }
        }
      } catch (err) {
        console.warn('API error, fallback to MOCK_CARS:', err);
        if (!cancelled) {
          // ถ้า Backend มีปัญหาให้ใช้ MOCK_CARS เป็นข้อมูลสำรอง
          setCars(MOCK_CARS);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadCars();
    return () => {
      cancelled = true;
    };
  }, [pickupId, returnId, start, end]);

  // ลำดับการแสดงผลตามสถานะ: Return ก่อน (รอตรวจสภาพ) ตามด้วย Maintenance
  // (กำลังซ่อม) ส่วน Rented ให้ไปอยู่ล่างสุดเสมอ สถานะอื่น (เช่น Available)
  // อยู่ตรงกลางตามลำดับเดิมที่ API ส่งมา
  const statusOrder: Record<string, number> = {
    Return: 0,
    Maintenance: 1,
    Rented: 3,
  };
  const sortedCars = [...cars].sort((a, b) => {
    const aOrder = statusOrder[a.status] ?? 2;
    const bOrder = statusOrder[b.status] ?? 2;
    return aOrder - bOrder;
  });

  const filteredCars = sortedCars.filter((car) =>
    `${car.name || ''} ${car.colorName || ''} ${car.licensePlate || ''}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  // รถที่สถานะ Rented ห้ามแก้ไข/ตรวจสภาพจนกว่าจะคืนรถ
  const handleSettingsClick = (id: string | number, status?: string) => {
    if (status === 'Rented') {
      setRentedBlockOpen(true);
      return;
    }
    navigate(`/cars/${id}/settings`);
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#F8F9FA' }}>
      <Box sx={{ flex: 1, p: { xs: 2.5, md: 4 }, position: 'relative', maxWidth: '1400px', mx: 'auto', width: '100%' }}>
        <Typography variant="h4" sx={{ fontWeight: 800, color: '#0F172A', mb: 3, letterSpacing: -0.5 }}>
          รถยนต์
        </Typography>

        {/* Search bar */}
        <Box sx={{ display: 'flex', gap: 1.5, mb: 3.5 }}>
          <TextField
            fullWidth
            size="medium"
            placeholder="ค้นหารถยนต์ (ชื่อรุ่น, ยี่ห้อ, สี, ทะเบียน)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            sx={{
              backgroundColor: '#FFFFFF',
              borderRadius: '12px',
              '& .MuiOutlinedInput-root': {
                borderRadius: '12px',
              },
            }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ color: '#64748B' }} />
                  </InputAdornment>
                ),
              },
            }}
          />
          <Button
            variant="contained"
            startIcon={<SearchIcon />}
            sx={{
              backgroundColor: '#CD0D13',
              color: '#FFFFFF',
              fontWeight: 700,
              px: 3.5,
              borderRadius: '12px',
              whiteSpace: 'nowrap',
              textTransform: 'none',
              fontSize: '0.95rem',
              boxShadow: '0 2px 8px rgba(205, 13, 19, 0.25)',
              '&:hover': { backgroundColor: '#B00B10' },
            }}
          >
            ค้นหา
          </Button>
        </Box>

        {/* Loading state */}
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 10, flexDirection: 'column', gap: 2 }}>
            <CircularProgress sx={{ color: '#CD0D13' }} size={45} />
            <Typography sx={{ color: '#64748B', fontSize: '0.9rem', fontWeight: 500 }}>
              กำลังโหลดรายการรถยนต์...
            </Typography>
          </Box>
        ) : (
          /* Car cards list */
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pb: 8 }}>
            {filteredCars.length > 0 ? (
              filteredCars.map((car, index) => (
                <Box key={car.id || index}>
                  <CarCard
                    {...car}
                    onEdit={(id: string | number) => navigate(`/CarList/edit/${id}`)}
                    onSettings={(id: string | number) => handleSettingsClick(id, car.status)}
                  />
                </Box>
              ))
            ) : (
              <Box sx={{ textAlign: 'center', py: 8, bgcolor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E2E8F0' }}>
                <Typography sx={{ color: '#64748B', fontWeight: 600 }}>
                  ไม่พบรายการรถยนต์ที่ค้นหา
                </Typography>
              </Box>
            )}
          </Box>
        )}

        {/* Floating add button */}
        <Fab
          variant="extended"
          onClick={() => navigate('/CarList/new')}
          sx={{
            position: 'fixed',
            bottom: 36,
            right: 36,
            backgroundColor: '#CD0D13',
            color: '#FFFFFF',
            fontWeight: 700,
            fontSize: '0.95rem',
            px: 3,
            py: 1,
            borderRadius: '14px',
            textTransform: 'none',
            boxShadow: '0 4px 14px rgba(205, 13, 19, 0.35)',
            '&:hover': { backgroundColor: '#B00B10' },
            zIndex: 10,
          }}
        >
          <AddIcon sx={{ mr: 1 }} />
          เพิ่มรถยนต์
        </Fab>

        <Snackbar
          open={rentedBlockOpen}
          autoHideDuration={3500}
          onClose={() => setRentedBlockOpen(false)}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        >
          <Alert severity="warning" sx={{ width: '100%', fontWeight: 'bold', borderRadius: '10px' }}>
            รถคันนี้อยู่ในสถานะ Rented ไม่สามารถตรวจสอบ/แก้ไขสภาพรถได้จนกว่าจะคืนรถ
          </Alert>
        </Snackbar>
      </Box>
    </Box>
  );
}