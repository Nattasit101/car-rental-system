package models

import (
	"time"
	"gorm.io/gorm"
)

type Promotion struct {
	gorm.Model
	PromotionID      string    `gorm:"size:50;not null;uniqueIndex" json:"promotion_id"`
	PromotionCode string `gorm:"size:50;not null;uniqueIndex" json:"promotion_code"`
	PromotionName    string    `gorm:"size:100;not null" json:"promotion_name"`
	
	EligibilityType string `gorm:"size:30;not null;default:'ALL'" json:"eligibility_type"`

	RentalDiscountRate  float64 `gorm:"not null;default:0.0" json:"rental_discount_rate"`
	DepositDiscountRate float64 `gorm:"not null;default:0.0" json:"deposit_discount_rate"`
	PenaltyDiscountRate float64 `gorm:"not null;default:0.0" json:"penalty_discount_rate"`
	
	StartDate        time.Time `gorm:"not null" json:"start_date"`
	EndDate          time.Time `gorm:"not null" json:"end_date"`
	
	ApplyToAllCarModels bool `gorm:"not null;default:false" json:"apply_to_all_car_models"`
	// Relationships
	CarModels []CarModel `gorm:"many2many:promotion_car_models;" json:"car_models,omitempty"`
	Bookings  []Booking  `gorm:"foreignKey:PromotionID;references:PromotionID" json:"bookings,omitempty"`
}