package models

import "gorm.io/gorm"

type User struct {
	gorm.Model
	UserID      string  `gorm:"size:50;not null;uniqueIndex" json:"user_id"`
	Email       string  `gorm:"size:100;index" json:"email"` // เปลี่ยนเป็น index ธรรมดาเพื่อรองรับ Guest ที่อาจใช้อีเมลจองซ้ำได้โดยไม่มี Account
	Password    *string `gorm:"size:255" json:"-"`           // ใช้ Pointer (*string) เพื่อรองรับค่า NULL สำหรับ Guest ที่ไม่ต้องมีรหัสผ่าน
	FirstName   string  `gorm:"size:100;not null" json:"first_name"`
	LastName    string  `gorm:"size:100;not null" json:"last_name"`
	Gender      string  `gorm:"size:20;not null" json:"gender"`
	PhoneNumber string  `gorm:"size:20;not null;index" json:"phone_number"`
	UserType    string  `gorm:"size:20;not null;default:'Guest'" json:"user_type"` // "Guest" หรือ "Member"
	Role        string  `gorm:"size:50;not null;default:'Customer'" json:"role"`   // "Customer", "Employee", "Manager"
}