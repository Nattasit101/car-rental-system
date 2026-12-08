// backend/internal/controllers/rental_contract.go
package controllers

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/SA-1-69/T05/backend/internal/models"
)

type CreateRentalContractInput struct {
	RentalContractID string    `json:"rental_contract_id" binding:"required"`
	ContractDate     time.Time `json:"contract_date" binding:"required"`
	RentalStartDate  time.Time `json:"rental_start_date" binding:"required"`
	RentalEndDate    time.Time `json:"rental_end_date" binding:"required"`
	BaseRentalFee    float64   `json:"base_rental_fee" binding:"required"`
	DepositAmount    float64   `json:"deposit_amount"`
	BookingID        string    `json:"booking_id" binding:"required"`
	CustomerID       string    `json:"customer_id" binding:"required"`
	CarID            string    `json:"car_id" binding:"required"`
}

type UpdateRentalContractInput struct {
	RentalStartDate *time.Time `json:"rental_start_date"`
	RentalEndDate   *time.Time `json:"rental_end_date"`
	BaseRentalFee   *float64   `json:"base_rental_fee"`
	DepositAmount   *float64   `json:"deposit_amount"`
	CarID           *string    `json:"car_id"`
}

type UpdateContractStatusInput struct {
	ContractStatus string `json:"contract_status" binding:"required"`
}

func CreateRentalContract(c *gin.Context) {
	db := c.MustGet("db").(*gorm.DB)

	var input CreateRentalContractInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	tx := db.Begin()

	var booking models.Booking
	if err := tx.Where("booking_id = ?", input.BookingID).First(&booking).Error; err != nil {
		tx.Rollback()
		c.JSON(http.StatusNotFound, gin.H{"error": "ไม่พบข้อมูลรายการจอง"})
		return
	}

	correctCarID := booking.CarID
	if correctCarID == "" {
		correctCarID = input.CarID
	}

	var car models.Car
	if err := tx.Where("car_id = ?", correctCarID).First(&car).Error; err != nil {
		tx.Rollback()
		c.JSON(http.StatusNotFound, gin.H{"error": "ไม่พบข้อมูลรถยนต์ที่ระบุในระบบ"})
		return
	}

	if car.Status != "Available" && car.Status != "Rented" {
		tx.Rollback()
		c.JSON(http.StatusBadRequest, gin.H{"error": "รถยนต์คันนี้ไม่พร้อมใช้งาน"})
		return
	}

	// 📌 ตรวจสอบยอด Deposit จากตาราง Payment (Single Source of Truth)
	var depositPayment models.Payment
	if err := tx.Where("booking_id = ? AND payment_type = ?", input.BookingID, "Deposit").Order("created_at desc").First(&depositPayment).Error; err != nil {
		tx.Rollback()
		c.JSON(http.StatusBadRequest, gin.H{"error": "ไม่พบรายการเงินมัดจำสำหรับการจองนี้"})
		return
	}
	actualDepositAmount := depositPayment.TotalAmount

	// 📌 ตรวจสอบว่ามีสัญญาเช่าของ booking_id นี้อยู่แล้วหรือไม่ เพื่อป้องกัน Duplicate Key
	var existingContract models.RentalContract
	isUpdate := false
	if tx.Where("booking_id = ?", input.BookingID).First(&existingContract).Error == nil {
		isUpdate = true
	}

	var contract models.RentalContract

	if isUpdate {
		// 📌 ถ้ามีอยู่แล้ว ให้อัปเดตข้อมูลสัญญาเดิม
		existingContract.ContractDate = input.ContractDate
		existingContract.RentalStartDate = input.RentalStartDate
		existingContract.RentalEndDate = input.RentalEndDate
		existingContract.BaseRentalFee = input.BaseRentalFee
		existingContract.DepositAmount = actualDepositAmount // ใช้ค่าจาก backend
		existingContract.CarID = correctCarID
		existingContract.CustomerID = input.CustomerID

		if err := tx.Save(&existingContract).Error; err != nil {
			tx.Rollback()
			c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถอัปเดตสัญญาเช่าได้: " + err.Error()})
			return
		}
		contract = existingContract
	} else {
		// 📌 ถ้ายังไม่มี ให้สร้างใหม่ตามปกติ
		contract = models.RentalContract{
			RentalContractID: input.RentalContractID,
			ContractDate:     input.ContractDate,
			RentalStartDate:  input.RentalStartDate,
			RentalEndDate:    input.RentalEndDate,
			BaseRentalFee:    input.BaseRentalFee,
			DepositAmount:    actualDepositAmount, // ใช้ค่าจาก backend
			ContractStatus:   "Active",
			BookingID:        input.BookingID,
			CustomerID:       input.CustomerID,
			CarID:            correctCarID,
		}

		if err := tx.Create(&contract).Error; err != nil {
			tx.Rollback()
			c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถสร้างสัญญาเช่าได้: " + err.Error()})
			return
		}
	}

	// 📌 อัปเดต rental_contract_id ลงในตาราง payments ที่เกี่ยวข้องทั้งหมด
	if err := tx.Model(&models.Payment{}).
		Where("booking_id = ?", input.BookingID).
		Update("rental_contract_id", contract.RentalContractID).Error; err != nil {
	}

	tx.Model(&car).Update("status", "Rented")
	tx.Model(&booking).Update("booking_status", "Confirmed")
	tx.Commit()

	c.JSON(http.StatusOK, gin.H{"message": "บันทึกสัญญาเช่าสำเร็จ", "data": contract})
}

