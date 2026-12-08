package models

import (
	"time"

	"gorm.io/gorm"
)

type PricingPolicy struct {
	gorm.Model
	PolicyID    string    `gorm:"size:50;not null;uniqueIndex" json:"policy_id"`
	PolicyName  string    `gorm:"size:200;not null" json:"policy_name"`
	Category 	string 	  `json:"category" gorm:"size:50;not null;index"`
	RentalRate  float64   `gorm:"not null;default:0.0" json:"rental_rate"`
	DepositRate float64   `gorm:"not null;default:0.0" json:"deposit_rate"`
	StartDate   time.Time `gorm:"not null" json:"start_date"`
	EndDate     time.Time `gorm:"not null" json:"end_date"`
	Status      string    `gorm:"size:20;not null;default:'Active'" json:"status"` // Active, Inactive
	Note        string    `gorm:"size:500" json:"note"`
	ManagerID   string    `gorm:"size:50;not null" json:"manager_id"`
	LastUpdated time.Time `gorm:"not null" json:"last_updated"`

	// Relationships
	Manager  *Manager  `gorm:"foreignKey:ManagerID;references:EmployeeID" json:"manager,omitempty"`
}
