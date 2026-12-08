// backend/internal/config/config.go
package config

import (
	"fmt"
	"log"
	"os"
	"time"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"

	"github.com/SA-1-69/T05/backend/internal/database"
	"github.com/SA-1-69/T05/backend/internal/models"
)

// Config โครงสร้างสำหรับเก็บค่าคอนฟิกทั้งหมดของระบบ
type Config struct {
	ServerPort   string
	DBHost       string
	DBUser       string
	DBPassword   string
	DBName       string
	DBPort       string
	JWTSecret    string
	JWTExpiresIn time.Duration
}

// LoadConfig โหลดค่าคอนฟิกจาก Environment Variables (หรือกำหนดค่าเริ่มต้น)
func LoadConfig() (*Config, error) {
	getEnv := func(key, fallback string) string {
		if value, exists := os.LookupEnv(key); exists {
			return value
		}
		return fallback
	}

	// แปลงเวลาหมดอายุของ JWT เป็น time.Duration (ค่าเริ่มต้น 24 ชั่วโมง)
	jwtDuration := 24 * time.Hour

	return &Config{
		ServerPort:   getEnv("PORT", "8080"),
		DBHost:       getEnv("DB_HOST", "localhost"),
		DBUser:       getEnv("DB_USER", "postgres"),
		DBPassword:   getEnv("DB_PASSWORD", "postgres"),
		DBName:       getEnv("DB_NAME", "car_rental_db"),
		DBPort:       getEnv("DB_PORT", "5432"),
		JWTSecret:    getEnv("JWT_SECRET", "your_super_secret_key"),
		JWTExpiresIn: jwtDuration,
	}, nil
}

// ConnectDatabase เปิดการเชื่อมต่อ PostgreSQL และรัน AutoMigrate
func ConnectDatabase(cfg *Config) (*gorm.DB, error) {
	dsn := fmt.Sprintf(
		"host=%s user=%s password=%s dbname=%s port=%s sslmode=disable TimeZone=UTC",
		cfg.DBHost,
		cfg.DBUser,
		cfg.DBPassword,
		cfg.DBName,
		cfg.DBPort,
	)

	// 📌 ใส่ DisableForeignKeyConstraintWhenMigrating: true เพื่อให้ GORM สร้างตารางรวดเดียวจบโดยไม่ติดปัญหาลำดับ Foreign Key
	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{
		DisableForeignKeyConstraintWhenMigrating: true,
	})
	if err != nil {
		return nil, err
	}

	log.Println("Database connection successfully opened! 🚀")

	// รัน AutoMigrate สร้างตารางทั้งหมดครบทั้ง 33 โมเดล
	if err := db.AutoMigrate(
		&models.Customer{},
		&models.User{},
		&models.Employee{},
		&models.Manager{},
		&models.ServiceStaff{},
		&models.InsuranceOfficer{},
		&models.Location{},
		&models.CarModel{},
		&models.Car{},
		&models.Promotion{},
		&models.Booking{},
		&models.RentalContract{},
		&models.DrivingLicense{},
		&models.Payment{},
		&models.BankTransferPayment{},
		&models.CashPayment{},
		&models.CreditCardPayment{},
		&models.Refund{},
		&models.CarInspectionPhoto{},
		&models.CarReturn{},
		&models.ChangeOrCancellationRequest{},
		&models.Claim{},
		&models.FineWaiverRequest{},
		&models.IncidentReport{},
		&models.IncidentImage{},
		&models.InsurancePolicy{},
		&models.MaintenanceRecord{},
		&models.PricingPolicy{},
		&models.ReceiptTaxInvoice{},
		&models.Schedule{},
		&models.SupportingDocument{},
		&models.Verification{},
		&models.AdditionalFeeCalculation{},
		&models.ApprovalResult{},
	); err != nil {
		return nil, err
	}
	log.Println("Database Migration Completed! 📦")

	// ยิงข้อมูล Mock เข้า Database
	database.SeedMockData(db)
	log.Println("Mock Data Seeded Successfully! 🌱")

	return db, nil
}