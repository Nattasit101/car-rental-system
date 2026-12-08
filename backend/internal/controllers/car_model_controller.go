package controllers

import (
	"errors"
	"fmt"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/SA-1-69/T05/backend/internal/models"
)

type CarModelController struct {
	DB *gorm.DB
}

func NewCarModelController(db *gorm.DB) *CarModelController {
	return &CarModelController{DB: db}
}

// GET /api/v1/car-models
func (ctrl *CarModelController) GetCarModels(c *gin.Context) {
	var carModels []models.CarModel
	if err := ctrl.DB.Find(&carModels).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "failed to fetch car models: "+err.Error())
		return
	}
	c.JSON(http.StatusOK, gin.H{"success": true, "data": carModels})
}

// POST /api/v1/car-models
// Creates a new CarModel row. If car_model_id isn't supplied, one is
// generated automatically (e.g. when adding a car whose model isn't in the
// system yet).
func (ctrl *CarModelController) CreateCarModel(c *gin.Context) {
	var input models.CarModel
	if err := c.ShouldBindJSON(&input); err != nil {
		respondError(c, http.StatusBadRequest, "invalid request body: "+err.Error())
		return
	}

	if input.Brand == "" {
		respondError(c, http.StatusBadRequest, "brand is required")
		return
	}
	if input.ModelName == "" {
		respondError(c, http.StatusBadRequest, "model name is required")
		return
	}
	if input.Capacity == 0 {
		input.Capacity = 4
	}
	if input.CarModelID == "" {
		input.CarModelID = fmt.Sprintf("MOD-%d", time.Now().UnixNano())
	}

	if err := ctrl.DB.Create(&input).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "failed to save car model: "+err.Error())
		return
	}

	c.JSON(http.StatusCreated, gin.H{"success": true, "data": input})
}

// PUT /api/v1/car-models/:id
// :id is the business car_model_id (e.g. "MOD-001"), not the numeric PK.
func (ctrl *CarModelController) UpdateCarModel(c *gin.Context) {
	id := c.Param("id")

	var carModel models.CarModel
	if err := ctrl.DB.First(&carModel, "car_model_id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			respondError(c, http.StatusNotFound, "car model not found")
			return
		}
		respondError(c, http.StatusInternalServerError, "failed to fetch car model: "+err.Error())
		return
	}

	var input models.CarModel
	if err := c.ShouldBindJSON(&input); err != nil {
		respondError(c, http.StatusBadRequest, "invalid request body: "+err.Error())
		return
	}

	if err := ctrl.DB.Model(&carModel).Updates(input).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "failed to update car model: "+err.Error())
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "data": carModel})
}