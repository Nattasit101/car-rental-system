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
// GetAllPricingPolicies
// =====================================================

func GetAllPricingPolicies(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {

		var policies []models.PricingPolicy

		if err := db.
			Order("created_at DESC").
			Find(&policies).
			Error; err != nil {

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถดึงข้อมูลนโยบายราคาได้",
			})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"success":  true,
			"policies": policies,
		})
	}
}

// =====================================================
// GetPricingPolicyByID
// =====================================================

func GetPricingPolicyByID(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {

		policyID := c.Param("id")

		var policy models.PricingPolicy

		if err := db.
			Where("policy_id = ?", policyID).
			First(&policy).
			Error; err != nil {

			if err == gorm.ErrRecordNotFound {
				c.JSON(http.StatusNotFound, gin.H{
					"success": false,
					"error":   "ไม่พบนโยบายราคา",
				})
				return
			}

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถดึงข้อมูลนโยบายราคาได้",
			})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"policy":  policy,
		})
	}
}

// =====================================================
// CreatePricingPolicy
// =====================================================

func CreatePricingPolicy(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {

		// =========================
		// รับข้อมูลจาก Frontend
		// =========================

		var req dto.CreatePricingPolicyRequest

		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   err.Error(),
			})
			return
		}

		// =========================
		// Validation
		// =========================

		if req.RentalRate <= 0 {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "ราคาเช่าต้องมากกว่า 0",
			})
			return
		}

		if req.DepositRate < 0 || req.DepositRate > 100 {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "อัตราค่ามัดจำต้องอยู่ระหว่าง 0 ถึง 100 เปอร์เซ็นต์",
			})
			return
		}

		// =========================
		// แปลงวันที่
		// Format: YYYY-MM-DD
		// =========================

		startDate, err := time.Parse("2006-01-02", req.StartDate)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "รูปแบบวันที่เริ่มต้นไม่ถูกต้อง กรุณาใช้ YYYY-MM-DD",
			})
			return
		}

		endDate, err := time.Parse("2006-01-02", req.EndDate)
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

		// =========================
		// ตรวจสอบ Category มีอยู่จริงใน car_models
		// =========================

		var categoryCount int64

		if err := db.Model(&models.CarModel{}).
			Where("category = ?", req.Category).
			Count(&categoryCount).Error; err != nil {

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถตรวจสอบประเภทรถได้",
			})
			return
		}

		if categoryCount == 0 {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "ไม่พบประเภทรถที่เลือก",
			})
			return
		}

		// =========================
		// ตรวจ Overlap สำหรับ Category เดียวกัน
		// =========================

		if overlapErr := checkPricingPolicyOverlap(db, req.Category, startDate, endDate, ""); overlapErr != "" {
			c.JSON(http.StatusConflict, gin.H{
				"success": false,
				"error":   overlapErr,
			})
			return
		}

		// =========================
		// ตรวจสอบ Status
		// =========================

		status := req.Status
		if status != "Active" && status != "Inactive" {
			status = "Active"
		}

		// =========================
		// Generate Policy ID
		// PRICE-2026-0001
		// =========================

		var count int64
		year := time.Now().Year()

		if err := db.
			Unscoped().
			Model(&models.PricingPolicy{}).
			Where("EXTRACT(YEAR FROM created_at) = ?", year).
			Count(&count).
			Error; err != nil {

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถสร้าง Policy ID ได้",
			})
			return
		}

		policyID := fmt.Sprintf("PRICE-%d-%04d", year, count+1)

		// =========================
		// สร้าง PricingPolicy
		// =========================

		policy := models.PricingPolicy{
			PolicyID:    policyID,
			PolicyName:  req.PolicyName,
			Category:    req.Category,
			RentalRate:  req.RentalRate,
			DepositRate: req.DepositRate,
			StartDate:   startDate,
			EndDate:     endDate,
			Status:      status,
			Note:        req.Note,
			ManagerID:   req.ManagerID,
			LastUpdated: time.Now(),
		}

		if err := db.Create(&policy).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถสร้างนโยบายราคาได้",
			})
			return
		}

		// โหลดข้อมูลล่าสุด
		db.Where("policy_id = ?", policyID).First(&policy)

		c.JSON(http.StatusCreated, gin.H{
			"success":   true,
			"message":   "สร้างนโยบายราคาสำเร็จ",
			"policy_id": policyID,
			"policy":    policy,
		})
	}
}

// =====================================================
// UpdatePricingPolicy
// =====================================================

