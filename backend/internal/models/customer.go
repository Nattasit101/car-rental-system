package models

import (
	"time"

	"gorm.io/gorm"
)

type Customer struct {
	gorm.Model
	CustomerID       string          `gorm:"size:50;not null;uniqueIndex" json:"customer_id"`
	UserID           string          `gorm:"size:50;not null" json:"user_id"`
	User             User            `gorm:"foreignKey:UserID;references:UserID" json:"user"`
	NationalID       *string         `gorm:"size:20;uniqueIndex" json:"national_id"` // กำหนดที่นี่จุดเดียว
	DriverLicenseNo  *string         `gorm:"size:50" json:"driver_license_no"`
	DriverLicenseExp *time.Time      `json:"driver_license_exp"`

	// Relationships
	DrivingLicense   *DrivingLicense `gorm:"foreignKey:CustomerID;references:CustomerID" json:"driving_license,omitempty"`
	Bookings         []Booking       `gorm:"foreignKey:CustomerID;references:CustomerID" json:"bookings,omitempty"`
}