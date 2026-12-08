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

type CreateBookingRequestInput struct {
	BookingID       string     `json:"booking_id" binding:"required"`
	RequestType     string     `json:"request_type" binding:"required"` // Change หรือ Cancel
	RequestReason   string     `json:"request_reason" binding:"required"`
	ReqNewStartDate *time.Time `json:"req_new_start_date"`
	ReqNewEndDate   *time.Time `json:"req_new_end_date"`
	FileName        string     `json:"file_name"`
	FilePath        string     `json:"file_path"`
}

type ProcessApprovalInput struct {
	Decision       string  `json:"decision" binding:"required"` // Approved หรือ Rejected
	DecisionReason string  `json:"decision_reason"`
	RefundAmount   float64 `json:"refund_amount"`
	ManagerID      string  `json:"manager_id"`
}

// GET /api/booking-requests - ดึงคำร้องทั้งหมด
func GetAllBookingRequests(c *gin.Context) {
	db := c.MustGet("db").(*gorm.DB)
	var requests []models.ChangeOrCancellationRequest

	if err := db.Preload("Booking.Customer.User").
		Preload("Booking.CarModel").
		Preload("Booking.RentalContract.Car.CarModel").
		Preload("Booking.PickupLocation").
		Preload("Booking.ReturnLocation").
		Preload("SupportingDocuments").
		Preload("ApprovalResult").
		Order("request_date DESC").
		Find(&requests).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถดึงข้อมูลคำร้องได้: " + err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": requests})
}

// POST /api/booking-requests - ยื่นคำร้องใหม่
func CreateBookingRequest(c *gin.Context) {
	db := c.MustGet("db").(*gorm.DB)
	var input CreateBookingRequestInput

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	reqID := fmt.Sprintf("REQ-2026-%d", time.Now().UnixNano()/1e6)

	newReq := models.ChangeOrCancellationRequest{
		RequestID:       reqID,
		BookingID:       input.BookingID,
		RequestType:     input.RequestType,
		RequestReason:   input.RequestReason,
		ReqNewStartDate: input.ReqNewStartDate,
		ReqNewEndDate:   input.ReqNewEndDate,
		RequestDate:     time.Now(),
		ApprovalStatus:  "Pending",
	}

	tx := db.Begin()
	if err := tx.Create(&newReq).Error; err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถบันทึกคำร้องได้: " + err.Error()})
		return
	}

	if strings.EqualFold(input.RequestType, "Cancel") || strings.EqualFold(input.RequestType, "Cancellation") {
		tx.Model(&models.RentalContract{}).Where("booking_id = ?", input.BookingID).Update("contract_status", "มีคำร้องรอพิจารณา")
		tx.Model(&models.Booking{}).Where("booking_id = ?", input.BookingID).Update("booking_status", "CANCEL_PENDING")
	}

	if input.FileName != "" {
		doc := models.SupportingDocument{
			DocumentID:      fmt.Sprintf("DOC-%d", time.Now().UnixNano()/1e6),
			RequestID:       reqID,
			FileName:        input.FileName,
			FilePath:        input.FilePath,
			UploadTimestamp: time.Now(),
		}
		if err := tx.Create(&doc).Error; err != nil {
			tx.Rollback()
			c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถบันทึกเอกสารแนบได้"})
			return
		}
	}

	tx.Commit()
	c.JSON(http.StatusCreated, gin.H{"message": "ยื่นคำร้องเรียบร้อยแล้ว", "data": newReq})
}

// GET /api/v1/bookings/check-availability
func CheckAvailability(c *gin.Context) {
	db := c.MustGet("db").(*gorm.DB)

	start := c.Query("start")
	end := c.Query("end")
	carID := c.Query("car_id")

	if carID != "" && carID != "undefined" {
		var count int64
		db.Table("bookings").
			Where("car_id = ? AND status IN (?, ?) AND ((start_date_time <= ? AND end_date_time >= ?) OR (start_date_time <= ? AND end_date_time >= ?))",
				carID, "Confirmed", "Rented", end, start, start, end).
			Count(&count)

		if count > 0 {
			c.JSON(http.StatusOK, gin.H{"success": true, "is_available": false})
			return
		}
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "is_available": true})
}

