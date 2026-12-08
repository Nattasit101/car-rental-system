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
// ValidatePromotionRequest
// ตรวจสอบเงื่อนไขโปรโมชั่นร่วมกัน
// =====================================================

func validatePromotionRequest(
	eligibilityType string,
	rentalDiscountRate float64,
	depositDiscountRate float64,
	penaltyDiscountRate float64,
) string {

	// ตรวจ Eligibility Type
	if eligibilityType != "ALL" &&
		eligibilityType != "NEW_CUSTOMER" &&
		eligibilityType != "EXISTING_CUSTOMER" {

		return "เงื่อนไขการรับสิทธิ์ไม่ถูกต้อง"
	}

	// ตรวจส่วนลดค่าเช่า
	if rentalDiscountRate < 0 || rentalDiscountRate > 100 {
		return "ส่วนลดค่าเช่าต้องอยู่ระหว่าง 0 - 100 เปอร์เซ็นต์"
	}

	// ตรวจส่วนลดค่ามัดจำ
	if depositDiscountRate < 0 || depositDiscountRate > 100 {
		return "ส่วนลดค่ามัดจำต้องอยู่ระหว่าง 0 - 100 เปอร์เซ็นต์"
	}

	// ตรวจส่วนลดค่าปรับ
	if penaltyDiscountRate < 0 || penaltyDiscountRate > 100 {
		return "ส่วนลดค่าปรับต้องอยู่ระหว่าง 0 - 100 เปอร์เซ็นต์"
	}

	// ต้องมีส่วนลดอย่างน้อย 1 รายการ
	if rentalDiscountRate == 0 &&
		depositDiscountRate == 0 &&
		penaltyDiscountRate == 0 {

		return "กรุณากำหนดส่วนลดอย่างน้อย 1 รายการ"
	}

	return ""
}

// =====================================================
// checkPromotionConflict
// ตรวจสอบ Conflict ข้ามโปรโมชั่น
// =====================================================
func checkPromotionConflict(
	db *gorm.DB,
	startDate time.Time,
	endDate time.Time,
	applyToAllCarModels bool,
	carModelIDs []string,
	rentalDiscountRate float64,
	depositDiscountRate float64,
	penaltyDiscountRate float64,
	excludePromotionID string,
) (string, error) {

	var overlappingPromotions []models.Promotion

	query := db.Preload("CarModels").
		Where("start_date <= ? AND end_date >= ?", endDate, startDate)

	if excludePromotionID != "" {
		query = query.Where("promotion_id <> ?", excludePromotionID)
	}

	if err := query.Find(&overlappingPromotions).Error; err != nil {
		return "", err
	}

	newCarModelMap := make(map[string]bool)
	if !applyToAllCarModels {
		for _, id := range carModelIDs {
			newCarModelMap[id] = true
		}
	}

	for _, existing := range overlappingPromotions {
		carOverlap := false
		if applyToAllCarModels || existing.ApplyToAllCarModels {
			carOverlap = true
		} else {
			for _, existingCar := range existing.CarModels {
				if newCarModelMap[existingCar.CarModelID] {
					carOverlap = true
					break
				}
			}
		}

		if !carOverlap {
			continue
		}

		var conflictMsg string
		if rentalDiscountRate > 0 && existing.RentalDiscountRate > 0 {
			conflictMsg = "ส่วนลดค่าเช่า"
		} else if depositDiscountRate > 0 && existing.DepositDiscountRate > 0 {
			conflictMsg = "ส่วนลดค่ามัดจำ"
		} else if penaltyDiscountRate > 0 && existing.PenaltyDiscountRate > 0 {
			conflictMsg = "ส่วนลดค่าปรับ"
		}

		if conflictMsg != "" {
			return fmt.Sprintf("โปรโมชั่นนี้มี%sซ้อนทับกับ %s ในช่วงเวลาและรุ่นรถเดียวกัน", conflictMsg, existing.PromotionCode), nil
		}
	}

	return "", nil
}

// =====================================================
// CreatePromotion
// สร้าง Promotion ใหม่
// =====================================================

