package controllers

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/SA-1-69/T05/backend/internal/models"
	"github.com/SA-1-69/T05/backend/internal/dto"
)

func GetCustomerByUserID(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		userID := c.Param("user_id")

		var customer models.Customer

		if err := db.
			Where("user_id = ?", userID).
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
				"error":   "ไม่สามารถดึงข้อมูลลูกค้าได้",
			})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"customer": customer,
		})
	}
}

func UpdateCustomerInfo(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		customerID := c.Param("customer_id")

		var req dto.UpdateCustomerInfoRequest

		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "ข้อมูลไม่ถูกต้อง",
			})
			return
		}

		var customer models.Customer

		if err := db.
			Where("customer_id = ?", customerID).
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
				"error":   "ไม่สามารถค้นหาข้อมูลลูกค้าได้",
			})
			return
		}

		customer.NationalID = &req.NationalID
		customer.DriverLicenseNo = &req.DriverLicenseNo
		driverLicenseExp, err := time.Parse(
			"2006-01-02",
			req.DriverLicenseExp,
		)

		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"error":   "รูปแบบวันหมดอายุใบขับขี่ไม่ถูกต้อง",
			})
			return
		}

		customer.DriverLicenseExp = &driverLicenseExp

		if err := db.Save(&customer).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "ไม่สามารถบันทึกข้อมูลลูกค้าได้",
			})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"success":  true,
			"message":  "บันทึกข้อมูลลูกค้าสำเร็จ",
			"customer": customer,
		})
	}
}