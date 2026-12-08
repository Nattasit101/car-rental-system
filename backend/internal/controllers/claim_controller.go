package controllers

import (
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/SA-1-69/T05/backend/internal/models"
)

// =====================================================
// Request DTO
// =====================================================

type SaveClaimReviewRequest struct {
	AccidentID     string `json:"accident_id" binding:"required"`
	PolicyNo       string `json:"policy_no"`
	Status         string `json:"status" binding:"required"`
	DocumentStatus string `json:"document_status"`
	ReviewResult   string `json:"review_result"`
	Remark         string `json:"remark"`
}

// =====================================================
// allowedTransitions กำหนด status ปลายทางที่อนุญาต
// =====================================================

var allowedTransitions = map[string]map[string]bool{
	"PENDING": {
		"REVIEWING": true,
		"SUBMITTED": true,
	},
	"REVIEWING": {
		"REVIEWING": true,
		"SUBMITTED": true,
	},
	"SUBMITTED": {
		"SUBMITTED": true,
		"APPROVED":  true,
		"REJECTED":  true,
	},
	"APPROVED": {
		"APPROVED": true,
	},
	"REJECTED": {
		"REJECTED": true,
	},
}

// validDocumentStatuses ค่าที่อนุญาตสำหรับ document_status
var validDocumentStatuses = map[string]bool{
	"":           true,
	"COMPLETE":   true,
	"INCOMPLETE": true,
}

// validReviewResults ค่าที่อนุญาตสำหรับ review_result
var validReviewResults = map[string]bool{
	"":                    true,
	"ELIGIBLE":            true,
	"DOCUMENT_INCOMPLETE": true,
	"POLICY_EXPIRED":      true,
	"NOT_COVERED":         true,
}

// =====================================================
// SaveClaimReview
//
// ถ้ายังไม่มี Claim ของ Accident นี้ -> CREATE (เปลี่ยน PENDING -> REVIEWING)
// ถ้ามี Claim แล้ว                -> UPDATE พร้อม enforce transition
// =====================================================

