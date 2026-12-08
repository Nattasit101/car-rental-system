package models

import (
	"time"
	"gorm.io/gorm"
)

type DrivingLicense struct {
	gorm.Model
	CustomerID        string    `gorm:"size:50;not null;uniqueIndex" json:"customer_id"`
	LicenseCategory   string    `gorm:"size:50;default:'thai'" json:"license_category"` // 📌 เพิ่มฟิลด์เก็บประเภทหลัก (thai หรือ international)
	LicenseType       string    `gorm:"size:100;not null" json:"license_type"`          // เก็บระยะเวลา เช่น ส่วนบุคคล (5 ปี)
	LicenseNumber     string    `gorm:"size:50;not null" json:"license_number"`
	FullNameOnLicense string    `gorm:"size:150;not null" json:"full_name_on_license"`
	IssueDate         time.Time `gorm:"not null" json:"issue_date"`
	ExpiryDate        time.Time `gorm:"not null" json:"expiry_date"`
	DocumentFilePath  string    `gorm:"size:255;not null" json:"document_file_path"`

	Customer *Customer `gorm:"foreignKey:CustomerID;references:CustomerID" json:"customer,omitempty"`
}