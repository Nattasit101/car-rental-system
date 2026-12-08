// frontend/src/components/Hero.tsx
import { useState, useEffect, useRef } from 'react';
import {
  Box,
  Typography,
  Button,
  Container,
  MenuItem,
  Paper,
  Checkbox,
  FormControlLabel,
  TextField,
  InputAdornment,
  Select,
  FormControl,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Card,
  CardContent,
  Chip,
  Stack,
  Divider,
} from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import GroupIcon from '@mui/icons-material/Group';
import SettingsIcon from '@mui/icons-material/Settings';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment';
import PercentIcon from '@mui/icons-material/Percent';
import NewReleasesIcon from '@mui/icons-material/NewReleases';
import SecurityIcon from '@mui/icons-material/Security';
import axios from 'axios';
import { useNavigate, useSearchParams } from 'react-router-dom';
import heroBg from '../assets/hero-bg.jpg';

interface LocationItem {
  ID: number;
  name: string;
}

interface CarModelItem {
  CarModelID?: string;
  brand: string;
  model_name: string;
  category?: string;
  body_type?: string;
  capacity: number;
  transmission?: string;
  fuel_type: string;
}

interface CarItem {
  car_id?: string;
  ID?: number;
  license_plate: string;
  color: string;
  rental_rate_per_day: number;
  effective_rental_rate?: number;
  transmission: string;
  category?: string;
  car_image?: string;
  created_at?: string;
  car_model?: CarModelItem;
  status?: string;
}

interface DealCarItem extends CarItem {
  dealBadge: {
    label: string;
    icon: React.ReactNode;
  };
  customDiscountRate?: number;
}

const DEFAULT_CATEGORY = 'ทั้งหมด';

const formatDateTimeLocal = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