// PATCH /api/booking-requests/:id/approval - บันทึกผลการพิจารณาอนุมัติ/ปฏิเสธ
func ProcessBookingApproval(c *gin.Context) {
	db := c.MustGet("db").(*gorm.DB)
	requestID := c.Param("id")

	var input ProcessApprovalInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var req models.ChangeOrCancellationRequest
	if err := db.Preload("Booking").Where("request_id = ?", requestID).First(&req).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "ไม่พบข้อมูลคำร้อง"})
		return
	}

	tx := db.Begin()

	// 1. อัปเดตสถานะคำร้อง
	if err := tx.Model(&req).Update("approval_status", input.Decision).Error; err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Update request status failed: " + err.Error()})
		return
	}

	managerID := input.ManagerID
	if managerID == "" {
		managerID = "EMP-MGR-001"
	}

	// 2. บันทึกหรืออัปเดตตาราง approval_results
	var existingApproval models.ApprovalResult
	if err := tx.Where("request_id = ?", requestID).First(&existingApproval).Error; err == nil {
		existingApproval.Decision = input.Decision
		existingApproval.DecisionReason = input.DecisionReason
		existingApproval.ApprovalDate = time.Now()
		existingApproval.RefundAmount = input.RefundAmount
		existingApproval.ManagerID = managerID

		if err := tx.Save(&existingApproval).Error; err != nil {
			tx.Rollback()
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Save approval result failed: " + err.Error()})
			return
		}
	} else {
		newApproval := models.ApprovalResult{
			ApprovalID:     fmt.Sprintf("APV-%d", time.Now().UnixNano()/1e6),
			RequestID:      requestID,
			Decision:       input.Decision,
			DecisionReason: input.DecisionReason,
			ApprovalDate:   time.Now(),
			RefundAmount:   input.RefundAmount,
			ManagerID:      managerID,
		}
		if err := tx.Create(&newApproval).Error; err != nil {
			tx.Rollback()
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Create approval result failed: " + err.Error()})
			return
		}
	}

	// 3. จัดการอัปเดตข้อมูลการจองและรถยนต์ (กรณีอนุมัติ)
	if input.Decision == "Approved" {
		reqType := strings.ToLower(req.RequestType)

		if strings.Contains(reqType, "cancel") || strings.Contains(reqType, "ยกเลิก") {
			if err := tx.Model(&models.Booking{}).Where("booking_id = ?", req.BookingID).Update("booking_status", "Cancelled").Error; err != nil {
				tx.Rollback()
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Update booking status failed: " + err.Error()})
				return
			}
			if err := tx.Model(&models.RentalContract{}).Where("booking_id = ?", req.BookingID).Update("contract_status", "Cancelled").Error; err != nil {
				tx.Rollback()
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Update contract status failed: " + err.Error()})
				return
			}

			var bookingInfo models.Booking
			if tx.Where("booking_id = ?", req.BookingID).First(&bookingInfo).Error == nil && bookingInfo.CarID != "" {
				tx.Model(&models.Car{}).Where("car_id = ?", bookingInfo.CarID).Update("status", "Available")
			}
		} else if strings.Contains(reqType, "changecar") || strings.Contains(reqType, "เปลี่ยนรถ") {
			var currentBooking models.Booking
			if err := tx.Where("booking_id = ?", req.BookingID).First(&currentBooking).Error; err == nil {
				oldCarID := currentBooking.CarID

				var newCarID string
				reasonClean := strings.TrimSpace(req.RequestReason)
				if strings.Contains(reasonClean, "ขอเปลี่ยนไปใช้รถรหัส:") {
					subParts := strings.Split(reasonClean, "ขอเปลี่ยนไปใช้รถรหัส:")
					if len(subParts) > 1 {
						token := strings.Split(subParts[1], "|")[0]
						token = strings.Split(token, "(")[0]
						newCarID = strings.TrimSpace(token)
					}
				}

				if newCarID == "" {
					words := strings.Fields(reasonClean)
					for _, w := range words {
						if strings.HasPrefix(strings.ToUpper(w), "CAR-") {
							newCarID = strings.Trim(w, ",.|()")
							break
						}
					}
				}

				if newCarID != "" {
					var newCar models.Car
					if err := tx.Where("car_id = ?", newCarID).First(&newCar).Error; err == nil {
						resolvedCarID := newCar.CarID
						if resolvedCarID == "" {
							resolvedCarID = newCarID
						}

						ratePerDay := 2500.0
						if newCar.RentalRatePerDay > 0 {
							ratePerDay = newCar.RentalRatePerDay
						}

						rentalDays := 1.0
						if !currentBooking.StartDateTime.IsZero() && !currentBooking.EndDateTime.IsZero() {
							rentalDays = float64(currentBooking.EndDateTime.Sub(currentBooking.StartDateTime).Hours() / 24)
							if rentalDays < 1 {
								rentalDays = 1
							}
						}

						newTotalAmount := ratePerDay * rentalDays

						// 📌 อัปเดตเฉพาะฟิลด์ที่มีจริงในโมเดล models.Booking
						if err := tx.Model(&models.Booking{}).Where("booking_id = ?", req.BookingID).Updates(map[string]interface{}{
							"car_id":              resolvedCarID,
							"car_model_id":        newCar.CarModelID,
							"rental_rate":         ratePerDay,
							"rental_days":         int(rentalDays),
							"total_amount":        newTotalAmount,
							"final_rental_amount": newTotalAmount,
						}).Error; err != nil {
							tx.Rollback()
							c.JSON(http.StatusInternalServerError, gin.H{"error": "Update booking car and pricing failed: " + err.Error()})
							return
						}

						// อัปเดต car_id ในตาราง rental_contracts ด้วย
						tx.Model(&models.RentalContract{}).Where("booking_id = ?", req.BookingID).Update("car_id", resolvedCarID)

						// ปรับสถานะรถคันใหม่เป็น Rented
						tx.Model(&models.Car{}).Where("car_id = ?", resolvedCarID).Update("status", "Rented")
					} else {
						tx.Rollback()
						c.JSON(http.StatusInternalServerError, gin.H{"error": "New car not found: " + err.Error()})
						return
					}
				}

				// คืนสถานะรถคันเดิมเป็น Available
				if oldCarID != "" {
					tx.Model(&models.Car{}).Where("car_id = ?", oldCarID).Update("status", "Available")
				}
			}
		}
	} else if input.Decision == "Rejected" {
		tx.Model(&models.Booking{}).Where("booking_id = ?", req.BookingID).Update("booking_status", "Deposit Unpaid")
		tx.Model(&models.RentalContract{}).Where("booking_id = ?", req.BookingID).Update("contract_status", "Active")
	}

	if err := tx.Commit().Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Commit failed: " + err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "บันทึกผลการพิจารณาเรียบร้อยแล้ว"})
}