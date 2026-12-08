// backend/internal/database/seed_payment.go
package database

import (
	"log"
	"time"

	"github.com/SA-1-69/T05/backend/internal/models"
	"gorm.io/gorm"
)

func strPtr(s string) *string {
	return &s
}

func SeedPayments(db *gorm.DB) {
	type SeedPaymentConfig struct {
		PaymentID        string
		BookingID        string
		RentalContractID string
		PaymentType      string 
		PaymentMethod    string
		PaymentStatus    string
		FallbackAmount   float64
	}

	paymentConfigs := []SeedPaymentConfig{
		{"PM-2026-001", "BK-2026-001", "RC-2026-001", "Deposit", "BankTransfer", "Paid", 2000.0},
		{"PM-2026-002", "BK-2026-002", "RC-2026-002", "Deposit", "CreditCard", "Paid", 1500.0},
		{"PM-2026-003", "BK-2026-003", "RC-2026-003", "Deposit", "BankTransfer", "Paid", 2000.0},
		// 📌 เพิ่มข้อมูลชำระเงินสำหรับ BK-2026-004 ตรงนี้เพื่อให้ยอดเงินขึ้นในหน้าสัญญา
		{"PM-2026-004", "BK-2026-004", "RC-2026-004", "Deposit", "CreditCard", "Paid", 2500.0},
		{"PM-2026-005", "BK-2026-005", "RC-2026-005", "Deposit", "CreditCard", "Paid", 3000.0},
		{"PM-2026-006", "BK-2026-006", "RC-2026-006", "Deposit", "BankTransfer", "Paid", 4000.0},
	}

	for _, config := range paymentConfigs {
		var existing models.Payment
		if err := db.Where("payment_id = ?", config.PaymentID).First(&existing).Error; err != nil {
			totalAmount := config.FallbackAmount

			payment := models.Payment{
				PaymentID:        config.PaymentID,
				BookingID:        strPtr(config.BookingID),
				RentalContractID: strPtr(config.RentalContractID),
				TotalAmount:      totalAmount,
				PaymentType:      config.PaymentType,
				PaymentMethod:    config.PaymentMethod,
				PaymentStatus:    config.PaymentStatus,
				PaymentDateTime:  time.Now(),
			}

			if errCreate := db.Create(&payment).Error; errCreate != nil {
				log.Printf("❌ Failed to seed payment [%s]: %v", config.PaymentID, errCreate)
			} else {
				log.Printf("✅ Seeded payment [%s] successfully (Type: %s, Amount: %.2f)", config.PaymentID, config.PaymentType, totalAmount)
			}
		}
	}
}