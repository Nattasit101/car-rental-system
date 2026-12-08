package models

import "gorm.io/gorm"

type AdditionalFeeCalculation struct {
	gorm.Model
	CalculationID      string  `gorm:"size:50;not null;uniqueIndex" json:"calculation_id"`
	ReturnID           string  `gorm:"size:50;not null" json:"return_id"`
	LateFee            float64 `gorm:"default:0.0" json:"late_fee"`
	FuelFee            float64 `gorm:"default:0.0" json:"fuel_fee"`
	DamageFee          float64 `gorm:"default:0.0" json:"damage_fee"`
	TotalAdditionalFee float64 `gorm:"default:0.0" json:"total_additional_fee"`

	// Relationships
	CarReturn *CarReturn `gorm:"foreignKey:ReturnID;references:ReturnID" json:"car_return,omitempty"`
}