package models

import "gorm.io/gorm"

type BankTransferPayment struct {
	gorm.Model
	PaymentID        string `gorm:"size:50;not null" json:"payment_id"`
	TransactionRefNo string `gorm:"size:100;not null;uniqueIndex" json:"transaction_ref_no"`

	AccountName      string `gorm:"size:150" json:"account_name"`
	AccountNumber    string `gorm:"size:30" json:"account_number"`
	
	BankName         string `gorm:"size:100" json:"bank_name"`
	SlipImagePath    string `gorm:"size:255;not null" json:"slip_image_path"`
	IsSlipVerified   bool   `gorm:"default:false" json:"is_slip_verified"`

	// Relationships
	Payment *Payment `gorm:"foreignKey:PaymentID;references:PaymentID" json:"payment,omitempty"`
}
