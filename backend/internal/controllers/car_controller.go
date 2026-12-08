package controllers

import (
	"errors"
	"fmt"
	"log"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/SA-1-69/T05/backend/internal/models"
)

type CarController struct {
	DB *gorm.DB
}

func NewCarController(db *gorm.DB) *CarController {
	return &CarController{DB: db}
}

func respondError(c *gin.Context, status int, message string) {
	c.JSON(status, gin.H{
		"success": false,
		"error":   gin.H{"message": message},
	})
}

// classifyCarCreateError แปล database error เป็น (HTTP status, user-friendly message)
// รองรับ 3 กรณี: policy_no ซ้ำ, license_plate ซ้ำ, chassis_number ซ้ำ
// ชื่อ constraint ตรงกับที่ GORM AutoMigrate สร้างจาก uniqueIndex tag ของแต่ละ model
//
//  InsurancePolicy.PolicyNo  → idx_insurance_policies_policy_no
//  Car.LicensePlate          → idx_cars_license_plate
//  Car.ChassisNumber         → idx_cars_chassis_number
func classifyCarCreateError(err error) (status int, message string) {
	errMsg := err.Error()
	// PostgreSQL ส่ง "SQLSTATE 23505" เมื่อ unique constraint ถูก violate
	if strings.Contains(errMsg, "23505") || strings.Contains(errMsg, "duplicate key") {
		switch {
		case strings.Contains(errMsg, "idx_insurance_policies_policy_no"):
			return http.StatusConflict, "เลขที่กรมธรรม์นี้มีอยู่ในระบบแล้ว กรุณาตรวจสอบอีกครั้ง"
		case strings.Contains(errMsg, "idx_cars_license_plate"):
			return http.StatusConflict, "ทะเบียนรถนี้มีอยู่ในระบบแล้ว"
		case strings.Contains(errMsg, "idx_cars_chassis_number"):
			return http.StatusConflict, "หมายเลขตัวถังนี้มีอยู่ในระบบแล้ว"
		default:
			return http.StatusConflict, "ข้อมูลนี้มีอยู่ในระบบแล้ว กรุณาตรวจสอบอีกครั้ง"
		}
	}
	return http.StatusInternalServerError, "บันทึกข้อมูลรถยนต์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
}

// GET /api/v1/cars
func (ctrl *CarController) GetCars(c *gin.Context) {
	var cars []models.Car

	query := ctrl.DB.Preload("CarModel")

	startDateStr := c.Query("start")
	endDateStr := c.Query("end")
	status := c.Query("status")

	var searchStart time.Time
	if startDateStr != "" {
		parsed, err := time.Parse(time.RFC3339, startDateStr)
		if err != nil {
			parsed, _ = time.Parse("2006-01-02T15:04", startDateStr)
		}
		searchStart = parsed
	} else {
		searchStart = time.Now()
	}

	if startDateStr != "" && endDateStr != "" {
		searchEnd, err2 := time.Parse(time.RFC3339, endDateStr)
		if err2 != nil {
			searchEnd, _ = time.Parse("2006-01-02T15:04", endDateStr)
		}

		if !searchStart.IsZero() && !searchEnd.IsZero() {
			var bookedCarIDs []string
			// Find car IDs with overlapping bookings, excluding completed or cancelled contracts/bookings
			ctrl.DB.Table("bookings").
				Select("bookings.car_id").
				Joins("LEFT JOIN rental_contracts ON rental_contracts.booking_id = bookings.booking_id").
				Where("bookings.booking_status NOT IN ('Cancelled', 'Completed', 'COMPLETE')").
				Where("COALESCE(rental_contracts.contract_status, 'Active') NOT IN ('Complete', 'COMPLETE', 'Cancelled', 'CANCELLED')").
				Where("bookings.start_date_time < ? AND bookings.end_date_time > ?", searchEnd, searchStart).
				Pluck("car_id", &bookedCarIDs)

			// Exclude unavailable cars for the specified timeframe
			if len(bookedCarIDs) > 0 {
				query = query.Where("car_id NOT IN ?", bookedCarIDs)
			}
		}

		// Filter by status if provided during date filtering
		if status != "" {
			query = query.Where("status = ?", status)
		}
	} else {
		// Fallback when date parameters are not provided
		if status != "" {
			query = query.Where("status = ?", status)
		}
	}

	if err := query.Find(&cars).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "failed to fetch cars: "+err.Error())
		return
	}

	// Calculate EffectiveRentalRate based on PricingPolicy
	for i := range cars {
		var policy models.PricingPolicy
		errPolicy := ctrl.DB.Where("category = ? AND status = 'Active' AND start_date <= ? AND end_date >= ?", cars[i].CarModel.Category, searchStart, searchStart).First(&policy).Error
		if errPolicy == nil {
			cars[i].EffectiveRentalRate = policy.RentalRate
		} else {
			cars[i].EffectiveRentalRate = cars[i].RentalRatePerDay
		}
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "data": cars})
}

