package models

import "gorm.io/gorm"

type CreditCardPayment struct {
	gorm.Model
	PaymentID        string `gorm:"size:50;not null" json:"payment_id"`
	CardMaskedNumber string `gorm:"size:20;not null" json:"card_masked_number"`
	EdcApprovalCode  string `gorm:"size:50;not null" json:"edc_approval_code"`
	CardType         string `gorm:"size:20;not null" json:"card_type"` // Visa, Mastercard, JCB

	// Relationships
	Payment *Payment `gorm:"foreignKey:PaymentID;references:PaymentID" json:"payment,omitempty"`
}