export default function Hero() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const resultsRef = useRef<HTMLDivElement>(null);

  const existingCarId = searchParams.get('car_id');
  const existingPickup = searchParams.get('pickup_id');
  const existingReturn = searchParams.get('return_id');
  const existingStart = searchParams.get('start');
  const existingEnd = searchParams.get('end');

  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [sameLocation, setSameLocation] = useState(
    existingPickup && existingReturn ? existingPickup === existingReturn : true
  );

  const [pickUpLocationId, setPickUpLocationId] = useState<number | string>(
    existingPickup || ''
  );
  const [dropOffLocationId, setDropOffLocationId] = useState<number | string>(
    existingReturn || ''
  );

  const [pickUpDate, setPickUpDate] = useState(existingStart || '');
  const [dropOffDate, setDropOffDate] = useState(existingEnd || '');

  const [isChecking, setIsChecking] = useState(false);
  const [openAlertModal, setOpenAlertModal] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');

  const [carList, setCarList] = useState<CarItem[]>([]);
  const [featuredDeals, setFeaturedDeals] = useState<DealCarItem[]>([]);
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [selectedCategory, setSelectedCategory] = useState<string>(DEFAULT_CATEGORY);
  const [categories, setCategories] = useState<string[]>([DEFAULT_CATEGORY]);

  const now = new Date();
  const minDateTime = formatDateTimeLocal(now);

  useEffect(() => {
    axios
      .get('http://localhost:8080/api/locations')
      .then((res) => {
        const resultData = Array.isArray(res.data)
          ? res.data
          : res.data.data || res.data.locations || [];
        setLocations(Array.isArray(resultData) ? resultData : []);
      })
      .catch((err) => {
        console.error('Error fetching locations:', err);
      });
  }, []);

  // ดึงประเภทรถ (category) จากตาราง car_models โดยตรง
  // เพื่อให้เมนูตัวกรองอัปเดตอัตโนมัติเมื่อมีการเพิ่มหมวดหมู่ใหม่ในระบบ
  useEffect(() => {
    axios
      .get('http://localhost:8080/api/v1/car-models')
      .then((res) => {
        const carModels: CarModelItem[] = res.data.data || res.data || [];
        const uniqueCategories = Array.from(
          new Set(
            carModels
              .map((m) => m.category?.trim())
              .filter((c): c is string => !!c)
          )
        ).sort((a, b) => a.localeCompare(b));
        setCategories([DEFAULT_CATEGORY, ...uniqueCategories]);
      })
      .catch((err) => {
        console.error('Error fetching car model categories:', err);
        // หากดึงไม่สำเร็จ ให้เหลืออย่างน้อยตัวเลือก "ทั้งหมด"
        setCategories([DEFAULT_CATEGORY]);
      });
  }, []);

  const handlePickUpChange = (value: number | string) => {
    setPickUpLocationId(value);
    if (sameLocation) {
      setDropOffLocationId(value);
    }
  };

  const checkScheduleAvailability = async (pickupLocId: number | string, start: string, end: string) => {
    try {
      const res = await axios.get(`http://localhost:8080/api/v1/bookings/check-availability`, {
        params: {
          pickup_id: pickupLocId,
          start: start,
          end: end,
          car_id: existingCarId || undefined,
        },
      });

      if (res.data && res.data.is_available !== undefined) {
        return res.data.is_available;
      }
      return true;
    } catch (err: any) {
      console.warn('API check-availability endpoint warning:', err);
      return true;
    }
  };

  const processFeaturedDeals = async (cars: CarItem[]) => {
    if (!cars || cars.length === 0) return;

    let topModelName = '';
    try {
      const dashRes = await axios.get('http://localhost:8080/api/v1/dashboard/summary');
      const topRevenueModels = dashRes.data?.data?.fleet_overview?.top_revenue_models;
      if (topRevenueModels && topRevenueModels.length > 0) {
        topModelName = topRevenueModels[0].model_name;
      }
    } catch (e) {
      console.warn('Could not fetch dashboard stats for deals:', e);
    }

    // 📌 ดึงข้อมูลโปรโมชันจาก Endpoint /api/promotions (สอดคล้องกับ GetAllPromotions ใน Go Controller)
    let matchedPromoCar: CarItem | undefined = undefined;
    let promoDiscount = 0;
    let promoName = '';

    try {
      const promoRes = await axios.get('http://localhost:8080/api/promotions');
      const promos = promoRes.data?.promotions || promoRes.data?.data || promoRes.data || [];
      
      if (Array.isArray(promos) && promos.length > 0) {
        // ค้นหาโปรโมชันแรกที่เปิดใช้งานและมีส่วนลดค่าเช่า
        const activePromo = promos.find((p: any) => Number(p.rental_discount_rate || 0) > 0);
        
        if (activePromo) {
          promoDiscount = Number(activePromo.rental_discount_rate);
          promoName = activePromo.promotion_name || 'ข้อเสนอพิเศษ';

          if (activePromo.apply_to_all_car_models) {
            // ถ้าใช้ได้กับทุกรุ่น ให้หยิบคันแรกมาแสดง
            matchedPromoCar = cars[0];
          } else if (activePromo.car_models && activePromo.car_models.length > 0) {
            // ถ้าระบุรุ่นรถเฉพาะเจาะจง ให้หากรุ๊ปรถที่ตรงกับ CarModelID ในโปรโมชัน
            const targetModelID = activePromo.car_models[0].car_model_id || activePromo.car_models[0].CarModelID;
            matchedPromoCar = cars.find((c) => {
              const cModelId = c.car_model?.CarModelID || (c.car_model as any)?.car_model_id;
              return cModelId === targetModelID || `${c.car_model?.brand} ${c.car_model?.model_name}`.includes(activePromo.car_models[0].model_name);
            });
          }
        }
      }
    } catch (e) {
      console.warn('Could not fetch promotions:', e);
    }

    const sortedByNewest = [...cars].sort((a, b) => {
      const dateA = new Date(a.created_at || 0).getTime();
      const dateB = new Date(b.created_at || 0).getTime();
      if (dateA !== dateB) return dateB - dateA;
      return Number(b.ID || 0) - Number(a.ID || 0);
    });
    const latestCar: CarItem = sortedByNewest[0] || cars[0];

    const sortedByPrice = [...cars].sort((a, b) => Number(a.effective_rental_rate || a.rental_rate_per_day) - Number(b.effective_rental_rate || b.rental_rate_per_day));
    
    const cheapestCar = sortedByPrice[0];
    const popularCar = cars.find((c) => c.car_model?.model_name === topModelName) || sortedByPrice[1] || cars[0];
    
    // หากไม่พบรถที่ผูกกับโปรโมชัน ให้ใช้รถลำดับถัดไปแทน
    const specialCar = matchedPromoCar || sortedByPrice[Math.min(2, sortedByPrice.length - 1)] || cars[0];
    const specialDiscount = matchedPromoCar ? promoDiscount : 0;

    const newCar = latestCar;

    const deals: DealCarItem[] = [
      {
        ...cheapestCar,
        dealBadge: { label: 'ราคาดีที่สุด', icon: <PercentIcon sx={{ fontSize: 13 }} /> },
      },
      {
        ...popularCar,
        dealBadge: { label: 'ยอดนิยม', icon: <LocalFireDepartmentIcon sx={{ fontSize: 13 }} /> },
      },
      {
        ...specialCar,
        dealBadge: { label: specialDiscount > 0 ? `${promoName} (-${specialDiscount}%)` : 'ข้อเสนอพิเศษ', icon: <LocalOfferIcon sx={{ fontSize: 13 }} /> },
        customDiscountRate: specialDiscount,
      },
      {
        ...newCar,
        dealBadge: { label: 'รถแนะนำเข้าใหม่', icon: <NewReleasesIcon sx={{ fontSize: 13 }} /> },
      },
    ];

    setFeaturedDeals(deals);
  };

  const handleSearch = async () => {
    if (!pickUpLocationId) {
      alert('กรุณาเลือกสาขารับรถ');
      return;
    }

    const finalDropOffId = sameLocation ? pickUpLocationId : dropOffLocationId;
    if (!sameLocation && !finalDropOffId) {
      alert('กรุณาเลือกสาขาคืนรถ');
      return;
    }

    if (!pickUpDate) {
      alert('กรุณาเลือกวันและเวลารับรถ');
      return;
    }

    if (!dropOffDate) {
      alert('กรุณาเลือกวันและเวลาคืนรถ');
      return;
    }

    const userStartDate = new Date(pickUpDate);
    const userEndDate = new Date(dropOffDate);

    if (userEndDate <= userStartDate) {
      alert('วันและเวลาคืนรถ ต้องอยู่หลังจากวันรับรถ');
      return;
    }

    setIsChecking(true);
    const isAvailable = await checkScheduleAvailability(pickUpLocationId, pickUpDate, dropOffDate);
    setIsChecking(false);

    if (!isAvailable) {
      setAlertMessage(
        'ขออภัย ในช่วงวัน-เวลา และสาขาที่คุณเลือก มีการจองเต็มหรือปิดซ่อมบำรุงแล้ว กรุณาเลือกวันเวลาหรือสาขาใหม่อีกครั้ง'
      );
      setOpenAlertModal(true);
      return;
    }

    axios
      .get('http://localhost:8080/api/v1/cars', {
        params: {
          start: pickUpDate,
          end: dropOffDate,
          status: 'Available',
        },
      })
      .then((res) => {
        const carsData: CarItem[] = res.data.data || res.data || [];
        setCarList(carsData);
        processFeaturedDeals(carsData);
        setHasSearched(true);

        setTimeout(() => {
          resultsRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 150);
      })
      .catch((err) => {
        console.error('Error fetching cars:', err);
        alert('เกิดข้อผิดพลาดในการดึงข้อมูลรถจากระบบ');
      });
  };

  const finalDropOffId = sameLocation ? pickUpLocationId : dropOffLocationId;

  const filteredCars = carList
    .filter((car) => !car.status || car.status === 'Available')
    .filter((car) => {
      if (selectedCategory === DEFAULT_CATEGORY) return true;
      const categoryName = (
        car.category ||
        car.car_model?.category ||
        car.car_model?.body_type ||
        car.car_model?.model_name ||
        ''
      ).toLowerCase();
      return categoryName.includes(selectedCategory.toLowerCase());
    });

  const handleBookingRedirect = (carId?: string | number) => {
    const cId = carId || existingCarId || 'CAR-001';
    const targetBookingUrl = `/Booking?car_id=${cId}&pickup_id=${pickUpLocationId}&return_id=${finalDropOffId}&start=${pickUpDate}&end=${dropOffDate}`;

    const token = localStorage.getItem('token') || localStorage.getItem('id');
    if (!token) {
      navigate('/login', { state: { from: targetBookingUrl } });
    } else {
      navigate(targetBookingUrl);
    }
  };

  const renderCarCard = (car: DealCarItem | CarItem, badgeInfo?: { label: string; icon: React.ReactNode }, keyId?: string | number) => {
    const model = car.car_model;
    const carTitle = model ? `${model.brand} ${model.model_name}` : 'รถยนต์พรีเมียม';
    
    let baseRate = Number(car.effective_rental_rate ?? car.rental_rate_per_day ?? 0);
    const discountRate = ('customDiscountRate' in car ? car.customDiscountRate : 0) || 0;
    const rate = discountRate > 0 ? Math.round(baseRate * (1 - discountRate / 100)) : baseRate;

    const carImgUrl = car.car_image || 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=600';
    const carId = car.car_id || car.ID;

    return (
      <Card
        key={keyId || carId}
        sx={{
          position: 'relative',
          overflow: 'visible',
          borderRadius: '20px',
          border: '1px solid #E2E8F0',
          boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          height: '100%',
          bgcolor: '#FFFFFF',
          pt: badgeInfo ? 3.5 : 2,
          transition: 'all 0.25s ease',
          '&:hover': {
            transform: 'translateY(-5px)',
            boxShadow: '0 12px 24px rgba(15, 23, 42, 0.08)',
            borderColor: badgeInfo ? '#FECACA' : '#CBD5E1',
          },
        }}
      >
        {badgeInfo ? (
          <Box
            sx={{
              position: 'absolute',
              top: -13,
              left: '50%',
              transform: 'translateX(-50%)',
              bgcolor: '#FEE2E2',
              color: '#CD0D13',
              border: '1px solid #FECACA',
              borderRadius: '20px',
              px: 1.8,
              py: 0.35,
              display: 'flex',
              alignItems: 'center',
              gap: 0.6,
              fontWeight: 700,
              fontSize: '0.75rem',
              fontFamily: 'Kanit, sans-serif',
              boxShadow: '0 2px 6px rgba(205, 13, 19, 0.12)',
              whiteSpace: 'nowrap',
              zIndex: 3,
            }}
          >
            {badgeInfo.icon}
            <span>{badgeInfo.label}</span>
          </Box>
        ) : (
          <Box sx={{ px: 2.5, mb: 1 }}>
            <Chip
              label="พร้อมให้บริการ"
              size="small"
              icon={<CheckCircleIcon sx={{ color: '#16A34A !important', fontSize: '14px !important' }} />}
              sx={{
                bgcolor: '#DCFCE7',
                color: '#16A34A',
                fontWeight: 700,
                fontSize: '11px',
                fontFamily: 'Kanit, sans-serif',
                borderRadius: '6px',
              }}
            />
          </Box>
        )}

        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 135, px: 2, my: 1 }}>
            <Box
              component="img"
              src={carImgUrl}
              alt={carTitle}
              sx={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
            />
          </Box>

          <CardContent sx={{ px: 2.5, py: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 800, color: '#0F172A', fontSize: '17px', mb: 1.5, fontFamily: 'Kanit, sans-serif' }}>
              {carTitle}
            </Typography>

            <Stack spacing={1} sx={{ mb: 1.5 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: '#64748B', fontSize: '13px', fontFamily: 'Kanit, sans-serif' }}>
                <GroupIcon sx={{ fontSize: 17, color: '#CD0D13' }} />
                <span>{model?.capacity || 5} ที่นั่ง</span>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: '#64748B', fontSize: '13px', fontFamily: 'Kanit, sans-serif' }}>
                <SettingsIcon sx={{ fontSize: 17, color: '#CD0D13' }} />
                <span>{car.transmission === 'Auto' || model?.transmission === 'Auto' ? 'เกียร์อัตโนมัติ' : car.transmission || 'เกียร์อัตโนมัติ'}</span>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: '#64748B', fontSize: '13px', fontFamily: 'Kanit, sans-serif' }}>
                <SecurityIcon sx={{ fontSize: 17, color: '#CD0D13' }} />
                <span>ประกันภัยพื้นฐานรวมอยู่ด้วย</span>
              </Box>
            </Stack>
          </CardContent>
        </Box>

        <Box sx={{ p: 2.5, pt: 0 }}>
          <Divider sx={{ mb: 2, borderColor: '#F1F5F9' }} />
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 2 }}>
            <Typography variant="caption" sx={{ color: '#64748B', fontFamily: 'Kanit, sans-serif' }}>อัตราค่าเช่า:</Typography>
            <Box sx={{ textAlign: 'right' }}>
              {discountRate > 0 && (
                <Typography variant="caption" sx={{ color: '#94A3B8', textDecoration: 'line-through', display: 'block', fontFamily: 'Kanit, sans-serif' }}>
                  ฿{baseRate.toLocaleString()}
                </Typography>
              )}
              <Typography variant="subtitle1" sx={{ fontWeight: 900, color: '#CD0D13', fontFamily: 'Kanit, sans-serif' }}>
                ฿{rate.toLocaleString()}<Typography component="span" variant="caption" color="text.secondary">/วัน</Typography>
              </Typography>
            </Box>
          </Box>

          <Button
            fullWidth
            variant="contained"
            onClick={() => handleBookingRedirect(carId)}
            sx={{
              bgcolor: '#CD0D13',
              color: '#FFFFFF',
              borderRadius: '10px',
              fontWeight: 700,
              textTransform: 'none',
              py: 1.1,
              fontSize: '0.9rem',
              fontFamily: 'Kanit, sans-serif',
              boxShadow: '0 2px 8px rgba(205, 13, 19, 0.25)',
              '&:hover': { bgcolor: '#B00B10' },
            }}
          >
            จองเลย ({rate.toLocaleString()} บาท)
          </Button>
        </Box>
      </Card>
    );
  };

  return (
    <Box>
      {/* 1. Hero Search Section */}
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          minHeight: 'calc(100vh - 70px)',
          backgroundImage: `url(${heroBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          color: 'white',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          pt: 6,
          pb: 8,
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'linear-gradient(to right, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.2) 100%)',
            zIndex: 1,
          },
        }}
      >
        <Container maxWidth="xl" sx={{ position: 'relative', zIndex: 2 }}>
          <Typography
            variant="subtitle2"
            sx={{ color: '#CD0D13', fontWeight: 'bold', letterSpacing: 1, mb: 1, textShadow: '2px 2px 4px rgba(0,0,0,0.8)' }}
          >
            EXCEPTIONAL CARS. EXCEPTIONAL EXPERIENCE.
          </Typography>
          <Typography
            variant="h2"
            sx={{ fontWeight: 900, mb: 2, letterSpacing: -1, textShadow: '2px 4px 8px rgba(0,0,0,0.7)' }}
          >
            FIND YOUR <br />
            <span style={{ color: '#CD0D13' }}>PERFECT MATCH</span>
          </Typography>
          <Typography
            variant="body1"
            sx={{ mb: 4, maxWidth: '400px', color: '#ccc', textShadow: '1px 1px 3px rgba(0,0,0,0.8)' }}
          >
            Shop our wide selection of quality new and pre-owned vehicles.
          </Typography>

          <Paper
            elevation={3}
            sx={{
              p: 3,
              backgroundColor: 'rgba(20, 20, 20, 0.65)',
              backdropFilter: 'blur(10px)',
              color: 'white',
              borderRadius: 3,
              boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              maxWidth: '1000px',
              mx: 'auto',
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                สถานที่
              </Typography>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={sameLocation}
                    onChange={(e) => {
                      setSameLocation(e.target.checked);
                      if (e.target.checked) setDropOffLocationId(pickUpLocationId);
                    }}
                    sx={{ color: 'white', '&.Mui-checked': { color: '#CD0D13' } }}
                  />
                }
                label={<Typography variant="body2" sx={{ color: 'white' }}>คืนรถที่เดิม</Typography>}
              />
            </Box>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: sameLocation ? '1fr' : { xs: '1fr', sm: '1fr 1fr' },
                gap: 2,
                mb: 2.5,
              }}
            >
              <FormControl fullWidth size="small">
                <Select
                  displayEmpty
                  value={pickUpLocationId}
                  onChange={(e) => handlePickUpChange(e.target.value)}
                  startAdornment={
                    <InputAdornment position="start" sx={{ mr: 1, ml: -0.5 }}>
                      <LocationOnIcon sx={{ color: '#CD0D13', fontSize: 22 }} />
                    </InputAdornment>
                  }
                  sx={{
                    backgroundColor: 'white',
                    borderRadius: 2,
                    fontSize: '0.875rem',
                    '& .MuiOutlinedInput-input': { py: '8.5px', fontSize: '0.875rem' },
                  }}
                >
                  <MenuItem value="" disabled sx={{ fontSize: '0.875rem' }}>
                    <span style={{ color: '#888' }}>-- เลือกสาขารับรถ --</span>
                  </MenuItem>
                  {locations.map((loc) => (
                    <MenuItem key={loc.ID} value={loc.ID} sx={{ fontSize: '0.875rem' }}>
                      {loc.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {!sameLocation && (
                <FormControl fullWidth size="small">
                  <Select
                    displayEmpty
                    value={dropOffLocationId}
                    onChange={(e) => setDropOffLocationId(e.target.value)}
                    startAdornment={
                      <InputAdornment position="start" sx={{ mr: 1, ml: -0.5 }}>
                        <LocationOnIcon sx={{ color: '#CD0D13', fontSize: 22 }} />
                      </InputAdornment>
                    }
                    sx={{
                      backgroundColor: 'white',
                      borderRadius: 2,
                      fontSize: '0.875rem',
                      '& .MuiOutlinedInput-input': { py: '8.5px', fontSize: '0.875rem' },
                    }}
                  >
                    <MenuItem value="" disabled sx={{ fontSize: '0.875rem' }}>
                      <span style={{ color: '#888' }}>-- เลือกสาขาคืนรถ --</span>
                    </MenuItem>
                    {locations.map((loc) => (
                      <MenuItem key={loc.ID} value={loc.ID} sx={{ fontSize: '0.875rem' }}>
                        {loc.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
            </Box>

            <Typography variant="body1" sx={{ fontWeight: 'bold', mb: 1 }}>
              วันและเวลา
            </Typography>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                gap: 2,
                mb: 3,
              }}
            >
              <TextField
                type="datetime-local"
                value={pickUpDate}
                onChange={(e) => setPickUpDate(e.target.value)}
                slotProps={{
                  htmlInput: { min: minDateTime },
                  input: {
                    startAdornment: (
                      <InputAdornment position="start" sx={{ mr: 1, ml: -0.5 }}>
                        <CalendarTodayIcon sx={{ color: '#CD0D13', fontSize: 22 }} />
                      </InputAdornment>
                    ),
                  },
                }}
                size="small"
                fullWidth
                sx={{
                  backgroundColor: 'white',
                  borderRadius: 2,
                  '& .MuiInputBase-input': { fontSize: '0.875rem', py: '8.5px', color: pickUpDate ? 'inherit' : '#888' },
                }}
              />

              <TextField
                type="datetime-local"
                value={dropOffDate}
                onChange={(e) => setDropOffDate(e.target.value)}
                slotProps={{
                  htmlInput: { min: pickUpDate || minDateTime },
                  input: {
                    startAdornment: (
                      <InputAdornment position="start" sx={{ mr: 1, ml: -0.5 }}>
                        <CalendarTodayIcon sx={{ color: '#CD0D13', fontSize: 22 }} />
                      </InputAdornment>
                    ),
                  },
                }}
                size="small"
                fullWidth
                sx={{
                  backgroundColor: 'white',
                  borderRadius: 2,
                  '& .MuiInputBase-input': { fontSize: '0.875rem', py: '8.5px', color: dropOffDate ? 'inherit' : '#888' },
                }}
              />
            </Box>

            <Button
              fullWidth
              variant="contained"
              disabled={isChecking}
              onClick={handleSearch}
              sx={{
                backgroundColor: '#CD0D13',
                fontWeight: 'bold',
                fontSize: '1.1rem',
                py: 1.2,
                borderRadius: 2,
                '&:hover': { backgroundColor: '#a90a0f' },
              }}
            >
              {isChecking ? (
                <CircularProgress size={24} sx={{ color: 'white' }} />
              ) : existingCarId ? (
                'อัปเดตการจอง'
              ) : (
                'ค้นหา'
              )}
            </Button>
          </Paper>
        </Container>
      </Box>

      {/* 2. Car Selection & Results Section */}
      <Box ref={resultsRef} sx={{ maxWidth: 1280, mx: 'auto', py: 8, px: 3 }}>
        {hasSearched ? (
          <>
            {/* --- SECTION 1: ดีลพิเศษแนะนำจาก Dashboard & Promotions --- */}
            {featuredDeals.length > 0 && (
              <Box sx={{ mb: 7 }}>
                <Box sx={{ textAlign: 'center', mb: 5 }}>
                  <Chip
                    label="HOT PROMOTION & DASHBOARD INSIGHTS"
                    size="small"
                    sx={{
                      bgcolor: '#FEE2E2',
                      color: '#CD0D13',
                      fontWeight: 800,
                      fontSize: '0.75rem',
                      borderRadius: '6px',
                      mb: 1,
                      fontFamily: 'Kanit, sans-serif',
                    }}
                  />
                  <Typography variant="h4" sx={{ fontWeight: 900, color: '#0F172A', letterSpacing: -0.5, fontFamily: 'Kanit, sans-serif' }}>
                    ข้อเสนอพิเศษและดีลยอดนิยม
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#64748B', mt: 0.5, fontSize: '0.95rem', fontFamily: 'Kanit, sans-serif' }}>
                    คัดสรรรถยนต์ยอดนิยมจากสถิติระบบและราคาที่ดีที่สุดสำหรับคุณ
                  </Typography>
                </Box>

                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
                    gap: 3,
                    pt: 2,
                    overflow: 'visible',
                  }}
                >
                  {featuredDeals.map((deal, idx) =>
                    renderCarCard(deal, deal.dealBadge, `deal-${deal.car_id || idx}`)
                  )}
                </Box>

                <Divider sx={{ my: 7, borderColor: '#E2E8F0' }} />
              </Box>
            )}

            {/* --- SECTION 2: เลือกรถที่เหมาะสมกับคุณ & หมวดหมู่ --- */}
            <Box sx={{ textAlign: 'center', mb: 4 }}>
              <Typography variant="h4" sx={{ fontWeight: 900, color: '#0F172A', letterSpacing: -0.5, fontFamily: 'Kanit, sans-serif' }}>
                เลือกรถที่เหมาะสมกับคุณ
              </Typography>
              <Typography variant="body2" sx={{ color: '#64748B', mt: 0.5, fontSize: '0.95rem', fontFamily: 'Kanit, sans-serif' }}>
                แสดงรถยนต์ที่พร้อมให้บริการสำหรับสาขาและช่วงเวลาที่คุณเลือก
              </Typography>

              {/* ปุ่มกรองประเภทรถ */}
              <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1.5, mt: 3, flexWrap: 'wrap' }}>
                {categories.map((cat) => {
                  const isSelected = selectedCategory === cat;
                  return (
                    <Button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      variant={isSelected ? 'contained' : 'outlined'}
                      sx={{
                        borderRadius: '30px',
                        px: 3,
                        py: 0.7,
                        fontWeight: 700,
                        fontSize: '0.85rem',
                        textTransform: 'none',
                        fontFamily: 'Kanit, sans-serif',
                        borderColor: isSelected ? '#CD0D13' : '#E2E8F0',
                        bgcolor: isSelected ? '#CD0D13' : '#FFFFFF',
                        color: isSelected ? '#FFFFFF' : '#475569',
                        boxShadow: isSelected ? '0 2px 8px rgba(205, 13, 19, 0.25)' : 'none',
                        '&:hover': {
                          bgcolor: isSelected ? '#B00B10' : '#F1F5F9',
                          borderColor: isSelected ? '#B00B10' : '#CBD5E1',
                        },
                      }}
                    >
                      {cat}
                    </Button>
                  );
                })}
              </Box>
            </Box>

            {/* Grid รายการรถยนต์ทั้งหมด */}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
                gap: 3,
              }}
            >
              {filteredCars.map((car, idx) => renderCarCard(car, undefined, car.car_id || car.ID || idx))}
            </Box>
          </>
        ) : (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography variant="body1" sx={{ color: '#94A3B8', fontStyle: 'italic', fontFamily: 'Kanit, sans-serif' }}>
              กรุณาเลือกสถานที่และวันเวลารับ-คืนรถด้านบน แล้วกดปุ่ม "ค้นหา" เพื่อแสดงรายการรถที่พร้อมให้บริการ
            </Typography>
          </Box>
        )}
      </Box>

      {/* Modal แจ้งเตือนรถเต็ม */}
      <Dialog
        open={openAlertModal}
        onClose={() => setOpenAlertModal(false)}
        maxWidth="xs"
        fullWidth
        slotProps={{
          paper: { sx: { borderRadius: 3, p: 1 } },
        }}
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, color: '#dc2626', fontWeight: 'bold', fontFamily: 'Kanit, sans-serif' }}>
          <WarningAmberIcon color="error" />
          ช่วงเวลาไม่ว่าง
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1" sx={{ color: '#334155', fontFamily: 'Kanit, sans-serif' }}>
            {alertMessage}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ pb: 2, pr: 2 }}>
          <Button
            onClick={() => setOpenAlertModal(false)}
            variant="contained"
            sx={{
              backgroundColor: '#dc2626',
              fontWeight: 'bold',
              borderRadius: 2,
              fontFamily: 'Kanit, sans-serif',
              '&:hover': { backgroundColor: '#b91c1c' },
            }}
          >
            เลือกวันและเวลาใหม่
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}