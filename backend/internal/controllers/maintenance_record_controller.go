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

type MaintenanceRecordController struct {
	DB *gorm.DB
}

func NewMaintenanceRecordController(db *gorm.DB) *MaintenanceRecordController {
	return &MaintenanceRecordController{DB: db}
}

type createMaintenanceRecordInput struct {
	CarID                   string `json:"car_id"`
	StaffID                 string `json:"staff_id"`
	EngineOilStatus         string `json:"engine_oil_status"`
	EngineOilReason         string `json:"engine_oil_reason"`
	BrakePadsStatus         string `json:"brake_pads_status"`
	BrakePadsReason         string `json:"brake_pads_reason"`
	ElectricalSystemStatus  string `json:"electrical_system_status"`
	ElectricalSystemReason  string `json:"electrical_system_reason"`
	TirePressureStatus      string `json:"tire_pressure_status"`
	TirePressureReason      string `json:"tire_pressure_reason"`
	FinalStatus             string `json:"final_status"`

	// รายการตรวจเพิ่มเติม — ไม่มีผลต่อ car status ยกเว้น ReadinessStatus
	CleanlinessStatus string  `json:"cleanliness_status"`
	FuelLevelStatus   string  `json:"fuel_level_status"`
	MileageValue      float64 `json:"mileage_value"`
	ReadinessStatus   string  `json:"readiness_status"`
	ReadinessReason   string  `json:"readiness_reason"`
}

// POST /api/v1/maintenance-records
// Records one inspection pass from CarSettingsPage. staff_id is optional
// for now — no auth wiring yet to know which staff member is logged in,
// so it's left blank rather than blocking the save.
func (ctrl *MaintenanceRecordController) CreateMaintenanceRecord(c *gin.Context) {
	var input createMaintenanceRecordInput
	if err := c.ShouldBindJSON(&input); err != nil {
		respondError(c, http.StatusBadRequest, "invalid request body: "+err.Error())
		return
	}

	if input.CarID == "" {
		respondError(c, http.StatusBadRequest, "car_id is required")
		return
	}
	if input.FinalStatus == "" {
		input.FinalStatus = "Available"
	}

	// A rented car can't have its condition changed until it's back —
	// mirrors the same check CarController.UpdateCar makes.
	var car models.Car
	if err := ctrl.DB.Where("car_id = ?", input.CarID).First(&car).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			respondError(c, http.StatusNotFound, "car not found")
			return
		}
		respondError(c, http.StatusInternalServerError, "failed to fetch car: "+err.Error())
		return
	}
	if car.Status == "Rented" {
		respondError(c, http.StatusForbidden, "ไม่สามารถบันทึกสภาพรถที่มีสถานะ Rented ได้")
		return
	}

	// One inspection row per car — find the existing one (if any) and
	// overwrite it instead of piling up a new row every save.
	var record models.MaintenanceRecord
	isNew := false
	if err := ctrl.DB.Where("car_id = ?", input.CarID).First(&record).Error; err != nil {
		if !errors.Is(err, gorm.ErrRecordNotFound) {
			respondError(c, http.StatusInternalServerError, "failed to check existing maintenance record: "+err.Error())
			return
		}
		isNew = true
		record.InspectionID = fmt.Sprintf("INS-%d", time.Now().UnixNano())
		record.CarID = input.CarID
	}

	record.EngineOilStatus = input.EngineOilStatus
	record.EngineOilReason = input.EngineOilReason
	record.BrakePadsStatus = input.BrakePadsStatus
	record.BrakePadsReason = input.BrakePadsReason
	record.ElectricalSystemStatus = input.ElectricalSystemStatus
	record.ElectricalSystemReason = input.ElectricalSystemReason
	record.TirePressureStatus = input.TirePressureStatus
	record.TirePressureReason = input.TirePressureReason
	record.FinalStatus = input.FinalStatus

	record.CleanlinessStatus = input.CleanlinessStatus
	record.FuelLevelStatus = input.FuelLevelStatus
	record.MileageValue = input.MileageValue
	record.ReadinessStatus = input.ReadinessStatus
	record.ReadinessReason = input.ReadinessReason

	if isNew {
		if err := ctrl.DB.Create(&record).Error; err != nil {
			respondError(c, http.StatusInternalServerError, "failed to save maintenance record: "+err.Error())
			return
		}
		c.JSON(http.StatusCreated, gin.H{"success": true, "data": record})
		return
	}

	if err := ctrl.DB.Save(&record).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "failed to update maintenance record: "+err.Error())
		return
	}
	c.JSON(http.StatusOK, gin.H{"success": true, "data": record})
}

// GET /api/v1/maintenance-records?car_id=CAR-001
// Optional, but handy for later if you want to show inspection history.
func (ctrl *MaintenanceRecordController) GetMaintenanceRecords(c *gin.Context) {
	var records []models.MaintenanceRecord
	query := ctrl.DB.Order("created_at DESC")

	if carID := c.Query("car_id"); carID != "" {
		query = query.Where("car_id = ?", carID)
	}

	if err := query.Find(&records).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "failed to fetch maintenance records: "+err.Error())
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "data": records})
}