import mclarenp1Img from '../../assets/p1.jpg';
import bmwm4Img from '../../assets/m4.jpg';
import lamborrevuelto from '../../assets/Lamborghini Revuelto red.jpg';

export interface Car {
  id: string;
  name: string;
  colorName: string;
  transmission: string;
  seats: number;
  fuelType: string;
  pricePerDay: number;
  status: 'Available' | 'Rented' | 'Maintenance';
  category?: string;
  carImage?: string;
}

// TODO: replace with data from your API
export const MOCK_CARS: Car[] = [
  {
    id: '1',
    name: 'Lamborghini Revuelto',
    colorName: 'Rosso Mars',
    transmission: 'Auto',
    seats: 2,
    fuelType: 'เบนซิน 95',
    pricePerDay: 340000,
    status: 'Available',
    category: 'SPORT',
    carImage: lamborrevuelto,
  },
  {
    id: '2',
    name: 'McLaren P1',
    colorName: 'Satin Black',
    transmission: 'Auto',
    seats: 2,
    fuelType: 'เบนซิน 95',
    pricePerDay: 900000,
    status: 'Available',
    category: 'SPORT',
    carImage: mclarenp1Img,
  },
  {
    id: '3',
    name: 'BMW M4 Coupe',
    colorName: 'Metallic Gray',
    transmission: 'Auto',
    seats: 4,
    fuelType: 'เบนซิน 95',
    pricePerDay: 480000,
    status: 'Available',
    category: 'SPORT',
    carImage: bmwm4Img,
  },
];