package models

import (
	"time"
	"gorm.io/gorm"
)

type Verification struct {
	gorm.Model
	VerificationID       string    `gorm:"size:50;not null;uniqueIndex" json:"verification_id"`
	BookingID            string    `gorm:"size:50;not null" json:"booking_id"`
	StaffID              string    `gorm:"size:50;not null" json:"staff_id"`
	VerificationStatus   string    `gorm:"size:30;not null;default:'Pending'" json:"verification_status"`
	VerificationDateTime time.Time `gorm:"not null" json:"verification_date_time"`
	Note                 string    `gorm:"size:255" json:"note"`

	// Relationships
	Booking *Booking      `gorm:"foreignKey:BookingID;references:BookingID" json:"booking,omitempty"`
	Staff   *ServiceStaff `gorm:"foreignKey:StaffID;references:EmployeeID" json:"staff,omitempty"`
}