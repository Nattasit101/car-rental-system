package controllers

import (
	"fmt"
	"net/http"

	"github.com/SA-1-69/T05/backend/internal/models"
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// CreateFineWaiver บันทึกคำร้องขอลดหย่อนค่าปรับ
func CreateFineWaiver(c *gin.Context) {
	db := c.MustGet("db").(*gorm.DB)

	var waiver models.FineWaiverRequest

	if err := c.ShouldBindJSON(&waiver); err != nil {
		fmt.Println("Bind JSON Error:", err.Error())
		c.JSON(http.StatusBadRequest, gin.H{"error": "ข้อมูลไม่ถูกต้อง: " + err.Error()})
		return
	}

	// ถ้า CalculationID เป็นค่าว่าง ให้จัดการตามความเหมาะสม (ในกรณีที่เป็น string ปกติ)
	if waiver.CalculationID == "" {
		// สามารถใส่ค่าเริ่มต้นหรือปล่อยไว้ตามโครงสร้างได้เลย
	}

	waiver.RequestStatus = "Pending"

	if err := db.Create(&waiver).Error; err != nil {
		fmt.Println("Database Create Error:", err.Error())
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database Error: " + err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "ส่งคำร้องขอลดหย่อนค่าปรับสำเร็จ",
		"data":    waiver,
	})
}