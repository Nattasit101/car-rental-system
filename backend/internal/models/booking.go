// backend/internal/models/booking.go
package models

import (
	"time"

	"gorm.io/gorm"
)

type Booking struct {
	gorm.Model
	BookingID     string    `gorm:"size:50;not null;uniqueIndex" json:"booking_id"`
	BookingDate   time.Time `gorm:"not null" json:"booking_date"`
	StartDateTime time.Time `gorm:"not null" json:"start_date_time"`
	EndDateTime   time.Time `gorm:"not null" json:"end_date_time"`
	TotalAmount   float64   `gorm:"not null;default:0.0" json:"total_amount"`
	
	// Pricing Snapshot Fields
	RentalRate           float64 `gorm:"default:0.0" json:"rental_rate"`
	RentalDays           int     `gorm:"default:0" json:"rental_days"`
	BaseRentalAmount     float64 `gorm:"default:0.0" json:"base_rental_amount"`
	RentalDiscountRate   float64 `gorm:"default:0.0" json:"rental_discount_rate"`
	RentalDiscountAmount float64 `gorm:"default:0.0" json:"rental_discount_amount"`
	FinalRentalAmount    float64 `gorm:"default:0.0" json:"final_rental_amount"`

	DepositRate           float64 `gorm:"default:0.0" json:"deposit_rate"`
	BaseDepositAmount     float64 `gorm:"default:0.0" json:"base_deposit_amount"`
	DepositDiscountRate   float64 `gorm:"default:0.0" json:"deposit_discount_rate"`
	DepositDiscountAmount float64 `gorm:"default:0.0" json:"deposit_discount_amount"`
	FinalDepositAmount    float64 `gorm:"default:0.0" json:"final_deposit_amount"`
	
	BookingStatus string    `gorm:"size:30;not null;default:'Pending'" json:"booking_status"`

	// Foreign Keys & Relationships
	CustomerID string    `gorm:"size:50;not null" json:"customer_id"`
	Customer   *Customer `gorm:"foreignKey:CustomerID;references:CustomerID" json:"customer,omitempty"`

	CarID string `gorm:"size:50" json:"car_id"`
	Car   *Car   `gorm:"foreignKey:CarID;references:CarID" json:"car,omitempty"`

	CarModelID string    `gorm:"size:50;not null" json:"car_model_id"`
	CarModel   *CarModel `gorm:"foreignKey:CarModelID;references:CarModelID" json:"car_model,omitempty"`

	PromotionID *string    `gorm:"size:50" json:"promotion_id,omitempty"`
	Promotion   *Promotion `gorm:"foreignKey:PromotionID;references:PromotionID" json:"promotion,omitempty"`

	// Foreign Keys สำหรับ Location
	PickupLocationID uint      `gorm:"not null;default:1" json:"pickup_location_id"`
	PickupLocation   *Location `gorm:"foreignKey:PickupLocationID;references:ID" json:"pickup_location,omitempty"`

	ReturnLocationID uint      `gorm:"not null;default:1" json:"return_location_id"`
	ReturnLocation   *Location `gorm:"foreignKey:ReturnLocationID;references:ID" json:"return_location,omitempty"`

	RentalContract *RentalContract `gorm:"foreignKey:BookingID;references:BookingID" json:"rental_contract,omitempty"`

	// 📌 ความสัมพันธ์กับตาราง Payment
	Payment *Payment `gorm:"foreignKey:BookingID;references:BookingID" json:"payment,omitempty"`
}