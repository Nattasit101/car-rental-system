// backend/internal/controllers/payment_controller.go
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

type UpdatePaymentInput struct {
	PaymentType   string  `json:"payment_type"`
	PaymentStatus string  `json:"payment_status"`
	PaymentMethod string  `json:"payment_method"`
	TotalAmount   float64 `json:"total_amount"`

	// =========================
	// Refund Information
	// =========================
	RefundAccountName    string `json:"refund_account_name"`
	RefundAccountNumber  string `json:"refund_account_number"`
	RefundBankName       string `json:"refund_bank_name"`
	RefundTransactionRef string `json:"refund_transaction_ref"`
}

func UpdateContractPayment(c *gin.Context) {
	db := c.MustGet("db").(*gorm.DB)
	id := c.Param("id") // รับ ID เข้ามา (ไม่ว่าจะเป็น BK-... หรือ RC-...)

	var input UpdatePaymentInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	cleanPaymentType := strings.TrimSpace(input.PaymentType)

	var targetBookingID string
	var targetContractID string

	// 📌 ตรวจสอบว่า ID ที่ส่งมาเป็น Booking หรือ Contract แล้วแกะรอยหาอีกฝั่งให้อัตโนมัติ
	if strings.HasPrefix(id, "BK-") {
		targetBookingID = id

		var foundContract models.RentalContract
		if db.Where("booking_id = ?", id).First(&foundContract).Error == nil {
			targetContractID = foundContract.RentalContractID
		}
	} else {
		targetContractID = id

		var foundContract models.RentalContract
		if db.Where("rental_contract_id = ?", id).First(&foundContract).Error == nil {
			targetBookingID = foundContract.BookingID
		}
	}

	var payment models.Payment

	// 📌 ค้นหาเรคคอร์ดที่ตรงกับ BookingID และ PaymentType ที่กำลังทำรายการอยู่
	query := db.Model(&models.Payment{})

	if targetBookingID != "" {
		query = query.Where(
			"booking_id = ? AND LOWER(payment_type) = LOWER(?)",
			targetBookingID,
			cleanPaymentType,
		)
	} else if targetContractID != "" {
		query = query.Where(
			"(rental_contract_id = ? OR booking_id = ?) AND LOWER(payment_type) = LOWER(?)",
			targetContractID,
			targetContractID,
			cleanPaymentType,
		)
	} else {
		query = query.Where(
			"(rental_contract_id = ? OR booking_id = ?) AND LOWER(payment_type) = LOWER(?)",
			id,
			id,
			cleanPaymentType,
		)
	}

	pendingQuery := query.
		Session(&gorm.Session{}).
		Where("LOWER(payment_status) = ?", "pending")

	err := pendingQuery.First(&payment).Error

	if err != nil {
		err = query.
			Order("payment_date_time DESC").
			First(&payment).Error
	}

	// ใช้ Transaction เพื่อความปลอดภัยในการบันทึกการชำระเงินและอัปเดตสถานะสัญญา
	tx := db.Begin()

	if tx.Error != nil {
		c.JSON(
			http.StatusInternalServerError,
			gin.H{"error": "ไม่สามารถเริ่ม Transaction ได้"},
		)
		return
	}

	if err != nil {

		// 📌 ถ้ายังไม่มีเรคคอร์ดใดๆ เลย ให้สร้างใหม่ (Create)
		payment = models.Payment{
			PaymentID:       fmt.Sprintf("PM-%d", time.Now().UnixNano()),
			PaymentType:     cleanPaymentType,
			PaymentStatus:   input.PaymentStatus,
			PaymentMethod:   input.PaymentMethod,
			TotalAmount:     input.TotalAmount,
			PaymentDateTime: time.Now(),
		}

		if targetBookingID != "" {
			payment.BookingID = &targetBookingID
		}

		if targetContractID != "" {
			payment.RentalContractID = &targetContractID
		}

		if errCreate := tx.Create(&payment).Error; errCreate != nil {
			tx.Rollback()

			c.JSON(
				http.StatusInternalServerError,
				gin.H{
					"error": "ไม่สามารถบันทึกข้อมูลการชำระเงินได้: " +
						errCreate.Error(),
				},
			)
			return
		}

	} else {

		// 📌 ถ้ามีอยู่แล้วให้อัปเดตข้อมูลในเรคคอร์ดนั้นทันที
		payment.PaymentType = cleanPaymentType
		payment.PaymentStatus = input.PaymentStatus
		payment.PaymentMethod = input.PaymentMethod
		payment.TotalAmount = input.TotalAmount
		payment.PaymentDateTime = time.Now()

		if targetBookingID != "" {
			payment.BookingID = &targetBookingID
		}

		if targetContractID != "" {
			payment.RentalContractID = &targetContractID
		}

		if errSave := tx.Save(&payment).Error; errSave != nil {
			tx.Rollback()

			c.JSON(
				http.StatusInternalServerError,
				gin.H{
					"error": "ไม่สามารถอัปเดตข้อมูลการชำระเงินได้: " +
						errSave.Error(),
				},
			)
			return
		}
	}

	// =====================================================
	// REFUND
	// เมื่อคืนเงินจริงสำเร็จ
	// =====================================================
	if strings.EqualFold(cleanPaymentType, "Refund") &&
		strings.EqualFold(input.PaymentStatus, "Refunded") {

		// =================================================
		// 1. บันทึกข้อมูลบัญชีลง bank_transfer_payments
		// เฉพาะกรณี Bank Transfer
		// =================================================
		if strings.EqualFold(input.PaymentMethod, "Refund-BankTransfer") ||
			strings.EqualFold(input.PaymentMethod, "Refund-PromptPay") {

			var bankTransfer models.BankTransferPayment

			errBank := tx.
				Where(
					"payment_id = ?",
					payment.PaymentID,
				).
				First(&bankTransfer).
				Error

			if errBank != nil {

				// ยังไม่มีข้อมูล Bank Transfer -> สร้างใหม่
				bankTransfer = models.BankTransferPayment{
					PaymentID:        payment.PaymentID,
					TransactionRefNo: input.RefundTransactionRef,
					AccountName:      input.RefundAccountName,
					AccountNumber:    input.RefundAccountNumber,
					BankName:         input.RefundBankName,

					// Refund ไม่มี Slip
					SlipImagePath: "",

					// พนักงานเป็นผู้ยืนยันการคืนเงิน
					IsSlipVerified: true,
				}

				if errCreate :=
					tx.Create(&bankTransfer).Error; errCreate != nil {

					tx.Rollback()

					c.JSON(
						http.StatusInternalServerError,
						gin.H{
							"error": "ไม่สามารถบันทึกข้อมูลบัญชีคืนเงินได้: " +
								errCreate.Error(),
						},
					)

					return
				}

			} else {

				// มีข้อมูลอยู่แล้ว -> อัปเดต
				bankTransfer.TransactionRefNo =
					input.RefundTransactionRef

				bankTransfer.AccountName =
					input.RefundAccountName

				bankTransfer.AccountNumber =
					input.RefundAccountNumber

				bankTransfer.BankName =
					input.RefundBankName

				bankTransfer.IsSlipVerified = true

				if errSave :=
					tx.Save(&bankTransfer).Error; errSave != nil {

					tx.Rollback()

					c.JSON(
						http.StatusInternalServerError,
						gin.H{
							"error": "ไม่สามารถอัปเดตข้อมูลบัญชีคืนเงินได้: " +
								errSave.Error(),
						},
					)

					return
				}
			}
		}

		// =================================================
		// 2. เปลี่ยนสถานะคำร้อง
		// Approved -> Completed
		// =================================================
		if targetBookingID != "" {

			errRequest := tx.
				Table("change_or_cancellation_requests").
				Where(
					"booking_id = ?",
					targetBookingID,
				).
				Where(
					"LOWER(request_type) IN ?",
					[]string{
						"cancel",
						"cancellation",
					},
				).
				Where(
					"LOWER(approval_status) = ?",
					"approved",
				).
				Update(
					"approval_status",
					"Completed",
				).
				Error

			if errRequest != nil {
				tx.Rollback()

				c.JSON(
					http.StatusInternalServerError,
					gin.H{
						"error": "ไม่สามารถเปลี่ยนสถานะคำร้องเป็น Completed ได้: " +
							errRequest.Error(),
					},
				)

				return
			}
		}
	}

	// =====================================================
	// 📌 เพิ่มเงื่อนไข: หากเป็นการชำระเงินมัดจำ (Deposit) สำเร็จ
	// ให้อัปเดตตาราง payments เป็น Paid และ bookings เป็น Confirmed
	// =====================================================
	// 📌 เปลี่ยนสถานะเมื่อชำระเงินมัดจำ (Deposit) สำเร็จ เป็น "Paid Deposit" เพื่อไม่ให้ไปทับกับสถานะตอนออกสัญญา
	if strings.EqualFold(cleanPaymentType, "Deposit") && (strings.EqualFold(input.PaymentStatus, "Paid") || strings.EqualFold(input.PaymentStatus, "Success")) {
		_ = tx.Model(&models.Payment{}).
			Where("payment_id = ?", payment.PaymentID).
			Update("payment_status", "Paid").Error

		if targetBookingID != "" {
			_ = tx.Model(&models.Booking{}).
				Where("booking_id = ?", targetBookingID).
				Update("booking_status", "Paid Deposit").Error // 📌 ใช้สถานะเฉพาะนี้แทน Confirmed
		}
	}

	// =====================================================
	// 📌 เพิ่มเงื่อนไข: หากเป็นการชำระเงินขากลับ (Return) สำเร็จ
	// ให้อัปเดตสถานะสัญญาเช่าเป็น COMPLETE
	// =====================================================
	if strings.EqualFold(cleanPaymentType, "Return") && (strings.EqualFold(input.PaymentStatus, "Paid") || strings.EqualFold(input.PaymentStatus, "Success")) {

		contractQuery :=
			tx.Model(&models.RentalContract{})

		if targetContractID != "" {
			contractQuery =
				contractQuery.Where(
					"rental_contract_id = ?",
					targetContractID,
				)
		} else if targetBookingID != "" {
			contractQuery =
				contractQuery.Where(
					"booking_id = ?",
					targetBookingID,
				)
		}

		_ = contractQuery.
			Update(
				"contract_status",
				"COMPLETE",
			).
			Error

		if targetBookingID != "" {
			_ = tx.
				Model(&models.Booking{}).
				Where(
					"booking_id = ?",
					targetBookingID,
				).
				Update(
					"booking_status",
					"COMPLETED",
				).
				Error
		}
	}

	// =====================================================
	// COMMIT TRANSACTION
	// =====================================================
	if errCommit := tx.Commit().Error; errCommit != nil {

		c.JSON(
			http.StatusInternalServerError,
			gin.H{
				"error": "ไม่สามารถบันทึกข้อมูลลงฐานข้อมูลได้",
			},
		)

		return
	}

	c.JSON(
		http.StatusOK,
		gin.H{
			"message": "อัปเดตสถานะการชำระเงินสำเร็จ",
			"data":    payment,
		},
	)
}

func GetPaymentHistory(c *gin.Context) {
	db := c.MustGet("db").(*gorm.DB)

	var payments []models.Payment

	if err := db.
		Preload("Booking").
		Preload("Booking.Promotion").
		Preload("Booking.Car").
		Preload("Booking.Car.CarModel").
		Preload("Booking.Customer").
		Preload("Booking.Customer.User").
		Preload("RentalContract").
		Order("payment_date_time DESC").
		Find(&payments).
		Error; err != nil {

		c.JSON(
			http.StatusInternalServerError,
			gin.H{
				"error": "ไม่สามารถดึงข้อมูลประวัติการชำระเงินได้",
			},
		)

		return
	}

	c.JSON(
		http.StatusOK,
		gin.H{
			"data": payments,
		},
	)
}