func CreatePromotion(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {

		// =========================
		// รับข้อมูลจาก Frontend
		// =========================

		var req dto.CreatePromotionRequest

		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   err.Error(),
			})
			return
		}

		// =========================
		// Validation Promotion
		// =========================

		if validationError := validatePromotionRequest(
			req.EligibilityType,
			req.RentalDiscountRate,
			req.DepositDiscountRate,
			req.PenaltyDiscountRate,
		); validationError != "" {

			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   validationError,
			})
			return
		}

		// =========================
		// แปลงวันที่
		// Format: YYYY-MM-DD
		// =========================

		startDate, err := time.Parse(
			"2006-01-02",
			req.StartDate,
		)

		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "รูปแบบวันที่เริ่มต้นไม่ถูกต้อง กรุณาใช้ YYYY-MM-DD",
			})
			return
		}

		endDate, err := time.Parse(
			"2006-01-02",
			req.EndDate,
		)

		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "รูปแบบวันที่สิ้นสุดไม่ถูกต้อง กรุณาใช้ YYYY-MM-DD",
			})
			return
		}

		// =========================
		// ตรวจสอบช่วงวันที่
		// =========================

		if endDate.Before(startDate) {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "วันที่สิ้นสุดต้องไม่น้อยกว่าวันที่เริ่มต้น",
			})
			return
		}
		// ห้ามสร้างโปรโมชั่นย้อนหลัง
		location, _ := time.LoadLocation("Asia/Bangkok")
		todayString := time.Now().In(location).Format("2006-01-02")
		today, _ := time.Parse("2006-01-02", todayString)
		if startDate.Before(today) {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "วันที่เริ่มต้นโปรโมชั่นต้องไม่เป็นวันที่ผ่านมาแล้ว",
			})
			return
		}
		// =========================
		// ตรวจ Promotion Code ซ้ำ
		// =========================

		var existingPromotion models.Promotion

		err = db.
			Where(
				"promotion_code = ?",
				req.PromotionCode,
			).
			First(&existingPromotion).
			Error

		if err == nil {
			c.JSON(http.StatusConflict, gin.H{
				"success": false,
				"error":   "Promotion Code นี้มีอยู่ในระบบแล้ว",
			})
			return
		}

		if err != gorm.ErrRecordNotFound {
			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถตรวจสอบ Promotion Code ได้",
			})
			return
		}

		// =========================
		// ตรวจสอบ CarModel
		// =========================

		var carModels []models.CarModel

		if !req.ApplyToAllCarModels {

			if len(req.CarModelIDs) == 0 {
				c.JSON(http.StatusBadRequest, gin.H{
					"success": false,
					"error":   "กรุณาเลือกรุ่นรถอย่างน้อย 1 รุ่น",
				})
				return
			}

			if err := db.
				Where(
					"car_model_id IN ?",
					req.CarModelIDs,
				).
				Find(&carModels).
				Error; err != nil {

				c.JSON(http.StatusInternalServerError, gin.H{
					"success": false,
					"error":   "ไม่สามารถค้นหารุ่นรถได้",
				})
				return
			}

			// ตรวจว่าพบครบทุก ID
			if len(carModels) != len(req.CarModelIDs) {
				c.JSON(http.StatusBadRequest, gin.H{
					"success": false,
					"error":   "พบ CarModel บางรายการไม่ถูกต้อง",
				})
				return
			}
		}

		// =========================
		// ตรวจสอบ Conflict ข้ามโปรโมชั่น
		// =========================

		conflictMsg, err := checkPromotionConflict(
			db,
			startDate,
			endDate,
			req.ApplyToAllCarModels,
			req.CarModelIDs,
			req.RentalDiscountRate,
			req.DepositDiscountRate,
			req.PenaltyDiscountRate,
			"", // Create ไม่มี excludePromotionID
		)
		
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถตรวจสอบการซ้อนทับของโปรโมชั่นได้",
			})
			return
		}

		if conflictMsg != "" {
			c.JSON(http.StatusConflict, gin.H{
				"success": false,
				"error":   conflictMsg,
			})
			return
		}

		// =========================
		// Generate Promotion ID
		// PROMO-2026-0001
		// =========================

		var count int64

		year := time.Now().Year()

		if err := db.
			Unscoped().
			Model(&models.Promotion{}).
			Where(
				"EXTRACT(YEAR FROM created_at) = ?",
				year,
			).
			Count(&count).
			Error; err != nil {

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถสร้าง Promotion ID ได้",
			})
			return
		}

		promotionID := fmt.Sprintf(
			"PROMO-%d-%04d",
			year,
			count+1,
		)

		// =========================
		// สร้าง Promotion
		// =========================

		promotion := models.Promotion{
			PromotionID:   promotionID,
			PromotionCode: req.PromotionCode,
			PromotionName: req.PromotionName,

			EligibilityType: req.EligibilityType,

			RentalDiscountRate:  req.RentalDiscountRate,
			DepositDiscountRate: req.DepositDiscountRate,
			PenaltyDiscountRate: req.PenaltyDiscountRate,

			StartDate: startDate,
			EndDate:   endDate,

			ApplyToAllCarModels: req.ApplyToAllCarModels,

			CarModels: carModels,
		}

		// =========================
		// บันทึก Database
		// =========================

		if err := db.
			Create(&promotion).
			Error; err != nil {

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถสร้างโปรโมชั่นได้",
			})
			return
		}

		// =========================
		// Success
		// =========================

		c.JSON(http.StatusCreated, gin.H{
			"success":      true,
			"message":      "สร้างโปรโมชั่นสำเร็จ",
			"promotion_id": promotionID,
			"promotion":    promotion,
		})
	}
}

