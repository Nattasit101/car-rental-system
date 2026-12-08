package controllers

import (
	"fmt"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/SA-1-69/T05/backend/internal/dto"
	"github.com/SA-1-69/T05/backend/internal/models"
)

// =====================================================
// CreateIncident
// สร้างข้อมูลอุบัติเหตุก่อน
// ยังไม่บันทึกรูปในฟังก์ชันนี้
// =====================================================
func CreateIncident(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {

		// =========================
		// รับข้อมูลจาก Frontend
		// =========================
		var req dto.CreateIncidentRequest

		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   err.Error(),
			})
			return
		}

		// =========================
		// ตรวจสอบรถ
		// =========================
		var car models.Car

		if err := db.
			Where("car_id = ?", req.CarID).
			First(&car).Error; err != nil {

			c.JSON(http.StatusNotFound, gin.H{
				"success": false,
				"error":   "ไม่พบข้อมูลรถ",
			})
			return
		}

		// =========================
		// แปลง DateTime
		// =========================
		dateTime, err := time.Parse(time.RFC3339, req.DateTime)

		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "รูปแบบวันเวลาไม่ถูกต้อง",
			})
			return
		}

		// =========================
		// ตรวจสอบการบันทึกซ้ำ (car_id + date_time)
		// =========================
		var existingIncident models.IncidentReport

		if err := db.
			Where("car_id = ? AND date_time = ?", req.CarID, dateTime).
			First(&existingIncident).Error; err == nil {

			c.JSON(http.StatusConflict, gin.H{
				"success": false,
				"error":   "มีการบันทึกเหตุการณ์นี้แล้ว",
			})
			return
		}

		// =========================
		// Generate Accident ID
		// เช่น ACC-2026-0001
		// =========================
		var count int64

		year := time.Now().Year()

		if err := db.
			Model(&models.IncidentReport{}).
			Where("EXTRACT(YEAR FROM created_at) = ?", year).
			Count(&count).Error; err != nil {

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถสร้างเลขอุบัติเหตุได้",
			})
			return
		}

		accidentID := fmt.Sprintf(
			"ACC-%d-%04d",
			year,
			count+1,
		)

		// =========================
		// สร้าง IncidentReport
		// =========================
		incident := models.IncidentReport{
			AccidentID:  accidentID,
			CarID:       req.CarID,
			DateTime:    dateTime,
			Location:    req.Location,
			Description: req.Description,
			Type:        req.Type,
		}

		// =========================
		// บันทึกลง Database
		// =========================
		if err := db.Create(&incident).Error; err != nil {

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถบันทึกเหตุการณ์ได้",
			})
			return
		}

		// =========================
		// Success
		// =========================
		c.JSON(http.StatusCreated, gin.H{
			"success":     true,
			"message":     "บันทึกรายงานอุบัติเหตุสำเร็จ",
			"accident_id": accidentID,
		})
	}
}

// =====================================================
// AddIncidentImages
// รับ URL รูปหลังจาก Frontend Upload ไป Supabase แล้ว
// =====================================================
func AddIncidentImages(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {

		// =========================
		// รับ Accident ID จาก URL
		// /api/incidents/:id/images
		// =========================
		accidentID := c.Param("id")

		// =========================
		// รับ image_urls จาก Frontend
		// =========================
		var req dto.AddIncidentImagesRequest

		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   err.Error(),
			})
			return
		}

		// =========================
		// ตรวจสอบว่า Accident มีจริง
		// =========================
		var incident models.IncidentReport

		if err := db.
			Where("accident_id = ?", accidentID).
			First(&incident).Error; err != nil {

			c.JSON(http.StatusNotFound, gin.H{
				"success": false,
				"error":   "ไม่พบข้อมูลอุบัติเหตุ",
			})
			return
		}

		// =========================
		// ถ้าไม่มีรูป
		// =========================
		if len(req.ImageURLs) == 0 {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "ไม่พบ URL รูปภาพ",
			})
			return
		}

		// =========================
		// Transaction
		// =========================
		tx := db.Begin()

		if tx.Error != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถเริ่ม transaction ได้",
			})
			return
		}

		// =========================
		// บันทึก URL รูป
		// =========================
		for _, imageURL := range req.ImageURLs {

			image := models.IncidentImage{
				IncidentReportID: accidentID,
				ImageURL:         imageURL,
			}

			if err := tx.Create(&image).Error; err != nil {
				tx.Rollback()

				fmt.Println("CREATE INCIDENT IMAGE ERROR:", err)

				c.JSON(http.StatusInternalServerError, gin.H{
					"success": false,
					"error":   err.Error(),
				})
				return
			}
		}

		// =========================
		// Commit
		// =========================
		if err := tx.Commit().Error; err != nil {

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถบันทึกข้อมูลรูปภาพได้",
			})
			return
		}

		// =========================
		// Success
		// =========================
		c.JSON(http.StatusCreated, gin.H{
			"success": true,
			"message": "บันทึกรูปภาพสำเร็จ",
			"count":   len(req.ImageURLs),
		})
	}
}

