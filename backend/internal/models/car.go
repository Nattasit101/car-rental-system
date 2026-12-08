package models

import "gorm.io/gorm"

type Car struct {
	gorm.Model
	CarID            string   `gorm:"size:50;not null;uniqueIndex" json:"car_id"`
	LicensePlate     string   `gorm:"size:20;not null;uniqueIndex" json:"license_plate"`
	ChassisNumber    string   `gorm:"size:50;not null;uniqueIndex" json:"chassis_number"`
	Color            string   `gorm:"size:30;not null" json:"color"`
	Year             int      `gorm:"not null" json:"year"`
	RentalRatePerDay float64  `gorm:"not null" json:"rental_rate_per_day"`
	EffectiveRentalRate float64 `gorm:"-" json:"effective_rental_rate,omitempty"` // คำนวณจาก PricingPolicy
	Status           string   `gorm:"size:30;not null;default:'Available'" json:"status"`
	FuelType         string   `gorm:"size:30;not null" json:"fuel_type"`
	Transmission     string   `gorm:"size:20;not null" json:"transmission"`
	CarImage         string   `gorm:"type:text" json:"car_image"` // 📌 เพิ่มฟิลด์นี้ (ใช้ type:text รองรับ URL หรือ Base64 ขนาดยาว)

	// Foreign Key
	CarModelID       string   `gorm:"size:50;not null" json:"car_model_id"`
	CarModel         CarModel `gorm:"foreignKey:CarModelID;references:CarModelID" json:"car_model,omitempty"`
}