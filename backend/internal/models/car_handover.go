package models

import (
	"time"
	"gorm.io/gorm"
)

type CarHandover struct {
	gorm.Model
	HandoverID       string    `gorm:"size:50;not null;uniqueIndex" json:"handover_id"`
	RentalContractID string    `gorm:"size:50;not null;uniqueIndex" json:"rental_contract_id"`
	HandoverDateTime time.Time `gorm:"not null" json:"handover_date_time"`
	StartOdometer    int       `gorm:"not null" json:"start_odometer"`
	StartFuelLevel   string    `gorm:"size:20;not null" json:"start_fuel_level"` // e.g. Full, 3/4
	HandoverLocation string    `gorm:"size:100;not null" json:"handover_location"`
	StaffID          string    `gorm:"size:50;not null" json:"staff_id"`
	Note             string    `gorm:"size:255" json:"note"`

	// Relationships
	RentalContract *RentalContract `gorm:"foreignKey:RentalContractID;references:RentalContractID" json:"rental_contract,omitempty"`
	Staff          *ServiceStaff   `gorm:"foreignKey:StaffID;references:EmployeeID" json:"staff,omitempty"`
}