// =====================================================
// UpdateIncident
// อัปเดตข้อมูลสถานที่เกิดเหตุและรายละเอียดของอุบัติเหตุ
// =====================================================
func UpdateIncident(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		accidentID := c.Param("id")

		var req dto.UpdateIncidentRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   err.Error(),
			})
			return
		}

		var incident models.IncidentReport
		if err := db.Where("accident_id = ?", accidentID).First(&incident).Error; err != nil {
			c.JSON(http.StatusNotFound, gin.H{
				"success": false,
				"error":   "ไม่พบข้อมูลอุบัติเหตุ",
			})
			return
		}

		if req.Location != "" {
			incident.Location = req.Location
		}
		if req.Description != "" {
			incident.Description = req.Description
		}

		if err := db.Save(&incident).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถอัปเดตข้อมูลอุบัติเหตุได้",
			})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"message": "อัปเดตข้อมูลอุบัติเหตุสำเร็จ",
		})
	}
}

type IncidentListResponse struct {
	AccidentID   string    `json:"accident_id"`
	CarID        string    `json:"car_id"`
	LicensePlate string    `json:"license_plate"`
	DateTime     time.Time `json:"date_time"`
	Location     string    `json:"location"`
	Description  string    `json:"description"`
	Type         string    `json:"type"`
	ClaimStatus  string    `json:"claim_status"`
	ReviewResult string    `json:"review_result"`
}

func GetIncidents(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {

		var incidents []IncidentListResponse

		if err := db.
			Table("incident_reports").
			Select(`
				incident_reports.accident_id,
				incident_reports.car_id,
				cars.license_plate,
				incident_reports.date_time,
				incident_reports.location,
				incident_reports.description,
				incident_reports.type,
				COALESCE(claims.status, 'PENDING') AS claim_status,
				COALESCE(claims.review_result, '') AS review_result
			`).
			Joins(`
				LEFT JOIN cars
				ON cars.car_id = incident_reports.car_id
			`).
			Joins(`
				LEFT JOIN claims
				ON claims.accident_id = incident_reports.accident_id
				AND claims.deleted_at IS NULL
			`).
			Where("incident_reports.deleted_at IS NULL").
			Order("incident_reports.created_at DESC").
			Scan(&incidents).Error; err != nil {

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถดึงข้อมูลอุบัติเหตุได้",
			})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"data":    incidents,
		})
	}
}

func GetIncidentByID(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {

		accidentID := c.Param("id")

		var incident models.IncidentReport

		if err := db.
			Where("accident_id = ?", accidentID).
			First(&incident).Error; err != nil {

			c.JSON(http.StatusNotFound, gin.H{
				"success": false,
				"error":   "ไม่พบข้อมูลอุบัติเหตุ",
			})
			return
		}

		var images []models.IncidentImage

		if err := db.
			Where("incident_report_id = ?", accidentID).
			Find(&images).Error; err != nil {

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถดึงรูปภาพได้",
			})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"data": gin.H{
				"incident": incident,
				"images":   images,
			},
		})
	}
}

