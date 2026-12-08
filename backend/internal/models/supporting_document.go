// backend/internal/models/supporting_document.go
package models

import (
	"time"

	"gorm.io/gorm"
)

type SupportingDocument struct {
	gorm.Model
	DocumentID      string    `gorm:"size:50;not null;uniqueIndex" json:"document_id"`
	RequestID       string    `gorm:"size:50;not null" json:"request_id"`
	FileName        string    `gorm:"size:255;not null" json:"file_name"`
	FilePath        string    `gorm:"size:255;not null" json:"file_path"`
	UploadTimestamp time.Time `gorm:"not null" json:"upload_timestamp"`

	// Relationships
	Request *ChangeOrCancellationRequest `gorm:"foreignKey:RequestID;references:RequestID" json:"request,omitempty"`
}