package models

import "gorm.io/gorm"

type ReceiptTaxInvoice struct {
	gorm.Model
	DocumentNo      string  `gorm:"size:50;not null;uniqueIndex" json:"document_no"`
	PaymentID       string  `gorm:"size:50;not null;uniqueIndex" json:"payment_id"`
	DocumentType    string  `gorm:"size:50;not null" json:"document_type"` // Receipt, TaxInvoice
	TaxID           string  `gorm:"size:20;not null" json:"tax_id"`
	CustomerAddress string  `gorm:"size:255;not null" json:"customer_address"`
	VatAmount       float64 `gorm:"not null;default:0.0" json:"vat_amount"`
	PdfFilePath     string  `gorm:"size:255;not null" json:"pdf_file_path"`

	// Relationships
	Payment *Payment `gorm:"foreignKey:PaymentID;references:PaymentID" json:"payment,omitempty"`
}