func GetIncidentReview(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		accidentID := c.Param("id")

		// =========================
		// 1. Incident
		// =========================
		var incident models.IncidentReport

		if err := db.
			Where("accident_id = ?", accidentID).
			First(&incident).Error; err != nil {

			c.JSON(http.StatusNotFound, gin.H{
				"success": false,
				"error":   "ไม่พบข้อมูลอุบัติเหตุ",
			})
			return
		}

		// =========================
		// 2. Images
		// =========================
		var images []models.IncidentImage

		if err := db.
			Where("incident_report_id = ?", accidentID).
			Find(&images).Error; err != nil {

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถดึงรูปภาพได้",
			})
			return
		}

		// =========================
		// 3. Car
		// =========================
		var car models.Car

		if err := db.
			Preload("CarModel").
			Where("car_id = ?", incident.CarID).
			First(&car).Error; err != nil {

			c.JSON(http.StatusNotFound, gin.H{
				"success": false,
				"error":   "ไม่พบข้อมูลรถ",
			})
			return
		}

		// =========================
		// 4. Rental Contract
		// เลือกสัญญาที่ครอบคลุมวันเกิดเหตุ
		// =========================
		var rentalContract models.RentalContract

		contractErr := db.
			Preload("Customer").
			Preload("Customer.User").
			Where(`
				car_id = ?
				AND rental_start_date <= ?
				AND rental_end_date >= ?
			`,
				incident.CarID,
				incident.DateTime,
				incident.DateTime,
			).
			Order("created_at DESC").
			First(&rentalContract).Error

		// =========================
		// 5. Insurance Policy
		// หาฉบับที่คุ้มครองวันเกิดเหตุ
		// =========================
		var policy models.InsurancePolicy

		policyErr := db.
			Where(`
				car_id = ?
				AND start_date <= ?
				AND end_date >= ?
			`,
				incident.CarID,
				incident.DateTime,
				incident.DateTime,
			).
			Order("end_date DESC").
			First(&policy).Error

		isCovered := policyErr == nil

		// =========================
		// 6. Claim
		// =========================
		var claim models.Claim

		claimErr := db.
			Where("accident_id = ?", accidentID).
			Order("created_at DESC").
			First(&claim).Error

		claimData := gin.H{
			"claim_id":        "",
			"status":          "PENDING",
			"document_status": "",
			"review_result":   "",
			"remark":          "",
		}

		if claimErr == nil {
			claimData = gin.H{
				"claim_id":        claim.ClaimID,
				"status":          claim.Status,
				"document_status": claim.DocumentStatus,
				"review_result":   claim.ReviewResult,
				"remark":          claim.Remark,
			}
		}

		// =========================
		// 7. Contract + Customer response
		// =========================
		var contractData interface{} = nil
		var customerData interface{} = nil

		if contractErr == nil {
			contractData = gin.H{
				"rental_contract_id": rentalContract.RentalContractID,
				"rental_start_date":  rentalContract.RentalStartDate,
				"rental_end_date":    rentalContract.RentalEndDate,
				"contract_status":    rentalContract.ContractStatus,
			}

			customerData = gin.H{
				"customer_id": rentalContract.Customer.CustomerID,
				"first_name":  rentalContract.Customer.User.FirstName,
				"last_name":   rentalContract.Customer.User.LastName,
				"phone":       rentalContract.Customer.User.PhoneNumber,
			}
		}

		// =========================
		// 8. Policy response
		// =========================
		var policyData interface{} = nil

		if policyErr == nil {
			policyData = gin.H{
				"policy_no":         policy.PolicyNo,
				"insurance_company": policy.InsuranceCompany,
				"coverage_type":     policy.CoverageType,
				"start_date":        policy.StartDate,
				"end_date":          policy.EndDate,
				"is_covered":        true,
			}
		}

		// =========================
		// 9. Success
		// =========================
		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"data": gin.H{
				"incident": gin.H{
					"accident_id": incident.AccidentID,
					"date_time":   incident.DateTime,
					"location":    incident.Location,
					"description": incident.Description,
					"type":        incident.Type,
				},

				"car": gin.H{
					"car_id":        car.CarID,
					"license_plate": car.LicensePlate,
					"car_model":     car.CarModel,
				},

				"rental_contract": contractData,

				"customer": customerData,

				"insurance_policy": policyData,

				"is_covered": isCovered,

				"claim": claimData,

				"images": images,
			},
		})
	}
}
