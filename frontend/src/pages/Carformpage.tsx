// frontend/src/pages/Carformpage.tsx
import { useState, useRef, useEffect } from 'react';
import {
  Box,
  Typography,
  TextField,
  MenuItem,
  InputAdornment,
  Button,
  Avatar,
  Alert,
  Paper,
  Grid,
} from '@mui/material';
import {
  DirectionsCarOutlined as CarIcon,
  CloudUploadOutlined as UploadIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Close as CloseIcon,
  Save as SaveIcon,
  PhotoCameraOutlined as PhotoCameraIcon,
  SecurityOutlined as InsuranceIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { fetchCarModels, fetchCars, type CarModel, type Car } from '../services/https/Car';

export interface CarFormData {
  carId: string;
  plateNumber: string;
  vin: string;
  brand: string;
  model: string;
  year: number;
  color: string;
  category: string;
  seats: number;
  fuelType: string;
  price: number;
  transmission: string;
  status: string;
  imageUrl?: string;
  image: File | null;
  carModelId?: string;
  // ข้อมูลประกันภัย (เชื่อมกับตาราง insurance_policies ผ่าน car_id)
  insurancePolicyNo: string;
  insuranceCompany: string;
  insuranceStartDate: string; // YYYY-MM-DD (ใช้กับ <input type="date">)
  insuranceEndDate: string; // YYYY-MM-DD
  insuranceCoverageType: string;
}

const YEARS = Array.from({ length: 15 }, (_, i) => new Date().getFullYear() - i);

const EMPTY_FORM: CarFormData = {
  carId: '',
  plateNumber: '',
  vin: '',
  brand: '',
  model: '',
  year: new Date().getFullYear(),
  color: '',
  category: 'Sedan',
  seats: 5,
  fuelType: 'Gasoline',
  price: 0,
  transmission: 'Auto',
  status: 'Available',
  imageUrl: undefined,
  image: null,
  carModelId: undefined,
  insurancePolicyNo: '',
  insuranceCompany: '',
  insuranceStartDate: '',
  insuranceEndDate: '',
  insuranceCoverageType: 'ชั้น 1',
};

const STATUS_COLORS: Record<string, string> = {
  Available: '#1B8A3D',
  Rented: '#B26A00',
  Maintenance: '#B00020',
  Return: '#0288D1',
};

interface CarFormPageProps {
  title: string;
  initialValues?: Partial<CarFormData>;
  onSubmit: (data: CarFormData) => void;
  submitting?: boolean;
  submitError?: string | null;
}

const fieldLabelSx = {
  fontWeight: 'bold',
  color: '#4B5563',
  fontSize: '12px',
  display: 'block',
  mb: '6px',
} as const;

const inputSx = {
  bgcolor: '#FAFAFA',
  '& .MuiOutlinedInput-root': { borderRadius: '8px' },
} as const;

const sectionHeaderBoxSx = {
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
  mb: '20px',
  pb: '12px',
} as const;

const paperSx = {
  p: '24px',
  borderRadius: '12px',
  mb: '20px',
  border: '1px solid #E5E7EB',
  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
  bgcolor: '#FFFFFF',
} as const;

// เครื่องหมาย * สีแดงสำหรับ field ที่จำเป็นต้องกรอก
function RequiredAsterisk() {
  return (
    <Typography component="span" sx={{ color: '#D32F2F' }}>
      *
    </Typography>
  );
}

export default function CarFormPage({
  title,
  initialValues,
  onSubmit,
  submitting = false,
  submitError = null,
}: CarFormPageProps) {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const [carModels, setCarModels] = useState<CarModel[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<string>(
    initialValues?.carModelId || 'NEW'
  );
  const isNewModel = selectedModelId === 'NEW';

  const [form, setForm] = useState<CarFormData>({ ...EMPTY_FORM, ...initialValues });
  const [imagePreview, setImagePreview] = useState<string | null>(initialValues?.imageUrl ?? null);
  // รายชื่อรถทั้งหมด — ใช้เช็คว่าเลขทะเบียนที่กรอกซ้ำกับคันอื่นหรือไม่
  const [existingCars, setExistingCars] = useState<Car[]>([]);

  // ดึงรายชื่อรถทั้งหมดมาไว้เช็คทะเบียนซ้ำ
  useEffect(() => {
    fetchCars()
      .then((data: any) => {
        const carList = Array.isArray(data) ? data : (data?.data || []);
        setExistingCars(carList);
      })
      .catch((err) => console.warn('Cannot fetch cars for duplicate check:', err));
  }, []);

  // ดึงรายการรุ่นรถยนต์จาก Database
  useEffect(() => {
    fetchCarModels()
      .then((models) => {
        setCarModels(Array.isArray(models) ? models : []);
      })
      .catch((err) => console.warn('Cannot fetch car models:', err));
  }, []);

  // ซิงค์ initialValues เข้า Form เมื่ออยู่ในโหมดแก้ไข
  useEffect(() => {
    if (initialValues) {
      setForm((prev) => ({
        ...prev,
        ...initialValues,
        year: Number(initialValues.year) || new Date().getFullYear(),
        seats: Number(initialValues.seats) || 5,
        price: Number(initialValues.price) || 0,
      }));
      if (initialValues.carModelId) {
        setSelectedModelId(String(initialValues.carModelId));
      }
      if (initialValues.imageUrl) {
        setImagePreview(initialValues.imageUrl);
      }
    }
  }, [initialValues]);

  const handleChange = (field: keyof CarFormData, value: string | number) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  // จัดการเมื่อเลือกรุ่นรถใน Dropdown (เลือกรุ่นเดิมเพื่อ Auto-fill หรือเลือกสร้างรุ่นใหม่)
  const handleModelChange = (modelId: string) => {
    setSelectedModelId(modelId);

    if (modelId === 'NEW') {
      setForm((prev) => ({
        ...prev,
        carModelId: undefined,
        brand: '',
        model: '',
        category: 'Sedan',
        seats: 5,
      }));
    } else {
      const found = carModels.find((m) => String(m.car_model_id) === String(modelId));
      if (found) {
        setForm((prev) => ({
          ...prev,
          carModelId: modelId,
          brand: found.brand,
          model: found.model_name,
          category: found.category || 'Sedan',
          seats: Number(found.capacity) || 5,
        }));
      }
    }
  };

  const handleFile = (file: File | null) => {
    if (!file) return;
    setForm((prev) => ({ ...prev, image: file }));
    setImagePreview(URL.createObjectURL(file));
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files?.[0] ?? null);
  };

  // เช็คว่าทะเบียนที่กรอกซ้ำกับรถคันอื่นหรือไม่ (ไม่นับคันที่กำลังแก้ไขอยู่)
  const trimmedPlate = form.plateNumber.trim().toLowerCase();
  const isDuplicatePlate =
    trimmedPlate !== '' &&
    existingCars.some(
      (c) =>
        c.car_id !== form.carId &&
        (c.license_plate || '').trim().toLowerCase() === trimmedPlate
    );

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#F4F5F7', pb: 6, width: '100%' }}>
      <Box sx={{ p: { xs: 2, md: '24px' }, width: '100%', maxWidth: 'none', mx: 'auto' }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 3, color: '#1F2937' }}>
          {title}
        </Typography>

        <Grid container spacing={3}>
          {/* ================= ฝั่งซ้าย ================= */}
          <Grid size={{ xs: 12, lg: 8 }}>
            {/* ================= ข้อมูลรถยนต์ ================= */}
            <Paper sx={paperSx}>
              <Box sx={sectionHeaderBoxSx}>
                <Box sx={{ color: '#CD0D13', display: 'flex' }}>
                  <CarIcon sx={{ fontSize: 28 }} />
                </Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', fontSize: '18px', color: '#1F2937' }}>
                  ข้อมูลรถยนต์
                </Typography>
              </Box>

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={fieldLabelSx}>รหัสรถ (Car ID)</Typography>
                  <TextField
                    fullWidth
                    size="small"
                    value={form.carId || '(สร้างอัตโนมัติ)'}
                    disabled
                    placeholder="CAR-XXX"
                    sx={inputSx}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={fieldLabelSx}>เลขทะเบียน<RequiredAsterisk /></Typography>
                  <TextField
                    fullWidth
                    size="small"
                    value={form.plateNumber}
                    onChange={(e) => handleChange('plateNumber', e.target.value)}
                    placeholder="เช่น 1กก-0000"
                    error={isDuplicatePlate}
                    helperText={isDuplicatePlate ? 'เลขทะเบียนนี้ถูกใช้งานแล้ว' : ''}
                    sx={inputSx}
                    slotProps={{
                      input: {
                        endAdornment: form.plateNumber && (
                          <InputAdornment position="end">
                            {isDuplicatePlate ? (
                              <CancelIcon color="error" fontSize="small" />
                            ) : (
                              <CheckCircleIcon color="success" fontSize="small" />
                            )}
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={fieldLabelSx}>เลขตัวถัง<RequiredAsterisk /></Typography>
                  <TextField
                    fullWidth
                    size="small"
                    value={form.vin}
                    onChange={(e) => handleChange('vin', e.target.value)}
                    placeholder="ระบุเลขตัวถัง 17 หลัก"
                    sx={inputSx}
                  />
                </Grid>

                {/* เลือกรุ่นรถยนต์: Dropdown ไฮบริด */}
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={fieldLabelSx}>รุ่นรถยนต์ (Car Model)<RequiredAsterisk /></Typography>
                  <TextField
                    select
                    fullWidth
                    size="small"
                    value={selectedModelId}
                    onChange={(e) => handleModelChange(e.target.value)}
                    sx={inputSx}
                  >
                    <MenuItem value="NEW" sx={{ color: '#CD0D13', fontWeight: 'bold' }}>
                      + เพิ่มรุ่นรถยนต์ใหม่ (New Model)
                    </MenuItem>
                    {carModels.map((m) => (
                      <MenuItem key={m.car_model_id} value={m.car_model_id}>
                        {m.brand} {m.model_name} ({m.category} - {m.capacity} ที่นั่ง)
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={fieldLabelSx}>ยี่ห้อ<RequiredAsterisk /></Typography>
                  <TextField
                    fullWidth
                    size="small"
                    value={form.brand}
                    disabled={!isNewModel}
                    onChange={(e) => handleChange('brand', e.target.value)}
                    placeholder="เช่น Toyota, Honda"
                    helperText={!isNewModel ? 'อ้างอิงตามรุ่นรถที่เลือก' : ''}
                    sx={inputSx}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={fieldLabelSx}>รุ่น<RequiredAsterisk /></Typography>
                  <TextField
                    fullWidth
                    size="small"
                    value={form.model}
                    disabled={!isNewModel}
                    onChange={(e) => handleChange('model', e.target.value)}
                    placeholder="เช่น Camry, Civic"
                    helperText={!isNewModel ? 'อ้างอิงตามรุ่นรถที่เลือก' : ''}
                    sx={inputSx}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={fieldLabelSx}>ปี<RequiredAsterisk /></Typography>
                  <TextField
                    select
                    fullWidth
                    size="small"
                    value={form.year}
                    onChange={(e) => handleChange('year', Number(e.target.value))}
                    sx={inputSx}
                  >
                    {YEARS.map((y) => (
                      <MenuItem key={y} value={y}>{y}</MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={fieldLabelSx}>สี<RequiredAsterisk /></Typography>
                  <TextField
                    fullWidth
                    size="small"
                    value={form.color}
                    onChange={(e) => handleChange('color', e.target.value)}
                    placeholder="เช่น White, Black, Grey"
                    sx={inputSx}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={fieldLabelSx}>ประเภทรถ<RequiredAsterisk /></Typography>
                  <TextField
                    fullWidth
                    size="small"
                    value={form.category}
                    disabled={!isNewModel}
                    onChange={(e) => handleChange('category', e.target.value)}
                    placeholder="เช่น Sedan, SUV, Coupe"
                    sx={inputSx}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={fieldLabelSx}>ที่นั่ง</Typography>
                  <TextField
                    select
                    fullWidth
                    size="small"
                    value={form.seats}
                    disabled={!isNewModel}
                    onChange={(e) => handleChange('seats', Number(e.target.value))}
                    sx={inputSx}
                  >
                    {[2, 4, 5, 7, 8, 11].map((n) => (
                      <MenuItem key={n} value={n}>{n} ที่นั่ง</MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={fieldLabelSx}>ประเภทน้ำมัน</Typography>
                  <TextField
                    select
                    fullWidth
                    size="small"
                    value={form.fuelType}
                    onChange={(e) => handleChange('fuelType', e.target.value)}
                    sx={inputSx}
                  >
                    <MenuItem value="Gasoline">เบนซิน (Gasoline)</MenuItem>
                    <MenuItem value="Diesel">ดีเซล (Diesel)</MenuItem>
                    <MenuItem value="Hybrid">ไฮบริด (Hybrid)</MenuItem>
                    <MenuItem value="Electric">ไฟฟ้า (Electric)</MenuItem>
                  </TextField>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={fieldLabelSx}>เกียร์</Typography>
                  <TextField
                    select
                    fullWidth
                    size="small"
                    value={form.transmission}
                    onChange={(e) => handleChange('transmission', e.target.value)}
                    sx={inputSx}
                  >
                    <MenuItem value="Auto">Auto</MenuItem>
                    <MenuItem value="Manual">Manual</MenuItem>
                  </TextField>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={fieldLabelSx}>ราคา</Typography>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    value={form.price}
                    onChange={(e) => handleChange('price', Number(e.target.value))}
                    sx={inputSx}
                    slotProps={{
                      input: {
                        endAdornment: <InputAdornment position="end">฿/วัน</InputAdornment>,
                      },
                    }}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={fieldLabelSx}>สถานะ<RequiredAsterisk /></Typography>
                  <TextField
                    select
                    fullWidth
                    size="small"
                    value={form.status}
                    onChange={(e) => handleChange('status', e.target.value)}
                    sx={inputSx}
                  >
                    <MenuItem value="Available">Available</MenuItem>
                    <MenuItem value="Rented">Rented</MenuItem>
                    <MenuItem value="Maintenance">Maintenance</MenuItem>
                    <MenuItem value="Return">Return</MenuItem>
                  </TextField>
                </Grid>
              </Grid>
            </Paper>

            {/* ================= ข้อมูลประกันภัย ================= */}
            <Paper sx={paperSx}>
              <Box sx={sectionHeaderBoxSx}>
                <Box sx={{ color: '#CD0D13', display: 'flex' }}>
                  <InsuranceIcon sx={{ fontSize: 28 }} />
                </Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', fontSize: '18px', color: '#1F2937' }}>
                  ข้อมูลประกันภัย
                </Typography>
              </Box>

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={fieldLabelSx}>เลขที่กรมธรรม์</Typography>
                  <TextField
                    fullWidth
                    size="small"
                    value={form.insurancePolicyNo}
                    onChange={(e) => handleChange('insurancePolicyNo', e.target.value)}
                    placeholder="เช่น POL-2026-0001"
                    sx={inputSx}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={fieldLabelSx}>บริษัทประกันภัย</Typography>
                  <TextField
                    fullWidth
                    size="small"
                    value={form.insuranceCompany}
                    onChange={(e) => handleChange('insuranceCompany', e.target.value)}
                    placeholder="เช่น วิริยะประกันภัย"
                    sx={inputSx}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={fieldLabelSx}>ประเภทความคุ้มครอง</Typography>
                  <TextField
                    select
                    fullWidth
                    size="small"
                    value={form.insuranceCoverageType}
                    onChange={(e) => handleChange('insuranceCoverageType', e.target.value)}
                    sx={inputSx}
                  >
                    <MenuItem value="ชั้น 1">ชั้น 1</MenuItem>
                    <MenuItem value="ชั้น 2+">ชั้น 2+</MenuItem>
                    <MenuItem value="ชั้น 2">ชั้น 2</MenuItem>
                    <MenuItem value="ชั้น 3+">ชั้น 3+</MenuItem>
                    <MenuItem value="ชั้น 3">ชั้น 3</MenuItem>
                    <MenuItem value="พ.ร.บ.">พ.ร.บ.</MenuItem>
                  </TextField>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }} />

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={fieldLabelSx}>วันเริ่มคุ้มครอง</Typography>
                  <TextField
                    fullWidth
                    size="small"
                    type="date"
                    value={form.insuranceStartDate}
                    onChange={(e) => handleChange('insuranceStartDate', e.target.value)}
                    sx={inputSx}
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={fieldLabelSx}>วันสิ้นสุดความคุ้มครอง</Typography>
                  <TextField
                    fullWidth
                    size="small"
                    type="date"
                    value={form.insuranceEndDate}
                    onChange={(e) => handleChange('insuranceEndDate', e.target.value)}
                    sx={inputSx}
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                </Grid>
              </Grid>
            </Paper>

            {/* ================= รูปภาพรถยนต์ ================= */}
            <Paper sx={{ ...paperSx, mb: 0 }}>
              <Box sx={sectionHeaderBoxSx}>
                <Box sx={{ color: '#CD0D13', display: 'flex' }}>
                  <UploadIcon sx={{ fontSize: 28 }} />
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <PhotoCameraIcon sx={{ fontSize: 20, color: 'text.secondary' }} />
                  <Typography variant="subtitle2" sx={{ fontWeight: 'bold', fontSize: '18px', color: '#1F2937' }}>
                    รูปภาพรถยนต์
                  </Typography>
                  {imagePreview && (
                    <Avatar variant="rounded" src={imagePreview} sx={{ width: 28, height: 28, ml: 0.5 }} />
                  )}
                </Box>
              </Box>

              <Box
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                sx={{
                  display: 'block',
                  border: '1.5px dashed',
                  borderColor: dragOver ? '#CD0D13' : '#D1D5DB',
                  borderRadius: '8px',
                  p: '32px',
                  textAlign: 'center',
                  bgcolor: dragOver ? 'rgba(205,13,19,0.04)' : '#FAFAFA',
                  cursor: 'pointer',
                  overflow: 'hidden',
                  '&:hover': { bgcolor: dragOver ? 'rgba(205,13,19,0.04)' : '#F3F4F6', borderColor: '#9CA3AF' },
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  hidden
                  accept="image/png,image/jpeg,image/jpg,image/webp"
                  onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
                />

                {imagePreview ? (
                  <Avatar variant="rounded" src={imagePreview} sx={{ width: 140, height: 140, mx: 'auto', mb: 1.5, objectFit: 'contain' }} />
                ) : (
                  <Box sx={{ display: 'inline-flex', p: '12px', bgcolor: '#FFFFFF', borderRadius: '50%', color: '#CD0D13', mb: '12px' }}>
                    <UploadIcon />
                  </Box>
                )}

                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#1F2937', fontSize: '14px', mb: '4px' }}>
                  {imagePreview ? 'คลิกเพื่อเปลี่ยนรูปภาพ' : 'ลากและวางไฟล์ที่นี่ หรือคลิกเพื่ออัปโหลด'}
                </Typography>

                <Typography variant="caption" sx={{ color: '#9CA3AF', fontSize: '12px' }}>
                  PNG, JPG หรือ JPEG
                </Typography>
              </Box>
            </Paper>
          </Grid>

          {/* ================= ฝั่งขวา ================= */}
          <Grid size={{ xs: 12, lg: 4 }}>
            <Box sx={{ position: 'sticky', top: '24px' }}>
              <Paper sx={{ p: '24px', borderRadius: '12px', bgcolor: '#FFFFFF', border: '1px solid #E5E7EB' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', fontSize: '18px', mb: '16px' }}>
                  สรุปข้อมูล
                </Typography>

                <Box sx={{ p: '16px', mb: '16px', bgcolor: '#FAFAFA', borderRadius: '8px' }}>
                  <Typography variant="caption">
                    รถ: <b>{form.brand || form.model ? `${form.brand} ${form.model}`.trim() : '-'}</b>
                  </Typography>
                  <br />
                  <Typography variant="caption">
                    ทะเบียนรถ: <b>{form.plateNumber || '-'}</b>
                  </Typography>
                  <br />
                  <Typography variant="caption">
                    ราคา: <b>{form.price ? `${form.price.toLocaleString()} ฿/วัน` : '-'}</b>
                  </Typography>
                  <br />
                  <Typography variant="caption">
                    สถานะ:{' '}
                    <b style={{ color: STATUS_COLORS[form.status] || '#4B5563' }}>{form.status || '-'}</b>
                  </Typography>
                </Box>

                {submitError && (
                  <Alert severity="error" sx={{ mb: '16px' }}>
                    {submitError}
                  </Alert>
                )}

                <Box sx={{ display: 'flex', gap: '12px' }}>
                  <Button
                    type="button"
                    onClick={() => navigate('/CarList')}
                    disabled={submitting}
                    variant="outlined"
                    fullWidth
                    startIcon={<CloseIcon />}
                    sx={{ color: '#CD0D13', borderColor: '#CD0D13', fontWeight: 'bold' }}
                  >
                    ยกเลิก
                  </Button>

                  <Button
                    type="button"
                    onClick={() => onSubmit(form)}
                    disabled={submitting || isDuplicatePlate}
                    variant="contained"
                    fullWidth
                    startIcon={<SaveIcon />}
                    sx={{ bgcolor: '#CD0D13', fontWeight: 'bold', '&:hover': { bgcolor: '#A30A0F' } }}
                  >
                    {submitting ? 'กำลังบันทึก...' : 'บันทึก'}
                  </Button>
                </Box>
              </Paper>
            </Box>
          </Grid>
        </Grid>
      </Box>
    </Box>
  );
}