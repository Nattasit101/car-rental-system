package models

import (
	"time"
	"gorm.io/gorm"
)

type RentalContract struct {
	gorm.Model
	RentalContractID string    `gorm:"size:50;not null;uniqueIndex" json:"rental_contract_id"`
	ContractDate     time.Time `gorm:"not null" json:"contract_date"`
	RentalStartDate  time.Time `gorm:"not null" json:"rental_start_date"`
	RentalEndDate    time.Time `gorm:"not null" json:"rental_end_date"`
	BaseRentalFee    float64   `gorm:"not null;default:0.0" json:"base_rental_fee"`
	DepositAmount    float64   `gorm:"not null;default:0.0" json:"deposit_amount"`
	ContractStatus   string    `gorm:"size:30;not null;default:'Active'" json:"contract_status"`

	// Foreign Keys
	BookingID  string `gorm:"size:50;not null;uniqueIndex" json:"booking_id"`
	CustomerID string `gorm:"size:50;not null" json:"customer_id"`
	CarID      string `gorm:"size:50;not null" json:"car_id"`

	// Relationships
	Booking   *Booking   `gorm:"foreignKey:BookingID;references:BookingID" json:"booking,omitempty"`
	Customer  *Customer  `gorm:"foreignKey:CustomerID;references:CustomerID" json:"customer,omitempty"`
	Car       *Car       `gorm:"foreignKey:CarID;references:CarID" json:"car,omitempty"`
	Payments  []Payment  `gorm:"foreignKey:RentalContractID;references:RentalContractID" json:"payments,omitempty"`
	CarReturn *CarReturn `gorm:"foreignKey:RentalContractID;references:RentalContractID" json:"car_return,omitempty"`
	Refunds   []Refund   `gorm:"foreignKey:RentalContractID;references:RentalContractID" json:"refunds,omitempty"`
}