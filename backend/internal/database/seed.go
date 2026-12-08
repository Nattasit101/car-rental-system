package database

import (
	"log"

	"gorm.io/gorm"
)

// SeedMockData เรียกฟังก์ชัน Seed ย่อยเรียงตามลำดับ Foreign Key Dependency
func SeedMockData(db *gorm.DB) {
	log.Println("Starting database seeding...")

	// 0. ข้อมูลสาขา/สถานที่
	SeedLocations(db)
	
	// // 1. ตารางหลักที่ไม่มี Foreign Key
	SeedUsers(db)
	SeedCarModels(db)

	// // 2. ตารางที่อ้างอิงตารางหลัก
	// SeedCustomers(db)
	SeedCars(db)

	// // 3. ตารางธุรกรรมและการจอง (ต้องมั่นใจว่าใน SeedBookings มีข้อมูลครบ 6 รายการ)
	// SeedBookings(db)
	// SeedRentalContracts(db)

	// // 4. ข้อมูลการชำระเงินและคำร้อง
	// SeedPayments(db)
	// SeedBookingRequests(db)

	log.Println("Database Seeding Completed Successfully! 🌱")
}