// =====================================================
// GetAllPromotions
// =====================================================

func GetAllPromotions(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {

		var promotions []models.Promotion

		if err := db.
			Preload("CarModels").
			Order("created_at DESC").
			Find(&promotions).
			Error; err != nil {

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถดึงข้อมูลโปรโมชั่นได้",
			})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"success":    true,
			"promotions": promotions,
		})
	}
}

// =====================================================
// GetPromotionByID
// =====================================================

func GetPromotionByID(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {

		promotionID := c.Param("id")

		var promotion models.Promotion

		if err := db.
			Preload("CarModels").
			Where(
				"promotion_id = ?",
				promotionID,
			).
			First(&promotion).
			Error; err != nil {

			if err == gorm.ErrRecordNotFound {
				c.JSON(http.StatusNotFound, gin.H{
					"success": false,
					"error":   "ไม่พบโปรโมชั่น",
				})
				return
			}

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถดึงข้อมูลโปรโมชั่นได้",
			})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"success":   true,
			"promotion": promotion,
		})
	}
}

// =====================================================
// UpdatePromotion
// =====================================================

func UpdatePromotion(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {

		promotionID := c.Param("id")

		// =========================
		// หา Promotion เดิม
		// =========================

		var promotion models.Promotion

		if err := db.
			Preload("CarModels").
			Where(
				"promotion_id = ?",
				promotionID,
			).
			First(&promotion).
			Error; err != nil {

			if err == gorm.ErrRecordNotFound {
				c.JSON(http.StatusNotFound, gin.H{
					"success": false,
					"error":   "ไม่พบโปรโมชั่น",
				})
				return
			}

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถค้นหาโปรโมชั่นได้",
			})
			return
		}

		// =========================
		// รับข้อมูลใหม่
		// =========================

		var req dto.UpdatePromotionRequest

		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   err.Error(),
			})
			return
		}

		// =========================
		// Validation Promotion
		// =========================

		if validationError := validatePromotionRequest(
			req.EligibilityType,
			req.RentalDiscountRate,
			req.DepositDiscountRate,
			req.PenaltyDiscountRate,
		); validationError != "" {

			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   validationError,
			})
			return
		}

		// =========================
		// แปลงวันที่
		// =========================

		startDate, err := time.Parse(
			"2006-01-02",
			req.StartDate,
		)

		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "รูปแบบวันที่เริ่มต้นไม่ถูกต้อง",
			})
			return
		}

		endDate, err := time.Parse(
			"2006-01-02",
			req.EndDate,
		)

		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "รูปแบบวันที่สิ้นสุดไม่ถูกต้อง",
			})
			return
		}

		if endDate.Before(startDate) {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "วันที่สิ้นสุดต้องไม่น้อยกว่าวันที่เริ่มต้น",
			})
			return
		}

		// =========================
		// ตรวจ Promotion Code ซ้ำ
		// =========================

		var duplicate models.Promotion

		duplicateErr := db.
			Where(
				"promotion_code = ? AND promotion_id <> ?",
				req.PromotionCode,
				promotionID,
			).
			First(&duplicate).
			Error

		if duplicateErr == nil {
			c.JSON(http.StatusConflict, gin.H{
				"success": false,
				"error":   "Promotion Code นี้มีอยู่ในระบบแล้ว",
			})
			return
		}

		if duplicateErr != gorm.ErrRecordNotFound {
			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถตรวจสอบ Promotion Code ได้",
			})
			return
		}

		// =========================
		// ตรวจ CarModels
		// =========================

		var carModels []models.CarModel

		if !req.ApplyToAllCarModels {

			if len(req.CarModelIDs) == 0 {
				c.JSON(http.StatusBadRequest, gin.H{
					"success": false,
					"error":   "กรุณาเลือกรุ่นรถอย่างน้อย 1 รุ่น",
				})
				return
			}

			if err := db.
				Where(
					"car_model_id IN ?",
					req.CarModelIDs,
				).
				Find(&carModels).
				Error; err != nil {

				c.JSON(http.StatusInternalServerError, gin.H{
					"success": false,
					"error":   "ไม่สามารถค้นหารุ่นรถได้",
				})
				return
			}

			if len(carModels) != len(req.CarModelIDs) {
				c.JSON(http.StatusBadRequest, gin.H{
					"success": false,
					"error":   "พบ CarModel บางรายการไม่ถูกต้อง",
				})
				return
			}
		}

		// =========================
		// ตรวจสอบ Conflict ข้ามโปรโมชั่น
		// =========================

		conflictMsg, err := checkPromotionConflict(
			db,
			startDate,
			endDate,
			req.ApplyToAllCarModels,
			req.CarModelIDs,
			req.RentalDiscountRate,
			req.DepositDiscountRate,
			req.PenaltyDiscountRate,
			promotionID,
		)
		
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถตรวจสอบการซ้อนทับของโปรโมชั่นได้",
			})
			return
		}

		if conflictMsg != "" {
			c.JSON(http.StatusConflict, gin.H{
				"success": false,
				"error":   conflictMsg,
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
		// Update Promotion
		// =========================

		promotion.PromotionCode = req.PromotionCode
		promotion.PromotionName = req.PromotionName

		promotion.EligibilityType = req.EligibilityType

		promotion.RentalDiscountRate =
			req.RentalDiscountRate

		promotion.DepositDiscountRate =
			req.DepositDiscountRate

		promotion.PenaltyDiscountRate =
			req.PenaltyDiscountRate

		promotion.StartDate = startDate
		promotion.EndDate = endDate

		promotion.ApplyToAllCarModels =
			req.ApplyToAllCarModels

		if err := tx.
			Save(&promotion).
			Error; err != nil {

			tx.Rollback()

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถแก้ไขโปรโมชั่นได้",
			})
			return
		}

		// =========================
		// Update CarModel Relation
		// =========================

		if req.ApplyToAllCarModels {

			if err := tx.
				Model(&promotion).
				Association("CarModels").
				Clear(); err != nil {

				tx.Rollback()

				c.JSON(http.StatusInternalServerError, gin.H{
					"success": false,
					"error":   "ไม่สามารถอัปเดตรุ่นรถได้",
				})
				return
			}

		} else {

			if err := tx.
				Model(&promotion).
				Association("CarModels").
				Replace(carModels); err != nil {

				tx.Rollback()

				c.JSON(http.StatusInternalServerError, gin.H{
					"success": false,
					"error":   "ไม่สามารถอัปเดตรุ่นรถได้",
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
				"error":   "ไม่สามารถบันทึกการแก้ไขได้",
			})
			return
		}

		// =========================
		// โหลดข้อมูลล่าสุด
		// =========================

		if err := db.
			Preload("CarModels").
			Where(
				"promotion_id = ?",
				promotionID,
			).
			First(&promotion).
			Error; err != nil {

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "แก้ไขสำเร็จ แต่ไม่สามารถโหลดข้อมูลล่าสุดได้",
			})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"success":   true,
			"message":   "แก้ไขโปรโมชั่นสำเร็จ",
			"promotion": promotion,
		})
	}
}

