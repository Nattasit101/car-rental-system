// frontend/src/pages/Addcarpage.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Snackbar, Alert } from '@mui/material';
import CarFormPage, { type CarFormData } from './Carformpage';
import {
  createCar,
  createCarModel,
  createMaintenanceRecord,
  uploadCarImage,
} from '../services/https/Car';

export default function AddCarPage() {
  const navigate = useNavigate();
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSave = async (data: CarFormData) => {
    // --- Frontend Validation ก่อนส่ง ---
    if (!data.plateNumber.trim()) {
      setErrorMessage('กรุณากรอกเลขทะเบียนรถ');
      return;
    }
    if (!data.vin.trim()) {
      setErrorMessage('กรุณากรอกเลขตัวถัง');
      return;
    }
    if (!data.insurancePolicyNo.trim()) {
      setErrorMessage('กรุณากรอกเลขที่กรมธรรม์');
      return;
    }
    if (!data.insuranceCompany.trim()) {
      setErrorMessage('กรุณากรอกบริษัทประกันภัย');
      return;
    }
    if (!data.insuranceCoverageType.trim()) {
      setErrorMessage('กรุณาเลือกประเภทความคุ้มครอง');
      return;
    }
    if (!data.insuranceStartDate) {
      setErrorMessage('กรุณากรอกวันที่เริ่มคุ้มครอง');
      return;
    }
    if (!data.insuranceEndDate) {
      setErrorMessage('กรุณากรอกวันที่สิ้นสุดความคุ้มครอง');
      return;
    }
    if (data.insuranceEndDate <= data.insuranceStartDate) {
      setErrorMessage('วันที่สิ้นสุดความคุ้มครองต้องมากกว่าวันที่เริ่มคุ้มครอง');
      return;
    }

    setSaving(true);
    setErrorMessage(null);

    try {
      console.log('1. Starting save process with form data:', data);

      let targetCarModelId = data.carModelId;

      // 1. กรณีเป็นรุ่นรถใหม่ (NEW): สร้าง CarModel ลง Database ก่อน
      if (!targetCarModelId || targetCarModelId === 'NEW') {
        console.log('2. Creating new car model...');
        const newModelRes: any = await createCarModel({
          brand: data.brand.trim(),
          model_name: data.model.trim(),
          category: data.category || 'SUV',
          capacity: Number(data.seats) || 5,
        });

        console.log('CarModel response:', newModelRes);
        targetCarModelId =
          newModelRes?.car_model_id ||
          newModelRes?.data?.car_model_id ||
          newModelRes?.ID;
      }

      if (!targetCarModelId) {
        throw new Error('ไม่สามารถสร้างหรือระบุรหัสรุ่นรถยนต์ (Car Model ID) ได้');
      }

      // 2. อัปโหลดรูปภาพรถยนต์ขึ้น Supabase Storage (ถ้ามี)
      let carImageUrl: string | undefined;
      if (data.image) {
        console.log('3. Uploading car image to Supabase...');
        carImageUrl = await uploadCarImage(data.image);
        console.log('Image uploaded successfully, URL:', carImageUrl);
      }

      // 3. กำหนดรหัสรถ (Car ID)
      let finalCarId = data.carId;
      if (
        !finalCarId ||
        finalCarId.trim() === '' ||
        finalCarId.includes('AUTO') ||
        finalCarId.includes('สร้างอัตโนมัติ')
      ) {
        const randomNum = Math.floor(100 + Math.random() * 900);
        finalCarId = `CAR-${randomNum}`;
      }

      // 4. ส่ง payload รวม (car + insurance) ใน request เดียว
      //    Backend จะสร้างทั้งคู่ใน transaction เดียว ถ้า insurance fail รถจะถูก rollback
      console.log('4. Creating car + insurance in one atomic request...');
      const combinedPayload = {
        // ข้อมูลรถ
        car_id: finalCarId.trim(),
        license_plate: data.plateNumber.trim(),
        chassis_number: data.vin.trim(),
        color: data.color.trim(),
        year: Number(data.year) || 2026,
        rental_rate_per_day: Number(data.price) || 0,
        status: data.status || 'Available',
        fuel_type: data.fuelType || 'Hybrid',
        transmission: data.transmission || 'Auto',
        car_model_id: String(targetCarModelId),
        ...(carImageUrl ? { car_image: carImageUrl } : {}),
        // ข้อมูลประกันภัย
        policy_no: data.insurancePolicyNo.trim(),
        insurance_company: data.insuranceCompany.trim(),
        coverage_type: data.insuranceCoverageType,
        insurance_start_date: data.insuranceStartDate,
        insurance_end_date: data.insuranceEndDate,
      };

      await createCar(combinedPayload as any);
      console.log('Car + insurance created successfully!');

      // 5. บันทึกประวัติการตรวจสภาพเบื้องต้น
      await createMaintenanceRecord({
        car_id: finalCarId.trim(),
        engine_oil_status: 'Pass',
        engine_oil_reason: 'ปกติ',
        brake_pads_status: 'Pass',
        brake_pads_reason: 'ปกติ',
        electrical_system_status: 'Pass',
        electrical_system_reason: 'ใช้งานได้ปกติ',
        tire_pressure_status: 'Pass',
        tire_pressure_reason: 'ปกติ',
        final_status: 'Available',
      }).catch((mErr) => console.warn('Baseline maintenance warning:', mErr));

      // 6. แสดงแจ้งเตือนสำเร็จ แล้วค่อยเปลี่ยนหน้า
      setSuccessMessage('บันทึกข้อมูลรถยนต์เรียบร้อยแล้ว!');
      setTimeout(() => {
        navigate('/CarList');
      }, 1200);
    } catch (err: any) {
      console.error('Save failed with error:', err);
      setErrorMessage(
        err?.response?.data?.error?.message ||
          err?.message ||
          'บันทึกข้อมูลรถยนต์ไม่สำเร็จ กรุณาตรวจสอบข้อมูลที่กรอก'
      );
    } finally {
      setSaving(false);
    }
  };


  const initialValues: Partial<CarFormData> = {
    carId: `CAR-${Math.floor(100 + Math.random() * 900)}`,
    status: 'Available',
    year: 2026,
    seats: 4,
    category: '',
    fuelType: '',
    transmission: 'Auto',
    price: 0,
    insurancePolicyNo: '',
    insuranceCompany: '',
    insuranceStartDate: '',
    insuranceEndDate: '',
    insuranceCoverageType: 'ชั้น 1',
  };

  return (
    <>
      <CarFormPage
        title="เพิ่มรถยนต์ใหม่"
        initialValues={initialValues}
        onSubmit={handleSave}
        submitting={saving}
        submitError={errorMessage}
      />

      {/* Snackbar แจ้งเตือนเมื่อสำเร็จ */}
      <Snackbar
        open={Boolean(successMessage)}
        autoHideDuration={2000}
        onClose={() => setSuccessMessage(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert severity="success" sx={{ width: '100%', fontWeight: 'bold', borderRadius: '10px' }}>
          {successMessage}
        </Alert>
      </Snackbar>

      {/* Snackbar แจ้งเตือนเมื่อเกิด Error */}
      <Snackbar
        open={Boolean(errorMessage)}
        autoHideDuration={6000}
        onClose={() => setErrorMessage(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert severity="error" sx={{ width: '100%', fontWeight: 'bold', borderRadius: '10px' }}>
          {errorMessage}
        </Alert>
      </Snackbar>
    </>
  );
}