// GET /api/v1/cars/:id
func (ctrl *CarController) GetCarByID(c *gin.Context) {
	id := c.Param("id")

	var car models.Car
	if err := ctrl.DB.Preload("CarModel").First(&car, "car_id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			respondError(c, http.StatusNotFound, "car not found")
			return
		}
		respondError(c, http.StatusInternalServerError, "failed to fetch car: "+err.Error())
		return
	}

	searchStart := time.Now()
	var policy models.PricingPolicy
	errPolicy := ctrl.DB.Where("category = ? AND status = 'Active' AND start_date <= ? AND end_date >= ?", car.CarModel.Category, searchStart, searchStart).First(&policy).Error
	if errPolicy == nil {
		car.EffectiveRentalRate = policy.RentalRate
	} else {
		car.EffectiveRentalRate = car.RentalRatePerDay
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "data": car})
}

// CreateCarWithInsuranceRequest รับ payload รวมทั้งข้อมูลรถและประกันในครั้งเดียว
type CreateCarWithInsuranceRequest struct {
	// ข้อมูลรถยนต์
	CarID              string  `json:"car_id"`
	LicensePlate       string  `json:"license_plate"`
	ChassisNumber      string  `json:"chassis_number"`
	Color              string  `json:"color"`
	Year               int     `json:"year"`
	RentalRatePerDay float64 `json:"rental_rate_per_day"`
	Status             string  `json:"status"`
	FuelType           string  `json:"fuel_type"`
	Transmission       string  `json:"transmission"`
	CarImage           string  `json:"car_image"`
	CarModelID         string  `json:"car_model_id"`

	// ข้อมูลประกันภัย
	PolicyNo           string `json:"policy_no"`
	InsuranceCompany   string `json:"insurance_company"`
	CoverageType       string `json:"coverage_type"`
	InsuranceStartDate string `json:"insurance_start_date"`
	InsuranceEndDate   string `json:"insurance_end_date"`
}

// POST /api/v1/cars
func (ctrl *CarController) CreateCar(c *gin.Context) {
	var req CreateCarWithInsuranceRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		respondError(c, http.StatusBadRequest, "invalid request body: "+err.Error())
		return
	}

	// --- Validate ข้อมูลรถ ---
	if req.LicensePlate == "" {
		respondError(c, http.StatusBadRequest, "license plate is required")
		return
	}
	if req.ChassisNumber == "" {
		respondError(c, http.StatusBadRequest, "chassis number is required")
		return
	}
	if req.CarModelID == "" {
		respondError(c, http.StatusBadRequest, "car model id is required")
		return
	}

	// --- Validate ข้อมูลประกันภัย ---
	if req.PolicyNo == "" {
		respondError(c, http.StatusBadRequest, "policy_no is required")
		return
	}
	if req.InsuranceCompany == "" {
		respondError(c, http.StatusBadRequest, "insurance_company is required")
		return
	}
	if req.CoverageType == "" {
		respondError(c, http.StatusBadRequest, "coverage_type is required")
		return
	}
	if req.InsuranceStartDate == "" {
		respondError(c, http.StatusBadRequest, "insurance_start_date is required")
		return
	}
	if req.InsuranceEndDate == "" {
		respondError(c, http.StatusBadRequest, "insurance_end_date is required")
		return
	}

	// แปลงวันที่ประกัน
	startDate, err := time.Parse(time.RFC3339, req.InsuranceStartDate)
	if err != nil {
		startDate, err = time.Parse("2006-01-02", req.InsuranceStartDate)
		if err != nil {
			respondError(c, http.StatusBadRequest, "insurance_start_date format invalid, use YYYY-MM-DD or RFC3339")
			return
		}
	}
	endDate, err := time.Parse(time.RFC3339, req.InsuranceEndDate)
	if err != nil {
		endDate, err = time.Parse("2006-01-02", req.InsuranceEndDate)
		if err != nil {
			respondError(c, http.StatusBadRequest, "insurance_end_date format invalid, use YYYY-MM-DD or RFC3339")
			return
		}
	}
	if !endDate.After(startDate) {
		respondError(c, http.StatusBadRequest, "insurance_end_date must be after insurance_start_date")
		return
	}

	// ตั้งค่า default status
	if req.Status == "" {
		req.Status = "Available"
	}

	// สร้าง Car model จาก request
	car := models.Car{
		CarID:            req.CarID,
		LicensePlate:     req.LicensePlate,
		ChassisNumber:    req.ChassisNumber,
		Color:            req.Color,
		Year:             req.Year,
		RentalRatePerDay: req.RentalRatePerDay,
		Status:           req.Status,
		FuelType:         req.FuelType,
		Transmission:     req.Transmission,
		CarImage:         req.CarImage,
		CarModelID:       req.CarModelID,
	}

	// --- GORM Transaction: สร้าง Car + InsurancePolicy แบบ atomic ---
	txErr := ctrl.DB.Transaction(func(tx *gorm.DB) error {
		// 1. สร้างรถ
		if err := tx.Create(&car).Error; err != nil {
			return fmt.Errorf("failed to create car: %w", err)
		}

		// 2. สร้างกรมธรรม์ประกันภัย โดยผูก car_id กับรถที่เพิ่งสร้าง
		policy := models.InsurancePolicy{
			PolicyNo:         req.PolicyNo,
			CarID:            car.CarID,
			InsuranceCompany: req.InsuranceCompany,
			CoverageType:     req.CoverageType,
			StartDate:        startDate,
			EndDate:          endDate,
		}
		if err := tx.Create(&policy).Error; err != nil {
			return fmt.Errorf("failed to create insurance policy: %w", err)
		}

		return nil
	})

	if txErr != nil {
		// log รายละเอียด database error ไว้ที่ terminal เพื่อ debug
		log.Printf("[CreateCar] transaction failed: %v", txErr)
		// แปล error เป็นข้อความที่เหมาะสมสำหรับผู้ใช้ + HTTP status ที่ถูกต้อง
		status, userMsg := classifyCarCreateError(txErr)
		respondError(c, status, userMsg)
		return
	}

	c.JSON(http.StatusCreated, gin.H{"success": true, "data": car})
}