func GetAllRentalContracts(c *gin.Context) {
	db := c.MustGet("db").(*gorm.DB)

	var bookings []models.Booking
	if err := db.
		Preload("Customer.User").
		Preload("Customer.DrivingLicense").
		Preload("Customer").
		Preload("CarModel").
		Preload("Promotion").
		Preload("PickupLocation").
		Preload("ReturnLocation").
		Preload("RentalContract.Car.CarModel").
		Preload("RentalContract.Car").
		Preload("RentalContract.Payments").
		Preload("RentalContract.CarReturn").
		Order("created_at DESC").
		Find(&bookings).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถดึงข้อมูลรายการจองได้"})
		return
	}

	type ContractResponse struct {
		models.Booking
		RentalContract *models.RentalContract `json:"rental_contract,omitempty"`
		AssignedCar    *models.Car            `json:"assigned_car,omitempty"`
	}

	var responseList []ContractResponse

	for _, booking := range bookings {
		var assignedCar *models.Car
		var contractData *models.RentalContract

		// 📌 คำนวณจำนวนวัน
		days := 1
		if !booking.StartDateTime.IsZero() && !booking.EndDateTime.IsZero() {
			duration := booking.EndDateTime.Sub(booking.StartDateTime)
			calculatedDays := int(duration.Hours() / 24)
			if calculatedDays > 0 {
				days = calculatedDays
			}
		}

		// 📌 ค้นหาเรทราคาจาก PricingPolicy ตามช่วงเวลาและหมวดหมู่รถ (Category)
		var carModelCat string
		if booking.CarModel != nil {
			carModelCat = booking.CarModel.Category
		}

		pricePerDay := 2500.0
		var activePolicy models.PricingPolicy
		if carModelCat != "" && !booking.StartDateTime.IsZero() {
			if errPolicy := db.Where("category = ? AND status = 'Active' AND start_date <= ? AND end_date >= ?", carModelCat, booking.StartDateTime, booking.StartDateTime).First(&activePolicy).Error; errPolicy == nil {
				pricePerDay = activePolicy.RentalRate
			}
		}

		if activePolicy.RentalRate == 0 {
			if booking.Car != nil && booking.Car.RentalRatePerDay > 0 {
				pricePerDay = booking.Car.RentalRatePerDay
			}
		}

		calculatedBaseFee := pricePerDay * float64(days)

		// 📌 ดึงค่ามัดจำจากฐานข้อมูล Payment
		calculatedDeposit := 0.0
		var depositPayment models.Payment
		if err := db.Where("booking_id = ? AND payment_type = ?", booking.BookingID, "Deposit").Order("created_at desc").First(&depositPayment).Error; err == nil {
			calculatedDeposit = depositPayment.TotalAmount
		}

		if booking.RentalContract != nil {
			contractData = booking.RentalContract
			assignedCar = booking.RentalContract.Car
			
			if contractData.BaseRentalFee == 0 {
				contractData.BaseRentalFee = calculatedBaseFee
			}
		} else {
			var sampleCar models.Car
			if booking.CarID != "" {
				_ = db.Preload("CarModel").Where("car_id = ?", booking.CarID).First(&sampleCar).Error
			} else if booking.CarModelID != "" {
				_ = db.Preload("CarModel").Where("car_model_id = ?", booking.CarModelID).First(&sampleCar).Error
			}
			assignedCar = &sampleCar

			contractData = &models.RentalContract{
				RentalContractID: "",
				ContractDate:     booking.BookingDate,
				RentalStartDate:  booking.StartDateTime,
				RentalEndDate:    booking.EndDateTime,
				BaseRentalFee:    calculatedBaseFee,
				DepositAmount:    calculatedDeposit,
				ContractStatus:   "Pending",
				BookingID:        booking.BookingID,
				CustomerID:       booking.CustomerID,
				Customer:         booking.Customer,
				CarID:            sampleCar.CarID,
				Car:              &sampleCar,
			}
		}

		responseList = append(responseList, ContractResponse{
			Booking:        booking,
			RentalContract: contractData,
			AssignedCar:    assignedCar,
		})
	}

	c.JSON(http.StatusOK, gin.H{"data": responseList})
}