func SaveClaimReview(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {

		// =========================
		// 1. รับข้อมูลจาก Frontend
		// =========================

		var req SaveClaimReviewRequest

		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   err.Error(),
			})
			return
		}

		// =========================
		// 2. ตรวจสอบ Status
		// =========================

		validStatuses := map[string]bool{
			"PENDING":   true,
			"REVIEWING": true,
			"SUBMITTED": true,
			"APPROVED":  true,
			"REJECTED":  true,
		}

		if !validStatuses[req.Status] {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "สถานะการเคลมไม่ถูกต้อง",
			})
			return
		}

		// =========================
		// 3. ตรวจสอบ DocumentStatus
		// =========================

		if !validDocumentStatuses[req.DocumentStatus] {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "สถานะเอกสารไม่ถูกต้อง (ต้องเป็น COMPLETE หรือ INCOMPLETE)",
			})
			return
		}

		if req.DocumentStatus == "INCOMPLETE" && strings.TrimSpace(req.Remark) == "" {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "กรุณาระบุเหตุผลเมื่อเอกสารไม่ครบถ้วน",
			})
			return
		}

		// =========================
		// 4. ตรวจสอบ ReviewResult
		// =========================

		if !validReviewResults[req.ReviewResult] {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "ผลการตรวจสอบไม่ถูกต้อง",
			})
			return
		}

		// =========================
		// 5. ตรวจสอบ Accident
		// =========================

		var incident models.IncidentReport

		if err := db.
			Where("accident_id = ?", req.AccidentID).
			First(&incident).Error; err != nil {

			if err == gorm.ErrRecordNotFound {
				c.JSON(http.StatusNotFound, gin.H{
					"success": false,
					"error":   "ไม่พบข้อมูลอุบัติเหตุ",
				})
				return
			}

			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถตรวจสอบข้อมูลอุบัติเหตุได้",
			})
			return
		}

		// =========================
		// 6. ถ้าจะ SUBMITTED ต้องตรวจ coverage และ document จริงจาก DB
		//    (ไม่เชื่อ frontend อย่างเดียว)
		// =========================

		if req.Status == "SUBMITTED" {
			// 6a. ตรวจ coverage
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

			if policyErr != nil {
				// หาว่า policy หมดอายุ หรือไม่มีเลย
				var anyPolicy models.InsurancePolicy
				anyErr := db.Where("car_id = ?", incident.CarID).First(&anyPolicy).Error
				reason := "NOT_COVERED"
				if anyErr == nil {
					reason = "POLICY_EXPIRED"
				}
				c.JSON(http.StatusBadRequest, gin.H{
					"success":         false,
					"error":           "ไม่สามารถยื่นเคลมได้เนื่องจากกรมธรรม์ไม่คุ้มครอง ณ วันเกิดเหตุ",
					"coverage_reason": reason,
				})
				return
			}

			// 6b. ตรวจ document_status
			if req.DocumentStatus != "COMPLETE" {
				c.JSON(http.StatusBadRequest, gin.H{
					"success": false,
					"error":   "ไม่สามารถยื่นเคลมได้เนื่องจากเอกสารไม่ครบถ้วน กรุณาเลือกสถานะเอกสารเป็น 'เอกสารครบถ้วน'",
				})
				return
			}

			// 6c. Force review_result = ELIGIBLE
			req.ReviewResult = "ELIGIBLE"
		}

		// =========================
		// 7. หา Claim เดิม
		// =========================

		var claim models.Claim

		err := db.
			Where("accident_id = ?", req.AccidentID).
			Order("created_at DESC").
			First(&claim).Error

		// =========================
		// 8. ถ้ายังไม่มี Claim -> สร้างใหม่
		// =========================

		if err == gorm.ErrRecordNotFound {

			// Claim ใหม่: PENDING -> REVIEWING หรือ SUBMITTED
			targetStatus := req.Status
			if targetStatus == "PENDING" {
				targetStatus = "REVIEWING"
			}

			if !allowedTransitions["PENDING"][targetStatus] {
				c.JSON(http.StatusBadRequest, gin.H{
					"success": false,
					"error":   fmt.Sprintf("ไม่สามารถเปลี่ยนสถานะจาก PENDING เป็น %s ได้", targetStatus),
				})
				return
			}

			var count int64
			year := time.Now().Year()

			if err := db.
				Model(&models.Claim{}).
				Where("EXTRACT(YEAR FROM created_at) = ?", year).
				Count(&count).Error; err != nil {

				c.JSON(http.StatusInternalServerError, gin.H{
					"success": false,
					"error":   "ไม่สามารถสร้างหมายเลขเคลมได้",
				})
				return
			}

			claimID := fmt.Sprintf(
				"CLM-%d-%04d",
				year,
				count+1,
			)

			claim = models.Claim{
				ClaimID:        claimID,
				AccidentID:     req.AccidentID,
				ClaimDate:      time.Now(),
				Status:         targetStatus,
				PolicyNo:       req.PolicyNo,
				DocumentStatus: req.DocumentStatus,
				ReviewResult:   req.ReviewResult,
				Remark:         req.Remark,
			}

			if err := db.Create(&claim).Error; err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{
					"success": false,
					"error":   "ไม่สามารถสร้างข้อมูลการเคลมได้",
				})
				return
			}

			c.JSON(http.StatusCreated, gin.H{
				"success": true,
				"message": "บันทึกการตรวจสอบสำเร็จ",
				"data":    claim,
			})

			return
		}

		// =========================
		// SQL Error อื่น
		// =========================

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถตรวจสอบข้อมูลการเคลมได้",
			})
			return
		}

		// =========================
		// 9. ถ้ามี Claim แล้ว -> ตรวจ Transition แล้ว UPDATE
		// =========================

		currentStatus := claim.Status
		targetStatus := req.Status

		allowedForCurrent, exists := allowedTransitions[currentStatus]
		if !exists || !allowedForCurrent[targetStatus] {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   fmt.Sprintf("ไม่สามารถเปลี่ยนสถานะจาก %s เป็น %s ได้", currentStatus, targetStatus),
			})
			return
		}

		// อัปเดต fields
		claim.Status = targetStatus
		claim.Remark = req.Remark

		if req.DocumentStatus != "" {
			claim.DocumentStatus = req.DocumentStatus
		}

		if req.ReviewResult != "" {
			claim.ReviewResult = req.ReviewResult
		}

		if req.PolicyNo != "" {
			claim.PolicyNo = req.PolicyNo
		}

		if err := db.Save(&claim).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถอัปเดตข้อมูลการเคลมได้",
			})
			return
		}

		// =========================
		// 10. Success
		// =========================

		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"message": "อัปเดตผลการตรวจสอบสำเร็จ",
			"data":    claim,
		})
	}
}
