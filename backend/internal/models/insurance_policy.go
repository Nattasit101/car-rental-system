package models

import (
	"gorm.io/gorm"
	"time"
)

type InsurancePolicy struct {
	gorm.Model
	PolicyNo         string    `gorm:"size:100;not null;uniqueIndex" json:"policy_no"`
	CarID            string    `gorm:"size:50;not null;index" json:"car_id"`
	InsuranceCompany string    `gorm:"size:100;not null" json:"insurance_company"`
	StartDate        time.Time `gorm:"not null" json:"start_date"`
	EndDate          time.Time `gorm:"not null" json:"end_date"`
	CoverageType     string    `gorm:"size:50;not null" json:"coverage_type"`

	// Relationships
	Car *Car `gorm:"foreignKey:CarID;references:CarID" json:"car,omitempty"`
}