func GetRentalContractByID(c *gin.Context) {
	db := c.MustGet("db").(*gorm.DB)
	id := c.Param("id")

	var contract models.RentalContract
	err := db.
		Preload("Customer.User").
		Preload("Customer.DrivingLicense").
		Preload("Customer").
		Preload("Booking.ReturnLocation").
		Preload("Booking.Promotion").
		Preload("Booking.CarModel").
		Preload("Booking").
		Preload("Payments").
		Preload("CarReturn").
		Where("rental_contract_id = ? OR booking_id = ?", id, id).
		First(&contract).Error

	if err == nil {
		var payments []models.Payment
		db.Where("booking_id = ? OR rental_contract_id = ?", contract.BookingID, contract.RentalContractID).Find(&payments)

		var bookingInfo models.Booking
		if db.Preload("CarModel").Where("booking_id = ?", contract.BookingID).First(&bookingInfo).Error == nil {
			var correctCar models.Car
			if bookingInfo.CarID != "" {
				_ = db.Preload("CarModel").Where("car_id = ?", bookingInfo.CarID).First(&correctCar).Error
				contract.CarID = bookingInfo.CarID
			}
			contract.Car = &correctCar

			// 📌 ตรวจสอบ Pricing Policy ใหม่เพื่ออัปเดตเรทในหน้า Create Contract ทันที
			if bookingInfo.CarModel != nil && !bookingInfo.StartDateTime.IsZero() {
				var activePolicy models.PricingPolicy
				if errPolicy := db.Where("category = ? AND status = 'Active' AND start_date <= ? AND end_date >= ?", bookingInfo.CarModel.Category, bookingInfo.StartDateTime, bookingInfo.StartDateTime).First(&activePolicy).Error; errPolicy == nil {
					days := int(bookingInfo.EndDateTime.Sub(bookingInfo.StartDateTime).Hours() / 24)
					if days < 1 { days = 1 }
					contract.BaseRentalFee = activePolicy.RentalRate * float64(days)
				}
			}
		}

		c.JSON(http.StatusOK, gin.H{
			"data":     contract,
			"payments": payments,
		})
		return
	}

	var booking models.Booking
	if err := db.
		Preload("Customer.User").
		Preload("Customer").
		Preload("CarModel").
		Preload("Promotion").
		Preload("PickupLocation").
		Preload("ReturnLocation").
		Where("booking_id = ?", id).
		First(&booking).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "ไม่พบข้อมูล"})
		return
	}

	days := int(booking.EndDateTime.Sub(booking.StartDateTime).Hours() / 24)
	if days < 1 { days = 1 }
	
	pricePerDay := 2500.0
	if booking.CarModel != nil && !booking.StartDateTime.IsZero() {
		var activePolicy models.PricingPolicy
		if errPolicy := db.Where("category = ? AND status = 'Active' AND start_date <= ? AND end_date >= ?", booking.CarModel.Category, booking.StartDateTime, booking.StartDateTime).First(&activePolicy).Error; errPolicy == nil {
			pricePerDay = activePolicy.RentalRate
		}
	}

	var payments []models.Payment
	db.Where("booking_id = ? OR rental_contract_id = ?", booking.BookingID, booking.BookingID).Find(&payments)

	var targetCar models.Car
	if booking.CarID != "" {
		_ = db.Preload("CarModel").Where("car_id = ?", booking.CarID).First(&targetCar).Error
	} else if booking.CarModelID != "" {
		_ = db.Preload("CarModel").Where("car_model_id = ?", booking.CarModelID).First(&targetCar).Error
	}

	c.JSON(http.StatusOK, gin.H{
		"data":                booking,
		"car":                 targetCar,
		"payments":            payments,
		"calculated_rate":     pricePerDay,
		"calculated_base_fee": pricePerDay * float64(days),
	})
}