// =====================================================
// DeletePromotion
// =====================================================

func DeletePromotion(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {

		promotionID := c.Param("id")

		var promotion models.Promotion

		if err := db.
			Where(
				"promotion_id = ?",
				promotionID,
			).
			First(&promotion).
			Error; err != nil {

			if err == gorm.ErrRecordNotFound {
				c.JSON(http.StatusNotFound, gin.H{
					"success": false,
					"error":   "ไม่พบโปรโมชั่น",
				})
				return
			}

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถค้นหาโปรโมชั่นได้",
			})
			return
		}

		tx := db.Begin()

		if tx.Error != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถเริ่ม transaction ได้",
			})
			return
		}

		// ล้างความสัมพันธ์ CarModel
		if err := tx.
			Model(&promotion).
			Association("CarModels").
			Clear(); err != nil {

			tx.Rollback()

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถลบความสัมพันธ์กับรุ่นรถได้",
			})
			return
		}

		// Soft Delete
		if err := tx.
			Delete(&promotion).
			Error; err != nil {

			tx.Rollback()

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถลบโปรโมชั่นได้",
			})
			return
		}

		if err := tx.Commit().Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถบันทึกการลบโปรโมชั่นได้",
			})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"message": "ลบโปรโมชั่นสำเร็จ",
		})
	}
}

