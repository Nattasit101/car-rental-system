// frontend/src/services/https/Car.ts
import { apiFetch } from './index';
import { supabase, SUPABASE_BUCKET } from './supabase';

const CAR_BASE = '/api/v1/cars';
const CAR_MODEL_BASE = '/api/v1/car-models';
const MAINTENANCE_RECORD_BASE = '/api/v1/maintenance-records';
const INSURANCE_POLICY_BASE = '/api/v1/insurance-policies';

export interface FetchCarsParams {
  pickup_id?: string;
  return_id?: string;
  start?: string;
  end?: string;
  status?: string;
}

export interface CarModel {
  ID?: number;
  CreatedAt?: string;
  UpdatedAt?: string;
  DeletedAt?: string | null;
  car_model_id: string;
  model_name: string;
  brand: string;
  capacity: number;
  category: string;
}

export interface Car {
  ID: number;
  CreatedAt?: string;
  UpdatedAt?: string;
  DeletedAt?: string | null;
  car_id: string;
  license_plate: string;
  chassis_number: string;
  color: string;
  year: number;
  rental_rate_per_day: number;
  status: string;
  fuel_type: string;
  transmission: string;
  car_image?: string;
  car_model_id: string;
  car_model?: CarModel;
}

export type CreateCarPayload = Omit<
  Car,
  'ID' | 'CreatedAt' | 'UpdatedAt' | 'DeletedAt' | 'car_model'
>;
export type UpdateCarPayload = Partial<CreateCarPayload>;