func UpdateRentalContract(c *gin.Context) {
	db := c.MustGet("db").(*gorm.DB)
	contractID := c.Param("id")

	var input UpdateRentalContractInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var contract models.RentalContract
	if err := db.Where("rental_contract_id = ?", contractID).First(&contract).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "ไม่พบข้อมูลสัญญาเช่า"})
		return
	}

	updates := map[string]interface{}{}
	if input.RentalStartDate != nil {
		updates["rental_start_date"] = *input.RentalStartDate
	}
	if input.RentalEndDate != nil {
		updates["rental_end_date"] = *input.RentalEndDate
	}
	if input.BaseRentalFee != nil {
		updates["base_rental_fee"] = *input.BaseRentalFee
	}
	if input.DepositAmount != nil {
		updates["deposit_amount"] = *input.DepositAmount
	}
	if input.CarID != nil {
		updates["car_id"] = *input.CarID
	}

	if err := db.Model(&contract).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถอัปเดตสัญญาเช่าได้: " + err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "อัปเดตสัญญาเช่าสำเร็จ", "data": contract})
}

func UpdateContractStatus(c *gin.Context) {
	db := c.MustGet("db").(*gorm.DB)
	contractID := c.Param("id")

	var input UpdateContractStatusInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": input.ContractStatus})
		return
	}

	var contract models.RentalContract
	if err := db.Where("rental_contract_id = ?", contractID).First(&contract).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "ไม่พบสัญญาเช่า"})
		return
	}

	contract.ContractStatus = input.ContractStatus
	db.Save(&contract)

	c.JSON(http.StatusOK, gin.H{"message": "อัปเดตสถานะสำเร็จ", "data": contract})
}

func GetAllBookings(c *gin.Context) {
	db := c.MustGet("db").(*gorm.DB)
	var bookings []models.Booking
	db.Preload("Customer.User").Preload("CarModel").Preload("RentalContract.Car").Find(&bookings)
	c.JSON(http.StatusOK, gin.H{"data": bookings})
}