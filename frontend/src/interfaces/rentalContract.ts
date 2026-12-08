export interface User {
  user_id: string;
  first_name: string;
  last_name: string;
  gender: string;
  phone_number: string;
  email: string;
  user_type: string;
  role: string;
}

export interface DrivingLicense {
  customer_id: string;
  license_number: string;
  license_type: string;
  full_name_on_license: string;
  issue_date: string;
  expiry_date: string;
  document_file_path: string;
}

export interface Customer {
  customer_id: string;
  user_id: string;
  user?: User;
  national_id?: string;
  driver_license_no?: string;
  driver_license_exp?: string;
  driving_license?: DrivingLicense;
}

export interface CarModel {
  car_model_id: string;
  model_name: string;
  brand: string;
  capacity: number;
  category: string;
}

export interface Car {
  car_id: string;
  license_plate: string;
  chassis_number: string;
  color: string;
  year: number;
  rental_rate_per_day: number;
  status: string;
  fuel_type: string;
  transmission: string;
  car_image: string;
  car_model_id: string;
  car_model?: CarModel;
}

export interface Promotion {
  promotion_id: string;
  promotion_name: string;
  discount_rate: number;
  deposit_amount: number;
}

export interface Booking {
  booking_id: string;
  booking_date: string;
  start_date_time: string;
  end_date_time: string;
  pickup_branch: string;
  return_branch: string;
  total_amount: number;
  booking_status: string;
  customer_id: string;
  car_model_id: string;
  promotion_id?: string;
  promotion?: Promotion;
}
export interface RentalContract {
  rental_contract_id: string;
  booking_id: string;
  contract_date: string;
  contract_status: string;
  rental_start_date: string;
  rental_end_date: string;
  base_rental_fee: number;
  deposit_amount: number;
  customer?: any;
  car?: any;
  booking?: any;
  payments?: Payment[]; // 👈 รองรับ Array จาก Preload("Payments")
  payment?: Payment;
}

export interface Payment {
  payment_id: string;
  rental_contract_id?: string;
  booking_id?: string;
  total_amount: number;
  payment_type: string;   // "Deposit" | "Full" | "AdditionalFee"
  payment_method: string; // "Cash" | "CreditCard" | "BankTransfer"
  payment_status: string; // "Paid" | "Pending"
  payment_date_time: string;
}