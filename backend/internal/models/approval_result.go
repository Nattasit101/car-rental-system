// backend/internal/models/approval_result.go
package models

import (
	"time"

	"gorm.io/gorm"
)

type ApprovalResult struct {
	gorm.Model
	ApprovalID     string    `gorm:"size:50;not null;uniqueIndex" json:"approval_id"`
	RequestID      string    `gorm:"size:50;not null;uniqueIndex" json:"request_id"`
	Decision       string    `gorm:"size:30;not null" json:"decision"` // Approved, Rejected
	DecisionReason string    `gorm:"size:255" json:"decision_reason"`
	ApprovalDate   time.Time `gorm:"not null" json:"approval_date"`
	RefundAmount   float64   `gorm:"default:0.0" json:"refund_amount"`
	ManagerID      string    `gorm:"size:50;not null" json:"manager_id"`

	// Relationships
	Request *ChangeOrCancellationRequest `gorm:"foreignKey:RequestID;references:RequestID" json:"request,omitempty"`
}