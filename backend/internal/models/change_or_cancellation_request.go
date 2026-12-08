// backend/internal/models/change_or_cancellation_request.go
package models

import (
	"time"

	"gorm.io/gorm"
)

type ChangeOrCancellationRequest struct {
	gorm.Model
	RequestID       string     `gorm:"size:50;not null;uniqueIndex" json:"request_id"`
	BookingID       string     `gorm:"size:50;not null" json:"booking_id"`
	RequestType     string     `gorm:"size:30;not null" json:"request_type"` // Change, Cancel
	RequestReason   string     `gorm:"size:255;not null" json:"request_reason"`
	ReqNewStartDate *time.Time `json:"req_new_start_date,omitempty"`
	ReqNewEndDate   *time.Time `json:"req_new_end_date,omitempty"`
	RequestDate     time.Time  `gorm:"not null" json:"request_date"`
	ApprovalStatus  string     `gorm:"size:30;not null;default:'Pending'" json:"approval_status"`

	// Relationships
	Booking             *Booking             `gorm:"foreignKey:BookingID;references:BookingID" json:"booking,omitempty"`
	SupportingDocuments []SupportingDocument `gorm:"foreignKey:RequestID;references:RequestID" json:"supporting_documents,omitempty"`
	ApprovalResult      *ApprovalResult      `gorm:"foreignKey:RequestID;references:RequestID" json:"approval_result,omitempty"`
}