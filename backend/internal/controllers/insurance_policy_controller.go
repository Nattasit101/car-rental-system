package controllers

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/SA-1-69/T05/backend/internal/models"
)

type InsurancePolicyController struct {
	DB *gorm.DB
}

func NewInsurancePolicyController(db *gorm.DB) *InsurancePolicyController {
	return &InsurancePolicyController{DB: db}
}

// GET /api/v1/insurance-policies
// GET /api/v1/insurance-policies?car_id=CAR-101
func (ctrl *InsurancePolicyController) GetInsurancePolicies(c *gin.Context) {
	var policies []models.InsurancePolicy

	query := ctrl.DB.Model(&models.InsurancePolicy{})
	if carID := c.Query("car_id"); carID != "" {
		query = query.Where("car_id = ?", carID)
	}

	if err := query.Find(&policies).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "failed to fetch insurance policies: "+err.Error())
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "data": policies})
}

// GET /api/v1/insurance-policies/:id
// :id is the numeric primary key (gorm.Model.ID).
func (ctrl *InsurancePolicyController) GetInsurancePolicyByID(c *gin.Context) {
	id := c.Param("id")

	var policy models.InsurancePolicy
	if err := ctrl.DB.First(&policy, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			respondError(c, http.StatusNotFound, "insurance policy not found")
			return
		}
		respondError(c, http.StatusInternalServerError, "failed to fetch insurance policy: "+err.Error())
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "data": policy})
}

// POST /api/v1/insurance-policies
func (ctrl *InsurancePolicyController) CreateInsurancePolicy(c *gin.Context) {
	var input models.InsurancePolicy
	if err := c.ShouldBindJSON(&input); err != nil {
		respondError(c, http.StatusBadRequest, "invalid request body: "+err.Error())
		return
	}

	if input.CarID == "" {
		respondError(c, http.StatusBadRequest, "car_id is required")
		return
	}
	if input.PolicyNo == "" {
		respondError(c, http.StatusBadRequest, "policy_no is required")
		return
	}
	if input.InsuranceCompany == "" {
		respondError(c, http.StatusBadRequest, "insurance_company is required")
		return
	}

	// car_id references cars.car_id — make sure that car actually exists.
	var car models.Car
	if err := ctrl.DB.First(&car, "car_id = ?", input.CarID).Error; err != nil {
		respondError(c, http.StatusBadRequest, "ไม่พบรถยนต์ที่ตรงกับ car_id นี้")
		return
	}

	// CarID has a uniqueIndex — one car can only have one active policy row.
	var existing models.InsurancePolicy
	if err := ctrl.DB.First(&existing, "car_id = ?", input.CarID).Error; err == nil {
		respondError(c, http.StatusConflict, "รถคันนี้มีข้อมูลกรมธรรม์ประกันภัยอยู่แล้ว กรุณาใช้การแก้ไขแทน")
		return
	}

	if err := ctrl.DB.Create(&input).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "failed to save insurance policy: "+err.Error())
		return
	}

	c.JSON(http.StatusCreated, gin.H{"success": true, "data": input})
}

// PUT /api/v1/insurance-policies/:id
// :id is the numeric primary key (gorm.Model.ID).
func (ctrl *InsurancePolicyController) UpdateInsurancePolicy(c *gin.Context) {
	id := c.Param("id")

	var policy models.InsurancePolicy
	if err := ctrl.DB.First(&policy, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			respondError(c, http.StatusNotFound, "insurance policy not found")
			return
		}
		respondError(c, http.StatusInternalServerError, "failed to fetch insurance policy: "+err.Error())
		return
	}

	var input models.InsurancePolicy
	if err := c.ShouldBindJSON(&input); err != nil {
		respondError(c, http.StatusBadRequest, "invalid request body: "+err.Error())
		return
	}

	if err := ctrl.DB.Model(&policy).Updates(input).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "failed to update insurance policy: "+err.Error())
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "data": policy})
}

// DELETE /api/v1/insurance-policies/:id
func (ctrl *InsurancePolicyController) DeleteInsurancePolicy(c *gin.Context) {
	id := c.Param("id")

	if err := ctrl.DB.Unscoped().Delete(&models.InsurancePolicy{}, "id = ?", id).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "failed to delete insurance policy: "+err.Error())
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true})
}