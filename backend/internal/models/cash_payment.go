package models

import "gorm.io/gorm"

type CashPayment struct {
	gorm.Model
	PaymentID    string  `gorm:"size:50;not null" json:"payment_id"`
	CashReceived float64 `gorm:"not null;default:0.0" json:"cash_received"`
	ChangeAmount float64 `gorm:"not null;default:0.0" json:"change_amount"`

	// Relationships
	Payment *Payment `gorm:"foreignKey:PaymentID;references:PaymentID" json:"payment,omitempty"`
}