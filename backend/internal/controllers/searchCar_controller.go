package controllers

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// สร้าง Struct สำหรับรับผลลัพธ์จาก Database ส่งไปให้ React
type SearchBookingResponse struct {
	CarID           string     `json:"carID"`
	LicensePlate    string     `json:"licensePlate"`
	BookingNo       string     `json:"bookingNo"`
	CustomerName    string     `json:"customerName"`
	Phone           string     `json:"phone"`
	RentalStartDate *time.Time `json:"rentalStartDate"`
}

// ฟังก์ชันค้นหาข้อมูล
func SearchBookingInfo(c *gin.Context) {

	// 1. ดึง db จาก Context
	dbObj, exists := c.Get("db")
	if !exists {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Database connection error",
		})
		return
	}

	db := dbObj.(*gorm.DB)

	// 2. รับค่าคำค้นหาจาก ?q=...
	query := c.Query("q")

	if query == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "กรุณากรอกคำค้นหา",
		})
		return
	}

	var result SearchBookingResponse

	// 3. Query ข้อมูลรถ + สัญญา + ลูกค้า
	err := db.Table("cars").
		Select(`
			cars.car_id as car_id,
			cars.license_plate,
			rental_contracts.rental_contract_id as booking_no,
			(users.first_name || ' ' || users.last_name) as customer_name,
			users.phone_number as phone,
			rental_contracts.rental_start_date as rental_start_date
		`).
		Joins(`
			LEFT JOIN rental_contracts
			ON cars.car_id = rental_contracts.car_id
		`).
		Joins(`
			LEFT JOIN customers
			ON customers.customer_id = rental_contracts.customer_id
		`).
		Joins(`
			LEFT JOIN users
			ON users.user_id = customers.user_id
		`).
		Where(`
			cars.license_plate LIKE ?
			OR rental_contracts.rental_contract_id LIKE ?
			OR users.first_name LIKE ?
			OR users.last_name LIKE ?
		`,
			"%"+query+"%",
			"%"+query+"%",
			"%"+query+"%",
			"%"+query+"%",
		).
		Order("rental_contracts.created_at DESC").
		Limit(1).
		Scan(&result).Error

	// 4. ถ้า SQL Error
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "SQL Error: " + err.Error(),
		})
		return
	}

	// 5. ถ้าไม่พบข้อมูล
	if result.LicensePlate == "" {
		c.JSON(http.StatusNotFound, gin.H{
			"error": "ไม่พบข้อมูลรถคันนี้",
		})
		return
	}

	// 6. ส่งข้อมูลกลับ Frontend
	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    result,
	})
}
