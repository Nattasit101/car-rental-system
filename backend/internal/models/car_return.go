package models

import (
	"time"

	"gorm.io/gorm"
)

type CarReturn struct {
	gorm.Model
	ReturnID         string    `gorm:"size:50;not null;uniqueIndex"     json:"return_id"`
	RentalContractID string    `gorm:"size:50;not null"                 json:"rental_contract_id"`
	ReturnDateTime   time.Time `gorm:"not null"                         json:"return_date_time"`
	ActualOdometer   uint      `gorm:"not null"                         json:"actual_odometer"`
	FuelLevel        string    `gorm:"size:20;not null"                 json:"fuel_level"` // e.g. Full, 3/4, 1/2
	ReturnLocation   string    `gorm:"size:100;not null"                json:"return_location"`
	Note             string    `gorm:"size:255"                         json:"note"`

	// Relationships
	RentalContract   *RentalContract           `gorm:"foreignKey:RentalContractID;references:RentalContractID" json:"rental_contract,omitempty"`
	AdditionalFee    *AdditionalFeeCalculation `gorm:"foreignKey:ReturnID;references:ReturnID" json:"additional_fee,omitempty"`
	InspectionPhotos []CarInspectionPhoto     `gorm:"foreignKey:ReturnID;references:ReturnID" json:"inspection_photos,omitempty"`
}