func UpdatePricingPolicy(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {

		policyID := c.Param("id")

		// =========================
		// หา PricingPolicy เดิม
		// =========================

		var policy models.PricingPolicy

		if err := db.
			Where("policy_id = ?", policyID).
			First(&policy).
			Error; err != nil {

			if err == gorm.ErrRecordNotFound {
				c.JSON(http.StatusNotFound, gin.H{
					"success": false,
					"error":   "ไม่พบนโยบายราคา",
				})
				return
			}

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถค้นหานโยบายราคาได้",
			})
			return
		}

		// =========================
		// รับข้อมูลใหม่
		// =========================

		var req dto.UpdatePricingPolicyRequest

		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   err.Error(),
			})
			return
		}

		// =========================
		// Validation
		// =========================

		if req.RentalRate <= 0 {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "ราคาเช่าต้องมากกว่า 0",
			})
			return
		}

		if req.DepositRate < 0 || req.DepositRate > 100 {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "อัตราค่ามัดจำต้องอยู่ระหว่าง 0 ถึง 100 เปอร์เซ็นต์",
			})
			return
		}

		// =========================
		// แปลงวันที่
		// =========================

		startDate, err := time.Parse("2006-01-02", req.StartDate)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "รูปแบบวันที่เริ่มต้นไม่ถูกต้อง",
			})
			return
		}

		endDate, err := time.Parse("2006-01-02", req.EndDate)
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
		// ตรวจสอบ Category มีอยู่จริงใน car_models
		// =========================

		var categoryCount int64
		if err := db.Model(&models.CarModel{}).
			Where("category = ?", req.Category).
			Count(&categoryCount).Error; err != nil {

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถตรวจสอบประเภทรถได้",
			})
			return
		}

		if categoryCount == 0 {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "ไม่พบประเภทรถที่เลือก",
			})
			return
		}

		// =========================
		// ตรวจ Overlap (ไม่นับตัวเอง)
		// =========================

		if overlapErr := checkPricingPolicyOverlap(db, req.Category, startDate, endDate, policyID); overlapErr != "" {
			c.JSON(http.StatusConflict, gin.H{
				"success": false,
				"error":   overlapErr,
			})
			return
		}

		// =========================
		// ตรวจสอบ Status
		// =========================

		status := req.Status
		if status != "Active" && status != "Inactive" {
			status = policy.Status
		}

		// =========================
		// Update
		// =========================

		policy.PolicyName = req.PolicyName
		policy.Category = req.Category
		policy.RentalRate = req.RentalRate
		policy.DepositRate = req.DepositRate
		policy.StartDate = startDate
		policy.EndDate = endDate
		policy.Status = status
		policy.Note = req.Note
		policy.ManagerID = req.ManagerID
		policy.LastUpdated = time.Now()

		if err := db.Save(&policy).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถแก้ไขนโยบายราคาได้",
			})
			return
		}

		// โหลดข้อมูลล่าสุด
		db.Where("policy_id = ?", policyID).First(&policy)

		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"message": "แก้ไขนโยบายราคาสำเร็จ",
			"policy":  policy,
		})
	}
}

// =====================================================
// DeletePricingPolicy
// =====================================================

func DeletePricingPolicy(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {

		policyID := c.Param("id")

		var policy models.PricingPolicy

		if err := db.
			Where("policy_id = ?", policyID).
			First(&policy).
			Error; err != nil {

			if err == gorm.ErrRecordNotFound {
				c.JSON(http.StatusNotFound, gin.H{
					"success": false,
					"error":   "ไม่พบนโยบายราคา",
				})
				return
			}

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถค้นหานโยบายราคาได้",
			})
			return
		}

		if err := db.Delete(&policy).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถลบนโยบายราคาได้",
			})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"message": "ลบนโยบายราคาสำเร็จ",
		})
	}
}

// =====================================================
// checkPricingPolicyOverlap
// ตรวจสอบว่ามี policy ของ Category เดียวกัน
// ที่ช่วงเวลาซ้อนทับกันหรือไม่
// excludePolicyID ใช้ตอน Update เพื่อไม่นับตัวเอง
// =====================================================

func checkPricingPolicyOverlap(
	db *gorm.DB,
	category string,
	newStart time.Time,
	newEnd time.Time,
	excludePolicyID string,
) string {

	var count int64

	query := db.Model(&models.PricingPolicy{}).
		Where(
			"category = ? AND start_date <= ? AND end_date >= ?",
			category,
			newEnd,
			newStart,
		)

	if excludePolicyID != "" {
		query = query.Where("policy_id != ?", excludePolicyID)
	}

	if err := query.Count(&count).Error; err != nil {
		return "ไม่สามารถตรวจสอบการซ้อนทับของช่วงเวลาได้"
	}

	if count > 0 {
		return "มีนโยบายราคาของประเภทรถนี้ในช่วงเวลาดังกล่าวแล้ว"
	}

	return ""
}