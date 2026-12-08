package models

import (
	"time"
	"gorm.io/gorm"
)

type Refund struct {
	gorm.Model
	RefundID         string    `gorm:"size:50;not null;uniqueIndex" json:"refund_id"`
	RentalContractID string    `gorm:"size:50;not null" json:"rental_contract_id"`
	RefundAmount     float64   `gorm:"not null;default:0.0" json:"refund_amount"`
	RefundMethod     string    `gorm:"size:50;not null" json:"refund_method"` // BankTransfer, Cash
	RefundStatus     string    `gorm:"size:30;not null;default:'Pending'" json:"refund_status"`
	RefundDateTime   time.Time `gorm:"not null" json:"refund_date_time"`

	// Relationships
	RentalContract *RentalContract `gorm:"foreignKey:RentalContractID;references:RentalContractID" json:"rental_contract,omitempty"`
}