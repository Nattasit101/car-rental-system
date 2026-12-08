import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box,
  CircularProgress,
  Alert,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  TextField,
  Typography,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import Tooltip from '@mui/material/Tooltip';
import CarFormPage, { type CarFormData } from './Carformpage';
import {
  fetchCarById,
  updateCar,
  updateCarModel,
  uploadCarImage,
  deleteCar,
  fetchInsurancePolicyByCarId,
  createInsurancePolicy,
  updateInsurancePolicy,
  type Car,
  type InsurancePolicy,
} from '../services/https/Car';

// backend ส่ง start_date/end_date มาเป็น ISO datetime (เช่น "2026-01-01T00:00:00Z")
// แปลงเป็น "YYYY-MM-DD" ให้ตรงกับ <input type="date">
function toDateInputValue(value?: string | null): string {
  if (!value) return '';
  return value.slice(0, 10);
}

// จำนวนขั้นตอนที่ต้องกดยืนยันก่อนลบจริง (ขั้นที่ 3 ต้องพิมพ์ทะเบียนรถให้ตรงด้วย)
const DELETE_CONFIRM_STEPS = 3;

export default function EditCarPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const [car, setCar] = useState<Car | null>(null);
  const [insurancePolicy, setInsurancePolicy] = useState<InsurancePolicy | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // ----- Delete confirmation flow -----
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteStep, setDeleteStep] = useState(1); // 1 = ยืนยันครั้งที่ 1, 2 = ครั้งที่ 2, 3 = พิมพ์ยืนยัน
  const [confirmPlateInput, setConfirmPlateInput] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    async function loadCar() {
      setLoading(true);
      setLoadError(null);
      try {
        const data = await fetchCarById(id!);
        if (!cancelled) setCar(data);

        // ดึงข้อมูลกรมธรรม์ประกันภัยที่ผูกกับรถคันนี้ (ผ่าน car_id) — ถ้าไม่มี ให้ปล่อยว่างไว้
        try {
          const policy = await fetchInsurancePolicyByCarId(data.car_id);
          if (!cancelled) setInsurancePolicy(policy);
        } catch (policyErr) {
          console.warn('No insurance policy found for this car:', policyErr);
        }
      } catch (err) {
        if (!cancelled) setLoadError('โหลดข้อมูลรถยนต์ไม่สำเร็จ');
        console.error('Failed to fetch car', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadCar();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleSave = async (data: CarFormData) => {
    if (!id) return;
    setSaving(true);
    setSaveError(null);
    try {
      // Update the linked CarModel's brand/model/category/seats, if we know
      // which model this car is linked to.
      if (data.carModelId) {
        await updateCarModel(data.carModelId, {
          brand: data.brand,
          model_name: data.model,
          category: data.category,
          capacity: data.seats,
        });
      }

      // Only re-upload if the user actually picked a new file — otherwise
      // leave car_image out of the payload entirely so the existing image
      // on the row is untouched.
      let carImageUrl: string | undefined;
      if (data.image) {
        carImageUrl = await uploadCarImage(data.image);
      }

      // Update the Car row itself (car_model_id stays the same — we're
      // editing the existing linked model above, not switching to a new one).
      await updateCar(id, {
        car_id: data.carId,
        license_plate: data.plateNumber,
        chassis_number: data.vin,
        color: data.color,
        year: data.year,
        rental_rate_per_day: data.price,
        status: data.status,
        fuel_type: data.fuelType,
        transmission: data.transmission,
        ...(carImageUrl ? { car_image: carImageUrl } : {}),
      });

      // อัปเดตหรือสร้างข้อมูลประกันภัยที่ผูกกับรถคันนี้ (car_id)
      // ทำแบบ non-blocking เหมือนหน้า Add — ถ้าล้มเหลว ไม่ควรทำให้การบันทึกข้อมูลรถยนต์ทั้งหมดดูเหมือนล้มเหลวไปด้วย
      if (data.insurancePolicyNo.trim() && data.insuranceCompany.trim()) {
        const insurancePayload = {
          car_id: data.carId,
          policy_no: data.insurancePolicyNo.trim(),
          insurance_company: data.insuranceCompany.trim(),
          start_date: data.insuranceStartDate,
          end_date: data.insuranceEndDate,
          coverage_type: data.insuranceCoverageType,
        };
        const insuranceSave = insurancePolicy
          ? updateInsurancePolicy(insurancePolicy.ID, insurancePayload)
          : createInsurancePolicy(insurancePayload);
        await insuranceSave.catch((iErr) =>
          console.warn('Insurance policy save warning:', iErr)
        );
      }

      navigate('/CarList');
    } catch (err) {
      console.error('Failed to update car', err);
      setSaveError('บันทึกข้อมูลรถยนต์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSaving(false);
    }
  };

  // รถที่สถานะ Rented ห้ามลบจนกว่าจะคืนรถก่อน
  const isCarRented = car?.status === 'Rented';

  // ----- Delete confirmation handlers -----
  const openDeleteDialog = () => {
    if (isCarRented) return; // กันเผื่อกรณีปุ่มถูกกดผ่าน (เช่น จาก devtools)
    setDeleteStep(1);
    setConfirmPlateInput('');
    setDeleteError(null);
    setDeleteDialogOpen(true);
  };

  const closeDeleteDialog = () => {
    if (deleting) return; // ห้ามปิดระหว่างกำลังลบ
    setDeleteDialogOpen(false);
    setDeleteStep(1);
    setConfirmPlateInput('');
    setDeleteError(null);
  };

  const handleDeleteNextStep = async () => {
    if (deleteStep < DELETE_CONFIRM_STEPS) {
      setDeleteStep((s) => s + 1);
      return;
    }

    // ขั้นตอนสุดท้าย — ลบจริง
    if (!id || !car) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteCar(id);
      navigate('/CarList');
    } catch (err) {
      console.error('Failed to delete car', err);
      setDeleteError('ลบข้อมูลรถยนต์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
      setDeleting(false);
    }
  };

  const plateMatches =
    car != null && confirmPlateInput.trim() === car.license_plate.trim();

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
        <CircularProgress sx={{ color: '#CD0D13' }} />
      </Box>
    );
  }

  if (loadError || !car) {
    return (
      <Box sx={{ p: 4 }}>
        <Alert severity="error">{loadError ?? 'ไม่พบข้อมูลรถยนต์'}</Alert>
      </Box>
    );
  }

  const initialValues: Partial<CarFormData> = {
    carId: car.car_id,
    plateNumber: car.license_plate,
    vin: car.chassis_number,
    color: car.color,
    year: car.year,
    transmission: car.transmission,
    fuelType: car.fuel_type,
    price: car.rental_rate_per_day,
    status: car.status,
    imageUrl: car.car_image,
    // Populated from the preloaded car_model (requires GET /cars/:id to
    // Preload("CarModel") on the backend, which it does).
    brand: car.car_model?.brand ?? '',
    model: car.car_model?.model_name ?? '',
    category: car.car_model?.category ?? '',
    seats: car.car_model?.capacity ?? 4,
    carModelId: car.car_model_id,
    insurancePolicyNo: insurancePolicy?.policy_no ?? '',
    insuranceCompany: insurancePolicy?.insurance_company ?? '',
    insuranceStartDate: toDateInputValue(insurancePolicy?.start_date),
    insuranceEndDate: toDateInputValue(insurancePolicy?.end_date),
    insuranceCoverageType: insurancePolicy?.coverage_type ?? 'ชั้น 1',
  };

  return (
    <>
      <CarFormPage
        title="แก้ไข"
        initialValues={initialValues}
        onSubmit={handleSave}
        submitting={saving}
        submitError={saveError}
      />

      {/* ปุ่มลบข้อมูลรถยนต์ — วางแยกจากฟอร์ม เพื่อไม่ให้ปนกับการบันทึกแก้ไข */}
      <Box sx={{ maxWidth: 720, mx: 'auto', mt: 3, mb: 6, px: { xs: 2, md: 0 } }}>
        <Tooltip
          title={isCarRented ? 'รถคันนี้อยู่ในสถานะ Rented ไม่สามารถลบได้จนกว่าจะคืนรถ' : ''}
          disableHoverListener={!isCarRented}
        >
          {/* span ครอบไว้เพราะปุ่มที่ disabled จะไม่รับ mouse event ทำให้ Tooltip ไม่แสดงถ้าไม่มี wrapper */}
          <span style={{ display: 'block' }}>
            <Button
              fullWidth
              variant="outlined"
              color="error"
              startIcon={<DeleteIcon />}
              onClick={openDeleteDialog}
              disabled={isCarRented}
              sx={{
                borderRadius: '12px',
                fontWeight: 700,
                textTransform: 'none',
                py: 1.2,
              }}
            >
              ลบข้อมูลรถยนต์คันนี้
            </Button>
          </span>
        </Tooltip>

        {isCarRented && (
          <Alert severity="warning" sx={{ mt: 1.5, borderRadius: '10px' }}>
            รถคันนี้อยู่ในสถานะ Rented ไม่สามารถลบข้อมูลได้จนกว่าจะคืนรถและเปลี่ยนสถานะก่อน
          </Alert>
        )}
      </Box>

      {/* Dialog ยืนยันการลบ — ต้องกดยืนยัน 3 ขั้นตอน ขั้นสุดท้ายต้องพิมพ์เลขทะเบียนให้ตรง */}
      <Dialog
        open={deleteDialogOpen}
        onClose={closeDeleteDialog}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700 }}>
          <WarningAmberIcon color="error" />
          {deleteStep === 1 && 'ยืนยันการลบรถยนต์'}
          {deleteStep === 2 && 'โปรดยืนยันอีกครั้ง'}
          {deleteStep === 3 && 'ยืนยันครั้งสุดท้าย'}
        </DialogTitle>

        <DialogContent>
          {deleteStep === 1 && (
            <DialogContentText>
              คุณต้องการลบรถยนต์ทะเบียน{' '}
              <strong>{car.license_plate}</strong> ({car.car_model?.brand}{' '}
              {car.car_model?.model_name}) ใช่หรือไม่?
            </DialogContentText>
          )}

          {deleteStep === 2 && (
            <DialogContentText>
              การลบข้อมูลรถยนต์คันนี้{' '}
              <strong>ไม่สามารถกู้คืนได้</strong> ข้อมูลการเช่า ประวัติการซ่อมบำรุง
              และประกันภัยที่ผูกกับรถคันนี้อาจได้รับผลกระทบ ยืนยันว่าต้องการลบจริงหรือไม่?
            </DialogContentText>
          )}

          {deleteStep === 3 && (
            <>
              <DialogContentText sx={{ mb: 1.5 }}>
                เพื่อความปลอดภัย กรุณาพิมพ์เลขทะเบียนรถ{' '}
                <strong>{car.license_plate}</strong> ให้ตรงกันเพื่อยืนยันการลบ
              </DialogContentText>
              <TextField
                fullWidth
                autoFocus
                size="small"
                placeholder={car.license_plate}
                value={confirmPlateInput}
                onChange={(e) => setConfirmPlateInput(e.target.value)}
                error={confirmPlateInput.length > 0 && !plateMatches}
                helperText={
                  confirmPlateInput.length > 0 && !plateMatches
                    ? 'เลขทะเบียนไม่ตรงกัน'
                    : ' '
                }
              />
            </>
          )}

          {deleteError && (
            <Alert severity="error" sx={{ mt: 1 }}>
              {deleteError}
            </Alert>
          )}

          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
            ขั้นตอนที่ {deleteStep} จาก {DELETE_CONFIRM_STEPS}
          </Typography>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeDeleteDialog} disabled={deleting} sx={{ textTransform: 'none' }}>
            ยกเลิก
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleDeleteNextStep}
            disabled={deleting || (deleteStep === 3 && !plateMatches)}
            sx={{ textTransform: 'none', fontWeight: 700 }}
          >
            {deleting
              ? 'กำลังลบ...'
              : deleteStep < DELETE_CONFIRM_STEPS
              ? 'ยืนยัน ดำเนินการต่อ'
              : 'ลบข้อมูลรถยนต์ถาวร'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}