func ValidatePromotion(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req dto.ValidatePromotionRequest

		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   err.Error(),
			})
			return
		}

		// -------------------------
		// หา Promotion
		// -------------------------

		var promotion models.Promotion

		if err := db.
			Preload("CarModels").
			Where("promotion_code = ?", req.PromotionCode).
			First(&promotion).Error; err != nil {

			if err == gorm.ErrRecordNotFound {
				c.JSON(http.StatusNotFound, gin.H{
					"success": false,
					"error":   "ไม่พบ Promotion Code นี้",
				})
				return
			}

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถตรวจสอบโปรโมชั่นได้",
			})
			return
		}

		// -------------------------
		// ตรวจวันที่
		// -------------------------

		bookingDate, err := time.Parse("2006-01-02", req.BookingDate)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "รูปแบบวันที่ไม่ถูกต้อง",
			})
			return
		}

		if bookingDate.Before(promotion.StartDate) ||
			bookingDate.After(promotion.EndDate) {

			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "โปรโมชั่นนี้ยังไม่เริ่มหรือหมดอายุแล้ว",
			})
			return
		}

		// -------------------------
		// ตรวจ Car Model
		// -------------------------

		if !promotion.ApplyToAllCarModels {
			canUse := false

			for _, car := range promotion.CarModels {
				if car.CarModelID == req.CarModelID {
					canUse = true
					break
				}
			}

			if !canUse {
				c.JSON(http.StatusBadRequest, gin.H{
					"success": false,
					"error":   "รถรุ่นนี้ไม่สามารถใช้โปรโมชั่นนี้ได้",
				})
				return
			}
		}

		// -------------------------
		// ตรวจว่ามี Customer จริงหรือไม่
		// -------------------------

		var customer models.Customer

		if err := db.
			Where("customer_id = ?", req.CustomerID).
			First(&customer).Error; err != nil {

			if err == gorm.ErrRecordNotFound {
				c.JSON(http.StatusNotFound, gin.H{
					"success": false,
					"error":   "ไม่พบข้อมูลลูกค้า",
				})
				return
			}

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถตรวจสอบข้อมูลลูกค้าได้",
			})
			return
		}

		// -------------------------
		// ตรวจว่าเคย Booking หรือยัง
		// -------------------------

		var bookingCount int64

		if err := db.
			Model(&models.Booking{}).
			Where("customer_id = ?", req.CustomerID).
			Count(&bookingCount).Error; err != nil {

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถตรวจสอบประวัติลูกค้าได้",
			})
			return
		}

		isNewCustomer := bookingCount == 0

		// -------------------------
		// ตรวจ Eligibility
		// -------------------------

		switch promotion.EligibilityType {

		case "NEW_CUSTOMER":
			if !isNewCustomer {
				c.JSON(http.StatusBadRequest, gin.H{
					"success": false,
					"error":   "โปรโมชั่นนี้สำหรับลูกค้าใหม่เท่านั้น",
				})
				return
			}

		case "EXISTING_CUSTOMER":
			if isNewCustomer {
				c.JSON(http.StatusBadRequest, gin.H{
					"success": false,
					"error":   "โปรโมชั่นนี้สำหรับลูกค้าเก่าเท่านั้น",
				})
				return
			}

		case "ALL":
			// ใช้ได้ทุกคน
		}

		// -------------------------
		// Success
		// -------------------------

		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"message": "สามารถใช้โปรโมชั่นได้",
			"promotion": promotion,
		})
	}
}

