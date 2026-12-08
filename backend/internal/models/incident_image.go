package models

import "gorm.io/gorm"

type IncidentImage struct {
	gorm.Model
	IncidentReportID string `gorm:"size:50;not null" json:"incident_report_id"` // เชื่อมกับตารางอุบัติเหตุหลัก
	ImageURL         string `gorm:"type:text;not null" json:"image_url"`         // เก็บลิงก์รูปจาก Supabase
}