// อัปโหลดไฟล์รูปภาพขึ้น Supabase Storage และรับ Public URL
export async function uploadCarImage(file: File): Promise<string> {
  const fileExt = file.name.split('.').pop();
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;
  const filePath = `cars/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from(SUPABASE_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || undefined,
    });

  if (uploadError) {
    throw new Error(`อัปโหลดรูปภาพไม่สำเร็จ: ${uploadError.message}`);
  }

  const { data } = supabase.storage.from(SUPABASE_BUCKET).getPublicUrl(filePath);
  return data.publicUrl;
}

export async function fetchCars(params?: FetchCarsParams): Promise<Car[]> {
  if (!params) {
    return apiFetch<Car[]>(CAR_BASE, { method: 'GET' });
  }

  const queryParams = new URLSearchParams();
  if (params.pickup_id) queryParams.append('pickup_id', params.pickup_id);
  if (params.return_id) queryParams.append('return_id', params.return_id);
  if (params.start) queryParams.append('start', params.start);
  if (params.end) queryParams.append('end', params.end);
  if (params.status) queryParams.append('status', params.status);

  const queryString = queryParams.toString();
  const url = queryString ? `${CAR_BASE}?${queryString}` : CAR_BASE;

  return apiFetch<Car[]>(url, { method: 'GET' });
}

export async function fetchCarById(id: number | string): Promise<Car> {
  return apiFetch<Car>(`${CAR_BASE}/${id}`, { method: 'GET' });
}

export async function createCar(payload: CreateCarPayload): Promise<Car> {
  return apiFetch<Car>(CAR_BASE, { method: 'POST', data: payload });
}

export async function updateCar(id: number | string, payload: UpdateCarPayload): Promise<Car> {
  return apiFetch<Car>(`${CAR_BASE}/${id}`, { method: 'PUT', data: payload });
}

export async function deleteCar(id: number | string): Promise<void> {
  await apiFetch<void>(`${CAR_BASE}/${id}`, { method: 'DELETE' });
}

export async function fetchCarModels(): Promise<CarModel[]> {
  return apiFetch<CarModel[]>(CAR_MODEL_BASE, { method: 'GET' });
}

export type CreateCarModelPayload = Partial<CarModel> &
  Pick<CarModel, 'brand' | 'model_name' | 'category' | 'capacity'>;
export type UpdateCarModelPayload = Partial<CreateCarModelPayload>;

export async function createCarModel(payload: CreateCarModelPayload): Promise<CarModel> {
  return apiFetch<CarModel>(CAR_MODEL_BASE, { method: 'POST', data: payload });
}

export async function updateCarModel(
  id: string,
  payload: UpdateCarModelPayload
): Promise<CarModel> {
  return apiFetch<CarModel>(`${CAR_MODEL_BASE}/${id}`, { method: 'PUT', data: payload });
}

export interface MaintenanceRecordPayload {
  car_id: string;
  engine_oil_status: string;
  engine_oil_reason?: string;
  brake_pads_status: string;
  brake_pads_reason?: string;
  electrical_system_status: string;
  electrical_system_reason?: string;
  tire_pressure_status: string;
  tire_pressure_reason?: string;
  final_status: string;
  // รายการตรวจเพิ่มเติม — ไม่มีผลต่อ final_status ยกเว้น readiness_status
  cleanliness_status?: string;
  fuel_level_status?: string;
  mileage_value?: number;
  readiness_status?: string;
  readiness_reason?: string;
}

export interface MaintenanceRecord extends MaintenanceRecordPayload {
  ID: number;
  CreatedAt?: string;
  UpdatedAt?: string;
  DeletedAt?: string | null;
  inspection_id: string;
  staff_id: string;
}

export async function createMaintenanceRecord(payload: MaintenanceRecordPayload): Promise<void> {
  await apiFetch<void>(MAINTENANCE_RECORD_BASE, { method: 'POST', data: payload });
}

export async function fetchMaintenanceRecords(carId: string): Promise<MaintenanceRecord[]> {
  const queryString = new URLSearchParams({ car_id: carId }).toString();
  return apiFetch<MaintenanceRecord[]>(`${MAINTENANCE_RECORD_BASE}?${queryString}`, {
    method: 'GET',
  });
}

export async function fetchLatestMaintenanceRecord(
  carId: string
): Promise<MaintenanceRecord | null> {
  const records = await fetchMaintenanceRecords(carId);
  return records[0] ?? null;
}

export interface InsurancePolicyPayload {
  car_id: string;
  policy_no: string;
  insurance_company: string;
  start_date: string; // ISO date string, e.g. 2026-01-01
  end_date: string; // ISO date string
  coverage_type: string;
}

export interface InsurancePolicy extends InsurancePolicyPayload {
  ID: number;
  CreatedAt?: string;
  UpdatedAt?: string;
  DeletedAt?: string | null;
}

// input type="date" gives "YYYY-MM-DD", but the backend's start_date/end_date
// are Go time.Time fields, which need a full RFC3339 timestamp to unmarshal.
function toRFC3339(dateOnly: string): string {
  return dateOnly ? `${dateOnly}T00:00:00Z` : dateOnly;
}

export async function createInsurancePolicy(
  payload: InsurancePolicyPayload
): Promise<InsurancePolicy> {
  return apiFetch<InsurancePolicy>(INSURANCE_POLICY_BASE, {
    method: 'POST',
    data: {
      ...payload,
      start_date: toRFC3339(payload.start_date),
      end_date: toRFC3339(payload.end_date),
    },
  });
}

export async function updateInsurancePolicy(
  id: number | string,
  payload: Partial<InsurancePolicyPayload>
): Promise<InsurancePolicy> {
  return apiFetch<InsurancePolicy>(`${INSURANCE_POLICY_BASE}/${id}`, {
    method: 'PUT',
    data: {
      ...payload,
      ...(payload.start_date ? { start_date: toRFC3339(payload.start_date) } : {}),
      ...(payload.end_date ? { end_date: toRFC3339(payload.end_date) } : {}),
    },
  });
}

// ค้นหากรมธรรม์ประกันภัยที่ผูกกับรถคันนี้ (car_id เป็น uniqueIndex ฝั่ง backend
// จึงมีได้อย่างมากคันละ 1 กรมธรรม์)
export async function fetchInsurancePolicyByCarId(
  carId: string
): Promise<InsurancePolicy | null> {
  const queryString = new URLSearchParams({ car_id: carId }).toString();
  const result = await apiFetch<InsurancePolicy[] | InsurancePolicy>(
    `${INSURANCE_POLICY_BASE}?${queryString}`,
    { method: 'GET' }
  );
  if (Array.isArray(result)) return result[0] ?? null;
  return result ?? null;
}

export function toCarCardProps(car: Car) {
  return {
    id: car.car_id,
    carId: car.car_id,
    name: car.car_model ? `${car.car_model.brand} ${car.car_model.model_name}` : car.car_id,
    colorName: car.color,
    licensePlate: car.license_plate,
    transmission: car.transmission,
    seats: car.car_model?.capacity ?? 0,
    fuelType: car.fuel_type,
    price: car.rental_rate_per_day,
    pricePerDay: car.rental_rate_per_day,
    status: car.status,
    category: car.car_model?.category,
    imageUrl: car.car_image,
    carImage: car.car_image,
  };
}

// -----------------------------------------------------------------------------
// เพิ่มฟังก์ชันสำหรับหน้า Booking Schedule (Timeline Dashboard)
// -----------------------------------------------------------------------------

export interface ScheduleBookingItem {
  id: string;
  customerName: string;
  startDate: string;
  endDate: string;
  status: 'confirmed' | 'pending' | 'cancelled' | 'picked_up' | 'maintenance' | 'available';
}

export interface ScheduleCarItem {
  id: string;
  carModel: string;
  subModel: string;
  plateNo: string;
  bookings: ScheduleBookingItem[];
}

export async function fetchBookingSchedule(
  startDate: string,
  endDate: string,
  locationId?: string
): Promise<ScheduleCarItem[]> {
  const queryParams = new URLSearchParams({
    startDate,
    endDate,
  });

  if (locationId && locationId !== 'all') {
    queryParams.append('locationId', locationId);
  }

  // ใช้ apiFetch ตามมาตรฐานโปรเจกต์ของเพื่อน (Endpoint ตาม routes.go)
  return apiFetch<ScheduleCarItem[]>(
    `/api/v1/bookings/schedule?${queryParams.toString()}`,
    { method: 'GET' }
  );
}