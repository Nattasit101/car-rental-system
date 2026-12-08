package models

import (
	"time"

	"gorm.io/gorm"
)

// DocumentStatus ค่าที่เป็นไปได้: COMPLETE, INCOMPLETE
// ReviewResult  ค่าที่เป็นไปได้: ELIGIBLE, DOCUMENT_INCOMPLETE, POLICY_EXPIRED, NOT_COVERED
type Claim struct {
	gorm.Model
	ClaimID        string    `gorm:"size:50;not null;uniqueIndex" json:"claim_id"`
	AccidentID     string    `gorm:"size:50;not null;index" json:"accident_id"`
	PolicyNo       string    `gorm:"size:100" json:"policy_no"`
	ClaimDate      time.Time `gorm:"not null" json:"claim_date"`
	Status         string    `gorm:"size:30;not null;default:'PENDING'" json:"status"`
	DocumentStatus string    `gorm:"size:30;default:''" json:"document_status"`
	ReviewResult   string    `gorm:"size:30;default:''" json:"review_result"`
	Remark         string    `gorm:"type:text" json:"remark"`
}
