package models

import "gorm.io/gorm"

type FineWaiverRequest struct {
	gorm.Model
	RequestID               string  `gorm:"size:50;not null;uniqueIndex" json:"request_id"`
	CalculationID           string  `gorm:"size:50;not null" json:"calculation_id"`
	BookingNo               string  `gorm:"size:50;not null" json:"booking_no"`
	OriginalFineAmount      float64 `gorm:"not null;default:0.0" json:"original_fine_amount"`
	RequestedDiscountAmount float64 `gorm:"not null;default:0.0" json:"requested_discount_amount"`
	Reason                  string  `gorm:"size:255;not null" json:"reason"`
	EvidenceFilePath        string  `gorm:"size:255" json:"evidence_file_path"`
	RequestStatus           string  `gorm:"size:30;not null;default:'Pending'" json:"request_status"`
	ManagerRemark           string  `gorm:"size:255" json:"manager_remark"`
	ManagerID               *string `gorm:"size:50" json:"manager_id,omitempty"`

	
	Calculation *AdditionalFeeCalculation `gorm:"foreignKey:CalculationID;references:CalculationID" json:"calculation,omitempty"`
	Manager     *Manager                  `gorm:"foreignKey:ManagerID;references:EmployeeID" json:"manager,omitempty"`
}