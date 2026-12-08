package database

import (
	"gorm.io/gorm"

	"github.com/SA-1-69/T05/backend/internal/models"
)

func SeedCars(db *gorm.DB) {
	cars := []models.Car{
		{
			CarID:            "CAR-001",
			LicensePlate:     "1กข-9999",
			ChassisNumber:    "CHAS-123456",
			Color:            "White",
			Year:             2024,
			RentalRatePerDay: 1500.0,
			Status:           "Available",
			FuelType:         "Gasoline",
			Transmission:     "Auto",
			CarModelID:       "MOD-001",
			CarImage:         "https://spsyinwzngjybfyfdnck.supabase.co/storage/v1/object/public/car-rental/CivicWhite.jpg",
		},
		{
			CarID:            "CAR-002",
			LicensePlate:     "2ขค-5555",
			ChassisNumber:    "CHAS-789012",
			Color:            "Black",
			Year:             2024,
			RentalRatePerDay: 2500.0,
			Status:           "Available",
			FuelType:         "Hybrid",
			Transmission:     "Auto",
			CarModelID:       "MOD-002",
			CarImage:         "https://spsyinwzngjybfyfdnck.supabase.co/storage/v1/object/public/car-rental/Camryblack.jpg",
		},
		{
			CarID:            "CAR-003",
			LicensePlate:     "3ขก-1122",
			ChassisNumber:    "CHAS-345678",
			Color:            "Grey",
			Year:             2024,
			RentalRatePerDay: 1800.0,
			Status:           "Available",
			FuelType:         "Gasoline",
			Transmission:     "Auto",
			CarModelID:       "MOD-001",
			CarImage:         "https://spsyinwzngjybfyfdnck.supabase.co/storage/v1/object/public/car-rental/CivicWhite.jpg",
		},
		{
			CarID:            "CAR-004",
			LicensePlate:     "4ฆง-3344",
			ChassisNumber:    "CHAS-901234",
			Color:            "White",
			Year:             2024,
			RentalRatePerDay: 2500.0,
			Status:           "Available",
			FuelType:         "Hybrid",
			Transmission:     "Auto",
			CarModelID:       "MOD-002",
			CarImage:         "https://spsyinwzngjybfyfdnck.supabase.co/storage/v1/object/public/car-rental/Camryblack.jpg",
		},
		// 📌 คันที่ 5: Subaru BRZ (สีขาวตามภาพ)
		{
			CarID:            "CAR-005",
			LicensePlate:     "5ศศ-1111",
			ChassisNumber:    "CHAS-BRZ001",
			Color:            "White",
			Year:             2025,
			RentalRatePerDay: 4500.0,
			Status:           "Available",
			FuelType:         "Gasoline",
			Transmission:     "Auto",
			CarModelID:       "MOD-003",
			CarImage:         "https://spsyinwzngjybfyfdnck.supabase.co/storage/v1/object/public/car-rental/SUBARUBRZ.jpg", // สามารถปรับเปลี่ยนลิงก์รูปภาพใน Supabase ได้ตามต้องการ
		},
		// 📌 คันที่ 6: BMW Z4 (สีแดงตามภาพ)
		{
			CarID:            "CAR-006",
			LicensePlate:     "6รร-9999",
			ChassisNumber:    "CHAS-Z40002",
			Color:            "Red",
			Year:             2025,
			RentalRatePerDay: 6500.0,
			Status:           "Available",
			FuelType:         "Gasoline",
			Transmission:     "Auto",
			CarModelID:       "MOD-004",
			CarImage:         "https://spsyinwzngjybfyfdnck.supabase.co/storage/v1/object/public/car-rental/BMWZ4.jpg", // สามารถปรับเปลี่ยนลิงก์รูปภาพใน Supabase ได้ตามต้องการ
		},
	}

	for _, car := range cars {
		db.Where(models.Car{CarID: car.CarID}).Assign(car).FirstOrCreate(&car)
	}
}