// PUT /api/v1/cars/:id
func (ctrl *CarController) UpdateCar(c *gin.Context) {
	id := c.Param("id")

	var car models.Car
	if err := ctrl.DB.First(&car, "car_id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			respondError(c, http.StatusNotFound, "car not found")
			return
		}
		respondError(c, http.StatusInternalServerError, "failed to fetch car: "+err.Error())
		return
	}

	var input models.Car
	if err := c.ShouldBindJSON(&input); err != nil {
		respondError(c, http.StatusBadRequest, "invalid request body: "+err.Error())
		return
	}

	if input.Status != "" && input.Status != car.Status && car.Status == "Rented" {
		respondError(c, http.StatusForbidden, "ไม่สามารถบันทึกสถานะรถที่มีสถานะ Rented ได้")
		return
	}

	if err := ctrl.DB.Model(&car).Updates(input).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "failed to update car: "+err.Error())
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "data": car})
}

// DELETE /api/v1/cars/:id
// Deletes the car and everything that exists only because of this car:
// its maintenance inspection record and its insurance policy. The linked
// CarModel row is shared across every car of that make/model, so it's only
// removed if no other car still references it after this one is gone.
// Everything runs in one transaction — if any step fails, nothing is deleted.
func (ctrl *CarController) DeleteCar(c *gin.Context) {
	id := c.Param("id")

	var car models.Car
	if err := ctrl.DB.First(&car, "car_id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			respondError(c, http.StatusNotFound, "car not found")
			return
		}
		respondError(c, http.StatusInternalServerError, "failed to fetch car: "+err.Error())
		return
	}

	// Mirrors the same check UpdateCar makes — a rented car shouldn't be
	// deletable out from under an active rental.
	if car.Status == "Rented" {
		respondError(c, http.StatusForbidden, "ไม่สามารถลบรถที่มีสถานะ Rented ได้")
		return
	}

	err := ctrl.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Unscoped().Where("car_id = ?", id).Delete(&models.MaintenanceRecord{}).Error; err != nil {
			return fmt.Errorf("failed to delete maintenance records: %w", err)
		}

		if err := tx.Unscoped().Where("car_id = ?", id).Delete(&models.InsurancePolicy{}).Error; err != nil {
			return fmt.Errorf("failed to delete insurance policy: %w", err)
		}

		if err := tx.Unscoped().Delete(&models.Car{}, "car_id = ?", id).Error; err != nil {
			return fmt.Errorf("failed to delete car: %w", err)
		}

		// Only remove the CarModel if no other car still uses it.
		if car.CarModelID != "" {
			var remaining int64
			if err := tx.Model(&models.Car{}).
				Where("car_model_id = ?", car.CarModelID).
				Count(&remaining).Error; err != nil {
				return fmt.Errorf("failed to check remaining cars for model: %w", err)
			}
			if remaining == 0 {
				if err := tx.Unscoped().Delete(&models.CarModel{}, "car_model_id = ?", car.CarModelID).Error; err != nil {
					return fmt.Errorf("failed to delete unused car model: %w", err)
				}
			}
		}

		return nil
	})

	if err != nil {
		respondError(c, http.StatusInternalServerError, "failed to delete car: "+err.Error())
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true})
}