package models

import (
	"time"
	"gorm.io/gorm"
)

type Payment struct {
	gorm.Model
	PaymentID        string    `gorm:"size:50;not null;uniqueIndex" json:"payment_id"`
	RentalContractID *string   `gorm:"size:50" json:"rental_contract_id,omitempty"`
	BookingID        *string   `gorm:"size:50" json:"booking_id,omitempty"`
	TotalAmount      float64   `gorm:"not null;default:0.0" json:"total_amount"`
	DiscountAmount   float64   `gorm:"not null;default:0.0" json:"discount_amount"`
	PromotionCode    string    `gorm:"size:50" json:"promotion_code,omitempty"`
	PaymentType      string    `gorm:"size:50;not null" json:"payment_type"`
	PaymentMethod    string    `gorm:"size:50;not null" json:"payment_method"`
	PaymentStatus    string    `gorm:"size:30;not null;default:'Pending'" json:"payment_status"`
	PaymentDateTime  time.Time `gorm:"not null" json:"payment_date_time"`

	// 📌 เพิ่มฟิลด์สำหรับเก็บบันทึกยอดเงินเครดิตคงค้าง / ยอดที่ต้องหักกลบหรือคืน
	CreditBalance    float64   `gorm:"not null;default:0.0" json:"credit_balance"`
	CreditStatus     string    `gorm:"size:30;default:'None'" json:"credit_status"` // เช่น 'Unused', 'AppliedToRental', 'RefundAtReturn'

	// Relationships
	RentalContract      *RentalContract      `gorm:"foreignKey:RentalContractID;references:RentalContractID" json:"rental_contract,omitempty"`
	Booking             *Booking             `gorm:"foreignKey:BookingID;references:BookingID" json:"booking,omitempty"`
	CashPayment         *CashPayment         `gorm:"foreignKey:PaymentID;references:PaymentID" json:"cash_payment,omitempty"`
	CreditCardPayment   *CreditCardPayment   `gorm:"foreignKey:PaymentID;references:PaymentID" json:"credit_card_payment,omitempty"`
	BankTransferPayment *BankTransferPayment `gorm:"foreignKey:PaymentID;references:PaymentID" json:"bank_transfer_payment,omitempty"`
	ReceiptTaxInvoice   *ReceiptTaxInvoice   `gorm:"foreignKey:PaymentID;references:PaymentID" json:"receipt_tax_invoice,omitempty"`
}