// =====================================================
// GetAvailablePromotions
// ดึง Promotion ที่ลูกค้าสามารถใช้ได้
// =====================================================

func GetAvailablePromotions(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {

		customerID := c.Query("customer_id")
		carModelID := c.Query("car_model_id")
		bookingDateStr := c.Query("booking_date")

		// -------------------------
		// ตรวจ Parameter
		// -------------------------

		if customerID == "" ||
			carModelID == "" ||
			bookingDateStr == "" {

			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "กรุณาระบุ customer_id, car_model_id และ booking_date",
			})
			return
		}

		// -------------------------
		// แปลงวันที่
		// -------------------------

		bookingDate, err := time.Parse(
			"2006-01-02",
			bookingDateStr,
		)

		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "รูปแบบ booking_date ไม่ถูกต้อง",
			})
			return
		}

		// -------------------------
		// ตรวจ Customer
		// -------------------------

		var customer models.Customer

		if err := db.
			Where("customer_id = ?", customerID).
			First(&customer).
			Error; err != nil {

			if err == gorm.ErrRecordNotFound {
				c.JSON(http.StatusNotFound, gin.H{
					"success": false,
					"error":   "ไม่พบข้อมูลลูกค้า",
				})
				return
			}

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถตรวจสอบข้อมูลลูกค้าได้",
			})
			return
		}

		// -------------------------
		// ตรวจว่าเป็นลูกค้าใหม่หรือเก่า
		// -------------------------

		var bookingCount int64

		if err := db.
			Model(&models.Booking{}).
			Where("customer_id = ?", customerID).
			Count(&bookingCount).
			Error; err != nil {

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถตรวจสอบประวัติลูกค้าได้",
			})
			return
		}

		isNewCustomer := bookingCount == 0

		// -------------------------
		// โหลด Promotion ทั้งหมด
		// -------------------------

		var promotions []models.Promotion

		if err := db.
			Preload("CarModels").
			Find(&promotions).
			Error; err != nil {

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถดึงข้อมูลโปรโมชั่นได้",
			})
			return
		}

		// -------------------------
		// คัดเฉพาะ Promotion ที่ใช้ได้
		// -------------------------

		availablePromotions := make(
			[]models.Promotion,
			0,
		)

		for _, promotion := range promotions {

			// 1. ตรวจวันที่
			if bookingDate.Before(promotion.StartDate) ||
				bookingDate.After(promotion.EndDate) {
				continue
			}

			// 2. ตรวจรุ่นรถ
			if !promotion.ApplyToAllCarModels {

				carAllowed := false

				for _, carModel := range promotion.CarModels {
					if carModel.CarModelID == carModelID {
						carAllowed = true
						break
					}
				}

				if !carAllowed {
					continue
				}
			}

			// 3. ตรวจ Eligibility
			switch promotion.EligibilityType {

			case "NEW_CUSTOMER":
				if !isNewCustomer {
					continue
				}

			case "EXISTING_CUSTOMER":
				if isNewCustomer {
					continue
				}

			case "ALL":
				// ใช้ได้ทุกคน

			default:
				continue
			}

			// ผ่านทุกเงื่อนไข
			availablePromotions = append(
				availablePromotions,
				promotion,
			)
		}

		// -------------------------
		// Success
		// -------------------------

		c.JSON(http.StatusOK, gin.H{
			"success":    true,
			"promotions": availablePromotions,
		})
	}
}