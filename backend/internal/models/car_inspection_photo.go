package models

import (
	"time"
	"gorm.io/gorm"
)

type CarInspectionPhoto struct {
	gorm.Model
	PhotoID        string    `gorm:"size:50;not null;uniqueIndex" json:"photo_id"`
	ReturnID       string    `gorm:"size:50;not null" json:"return_id"`
	PhotoAngle     string    `gorm:"size:50;not null" json:"photo_angle"` // e.g. Front, Back, Left, Right
	PhotoFilePath  string    `gorm:"type:text;not null" json:"photo_file_path"`
	UploadDateTime time.Time `gorm:"not null" json:"upload_date_time"`

	// Relationships
	CarReturn *CarReturn `gorm:"foreignKey:ReturnID;references:ReturnID" json:"car_return,omitempty"`
}