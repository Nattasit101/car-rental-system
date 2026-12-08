package controllers

import (
	"fmt"
	"net/http"
	"path/filepath"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/SA-1-69/T05/backend/internal/models"
	"github.com/SA-1-69/T05/backend/internal/utils"
)

func CreateOrUpdateDrivingLicense(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		customerID := c.PostForm("customer_id")
		licenseCategory := c.PostForm("license_category") // 📌 รับค่าประเภทหลัก (thai หรือ international)
		licenseNumber := c.PostForm("license_number")
		licenseType := c.PostForm("license_type")       // รับค่าระยะเวลา เช่น ส่วนบุคคล (5 ปี)
		fullName := c.PostForm("full_name_on_license")
		issueDateStr := c.PostForm("issue_date")
		expiryDateStr := c.PostForm("expiry_date")

		if licenseNumber == "" || customerID == "" {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "กรุณากรอกเลขที่ใบขับขี่และรหัสลูกค้าให้ครบถ้วน",
			})
			return
		}

		if licenseCategory == "" {
			licenseCategory = "thai" // ค่าเริ่มต้นเผื่อไม่ได้ส่งมา
		}

		fileHeader, err := c.FormFile("license_file")
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "กรุณาแนบไฟล์รูปใบขับขี่",
			})
			return
		}

		ext := filepath.Ext(fileHeader.Filename)
		fileHeader.Filename = fmt.Sprintf("%s%s", licenseNumber, ext)

		documentPath, err := utils.UploadToSupabase(fileHeader, "driving_licenses")
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถอัปโหลดรูปภาพไปยัง Supabase ได้: " + err.Error(),
			})
			return
		}

		issueDate, err1 := time.Parse("2006-01-02", issueDateStr)
		expiryDate, err2 := time.Parse("2006-01-02", expiryDateStr)
		if err1 != nil || err2 != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "รูปแบบวันที่ไม่ถูกต้อง (ต้องเป็น YYYY-MM-DD)",
			})
			return
		}

		var existingLicense models.DrivingLicense
		result := db.Where("customer_id = ?", customerID).First(&existingLicense)

		drivingLicense := models.DrivingLicense{
			CustomerID:        customerID,
			LicenseCategory:   licenseCategory, // 📌 บันทึกประเภทหลักลงฐานข้อมูล
			LicenseNumber:     licenseNumber,
			LicenseType:       licenseType,
			FullNameOnLicense: fullName,
			IssueDate:         issueDate,
			ExpiryDate:        expiryDate,
			DocumentFilePath:  documentPath,
		}

		if result.RowsAffected > 0 {
			drivingLicense.Model = existingLicense.Model
			if err := db.Model(&existingLicense).Updates(drivingLicense).Error; err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{
					"success": false,
					"error":   "ไม่สามารถอัปเดตข้อมูลใบขับขี่ได้: " + err.Error(),
				})
				return
			}
		} else {
			if err := db.Create(&drivingLicense).Error; err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{
					"success": false,
					"error":   "ไม่สามารถบันทึกข้อมูลใบขับขี่ลงฐานข้อมูลได้: " + err.Error(),
				})
				return
			}
		}

		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"message": "บันทึกข้อมูลใบขับขี่สำเร็จ",
			"data":    drivingLicense,
		})
	}
}

// 📌 ฟังก์ชันสำหรับดึงข้อมูลใบขับขี่ตาม customer_id สำหรับหน้าสร้างสัญญา
func GetDrivingLicenseByCustomerID(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		customerID := c.Param("customer_id")

		var license models.DrivingLicense
		if err := db.Where("customer_id = ?", customerID).First(&license).Error; err != nil {
			if err == gorm.ErrRecordNotFound {
				c.JSON(http.StatusNotFound, gin.H{
					"success": false,
					"error":   "ไม่พบข้อมูลใบขับขี่ของลูกค้านี้",
				})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถดึงข้อมูลใบขับขี่ได้",
			})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"data":    license,
		})
	}
}