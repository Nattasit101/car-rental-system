package models

import "gorm.io/gorm"

type Schedule struct {
	gorm.Model
	ScheduleID string `gorm:"size:50;not null;uniqueIndex" json:"schedule_id"`
	DateRange  string `gorm:"size:100;not null" json:"date_range"`
	ViewMode   string `gorm:"size:30;not null" json:"view_mode"` // Day, Week, Month
	BookingID  string `gorm:"size:50;not null" json:"booking_id"`
	CarID      string `gorm:"size:50;not null" json:"car_id"`

	// Relationships
	Booking *Booking `gorm:"foreignKey:BookingID;references:BookingID" json:"booking,omitempty"`
	Car     *Car     `gorm:"foreignKey:CarID;references:CarID" json:"car,omitempty"`
}