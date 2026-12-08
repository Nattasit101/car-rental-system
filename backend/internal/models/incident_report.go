package models

import (
	"time"
	"gorm.io/gorm"
)

type IncidentReport struct {
	gorm.Model
	AccidentID  string    `gorm:"size:50;not null;uniqueIndex" json:"accident_id"`
	CarID       string    `gorm:"size:50;not null" json:"car_id"`
	DateTime    time.Time `gorm:"not null" json:"date_time"`
	Location    string    `gorm:"size:255;not null" json:"location"`
	Description string    `gorm:"size:500;not null" json:"description"`
	Type        string    `gorm:"size:50;not null" json:"type"`

	// Relationships
	Car    *Car    `gorm:"foreignKey:CarID;references:CarID" json:"car,omitempty"`
	Claims []Claim `gorm:"foreignKey:AccidentID;references:AccidentID" json:"claims,omitempty"`
	Images []IncidentImage `gorm:"foreignKey:IncidentReportID;references:AccidentID" json:"images,omitempty"`
}