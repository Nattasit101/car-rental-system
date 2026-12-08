package controllers

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/SA-1-69/T05/backend/internal/models"
)

// mapFuelLevelToThai แปลงค่าระดับน้ำมันเป็นภาษาไทยก่อนลงฐานข้อมูล
func mapFuelLevelToThai(level string) string {
	switch level {
	case "Full", "FULL", "full":
		return "เต็มถัง"
	case "3/4":
		return "3/4 ถัง"
	case "1/2", "Half", "half":
		return "1/2 ถัง"
	case "1/4":
		return "1/4 ถัง"
	case "Empty", "EMPTY", "empty":
		return "เกือบหมด / ถังว่าง"
	default:
		return level
	}
}

// CreateCarReturn บันทึกข้อมูลการคืนรถและอัปโหลดรูปภาพ 4 มุม พร้อมบันทึกตารางคำนวณค่าปรับ
func CreateCarReturn(c *gin.Context) {
	db := c.MustGet("db").(*gorm.DB)

	// 1. รับค่าแบบ PostForm แทน JSON เพื่อรองรับ FormData จาก Frontend
	returnID := c.PostForm("return_id")
	rentalContractID := c.PostForm("rental_contract_id")
	returnDateTimeStr := c.PostForm("return_date_time")
	actualOdometerStr := c.PostForm("actual_odometer")
	fuelLevelRaw := c.PostForm("fuel_level")
	returnLocation := c.PostForm("return_location")
	note := c.PostForm("note")
	carStatusUpdate := c.PostForm("car_status_update")

	// แปลงระดับน้ำมันเป็นภาษาไทย (เช่น Full -> เต็มถัง)
	fuelLevel := mapFuelLevelToThai(fuelLevelRaw)

	// รับค่าค่าปรับเพิ่มเติมที่คำนวณมาจากหน้าบ้าน (ถ้ามีส่งมา)
	var lateFee, fuelFeeVal, damageFee, totalAdditionalFee float64
	fmt.Sscanf(c.PostForm("late_fee"), "%f", &lateFee)
	fmt.Sscanf(c.PostForm("fuel_fee"), "%f", &fuelFeeVal)
	fmt.Sscanf(c.PostForm("damage_fee"), "%f", &damageFee)
	fmt.Sscanf(c.PostForm("total_additional_fee"), "%f", &totalAdditionalFee)

	// แปลงชนิดข้อมูล Date/Time และ Odometer
	returnDateTime, err := time.Parse(time.RFC3339, returnDateTimeStr)
	if err != nil {
		returnDateTime = time.Now()
	}

	var actualOdometer int
	fmt.Sscanf(actualOdometerStr, "%d", &actualOdometer)

	// แปลง JSON String ของ custom_fees ที่แนบมากับ FormData (ถ้ามี)
	var customFees []struct {
		Name  string  `json:"name"`
		Price float64 `json:"price"`
	}
	if customFeesStr := c.PostForm("custom_fees"); customFeesStr != "" {
		json.Unmarshal([]byte(customFeesStr), &customFees)
		for _, fee := range customFees {
			damageFee += fee.Price
		}
	}

	if totalAdditionalFee == 0 {
		totalAdditionalFee = lateFee + fuelFeeVal + damageFee
	}

	// 2. จัดการรับไฟล์รูปภาพ 4 มุม และอัปโหลดขึ้น Supabase Storage
	sides := []string{"front", "back", "left", "right"}
	imageURLs := make(map[string]string)

	// Read Supabase config from environment — never hardcode secrets in source.
	// NOTE: if a service-role key was ever committed/shared, rotate it in the
	// Supabase dashboard immediately; it bypasses all Row Level Security.
	supabaseURL := os.Getenv("SUPABASE_URL")
	supabaseKey := os.Getenv("SUPABASE_SECRET_KEY")
	supabaseBucket := os.Getenv("SUPABASE_BUCKET")
	if supabaseBucket == "" {
		supabaseBucket = "car-rental"
	}
	if supabaseURL == "" || supabaseKey == "" {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่ได้ตั้งค่า SUPABASE_URL/SUPABASE_SECRET_KEY ในระบบ"})
		return
	}

	// Server-side check: all 4 angles are required, even though the frontend
	// already validates this — a client-side check alone can be bypassed.
	for _, side := range sides {
		if _, _, err := c.Request.FormFile(side); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("กรุณาอัปโหลดรูปภาพด้าน %s ให้ครบ", side)})
			return
		}
	}

	client := &http.Client{Timeout: 30 * time.Second}

	for _, side := range sides {
		file, err := c.FormFile(side)
		if err != nil || file == nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("ไม่พบไฟล์รูปภาพด้าน %s", side)})
			return
		}

		src, err := file.Open()
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("ไม่สามารถเปิดไฟล์รูปภาพด้าน %s ได้", side)})
			return
		}

		var buf bytes.Buffer
		_, err = buf.ReadFrom(src)
		src.Close()
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("ไม่สามารถอ่านไฟล์รูปภาพด้าน %s ได้", side)})
			return
		}

		filename := fmt.Sprintf("%s_%s_%d%s", returnID, side, time.Now().Unix(), filepath.Ext(file.Filename))
		// Path *inside* the bucket, e.g. car-rental/car-returns/RET-123_front_169...jpg
		objectPath := fmt.Sprintf("car-returns/%s", filename)
		uploadURL := fmt.Sprintf("%s/storage/v1/object/%s/%s", supabaseURL, supabaseBucket, objectPath)

		req, err := http.NewRequest("POST", uploadURL, &buf)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("ไม่สามารถสร้างคำขออัปโหลดรูปภาพด้าน %s ได้", side)})
			return
		}

		req.Header.Set("Authorization", "Bearer "+supabaseKey)
		req.Header.Set("apikey", supabaseKey)
		req.Header.Set("Content-Type", file.Header.Get("Content-Type"))
		req.Header.Set("x-upsert", "true")

		resp, err := client.Do(req)
		if err != nil {
			log.Printf("[CreateCarReturn] supabase upload request failed for %s: %v", side, err)
			c.JSON(http.StatusBadGateway, gin.H{"error": fmt.Sprintf("อัปโหลดรูปภาพด้าน %s ไปยัง Supabase ไม่สำเร็จ", side)})
			return
		}

		bodyBytes, _ := io.ReadAll(resp.Body)
		resp.Body.Close()

		if resp.StatusCode != http.StatusOK && resp.StatusCode != http.StatusCreated {
			log.Printf("[CreateCarReturn] supabase upload failed for %s: status=%d body=%s", side, resp.StatusCode, string(bodyBytes))
			c.JSON(http.StatusBadGateway, gin.H{
				"error": fmt.Sprintf("อัปโหลดรูปภาพด้าน %s ไม่สำเร็จ (สถานะ %d)", side, resp.StatusCode),
			})
			return
		}

		publicURL := fmt.Sprintf("%s/storage/v1/object/public/%s/%s", supabaseURL, supabaseBucket, objectPath)
		imageURLs[side] = publicURL
	}

	// ใช้ Transaction เพื่อความปลอดภัยในการอัปเดตหลายตารางพร้อมกัน
	tx := db.Begin()
	if tx.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถเริ่ม Transaction ได้"})
		return
	}

	// 1. บันทึกข้อมูลการคืนรถลงตาราง car_returns
	carReturn := models.CarReturn{
		ReturnID:         returnID,
		RentalContractID: rentalContractID,
		ReturnDateTime:   returnDateTime,
		ActualOdometer:   uint(actualOdometer),
		FuelLevel:        fuelLevel,
		ReturnLocation:   returnLocation,
		Note:             note,
	}

	if err := tx.Create(&carReturn).Error; err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถบันทึกข้อมูลการคืนรถได้: " + err.Error()})
		return
	}

	// 2. บันทึกข้อมูลการคำนวณค่าปรับเพิ่มเติมลงตาราง additional_fee_calculations
	calculationID := fmt.Sprintf("CAL-%d", time.Now().UnixNano())
	additionalFee := models.AdditionalFeeCalculation{
		CalculationID:      calculationID,
		ReturnID:           returnID,
		LateFee:            lateFee,
		FuelFee:            fuelFeeVal,
		DamageFee:          damageFee,
		TotalAdditionalFee: totalAdditionalFee,
	}

	if err := tx.Create(&additionalFee).Error; err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถบันทึกข้อมูลการคำนวณค่าปรับได้: " + err.Error()})
		return
	}

	// 3. บันทึกรูปรถถ่าย 4 มุมลงตาราง car_inspection_photos
	for side, url := range imageURLs {
		photoID := fmt.Sprintf("PHO-%s-%d", side, time.Now().UnixNano())
		inspectionPhoto := models.CarInspectionPhoto{
			PhotoID:        photoID,
			ReturnID:       returnID,
			PhotoAngle:     side,
			PhotoFilePath:  url,
			UploadDateTime: time.Now(),
		}
		if err := tx.Create(&inspectionPhoto).Error; err != nil {
			tx.Rollback()
			c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถบันทึกรูปรถลงฐานข้อมูลได้: " + err.Error()})
			return
		}
	}

	// 4. ค้นหาข้อมูลสัญญาเช่าเพื่อโยงหา CarID
	var contract models.RentalContract
	if err := tx.Where("rental_contract_id = ?", rentalContractID).First(&contract).Error; err != nil {
		tx.Rollback()
		log.Printf("[CreateCarReturn] contract lookup failed for rental_contract_id=%q: %v", rentalContractID, err)
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "ไม่พบสัญญาเช่ารหัส " + rentalContractID + " ในระบบ จึงไม่สามารถอัปเดตสถานะรถและบันทึกผลตรวจสภาพได้ กรุณาตรวจสอบรหัสสัญญาเช่าอีกครั้ง",
		})
		return
	}

	// อัปเดตสถานะสัญญาเช่าเป็น COMPLETE
	if err := tx.Model(&models.RentalContract{}).
		Where("rental_contract_id = ?", rentalContractID).
		Update("contract_status", "COMPLETE").Error; err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถอัปเดตสถานะสัญญาเช่าได้"})
		return
	}

	// อัปเดตสถานะ Booking เป็น COMPLETED (ถ้ามี)
	if contract.BookingID != "" {
		if err := tx.Model(&models.Booking{}).
			Where("booking_id = ?", contract.BookingID).
			Update("booking_status", "COMPLETED").Error; err != nil {
			tx.Rollback()
			c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถอัปเดตสถานะการจองได้: " + err.Error()})
			return
		}
	}

	if contract.CarID == "" {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": "สัญญาเช่านี้ไม่มี car_id ผูกอยู่ ไม่สามารถอัปเดตสถานะรถได้"})
		return
	}

	// 5. บันทึก / อัปเดตข้อมูลในตาราง maintenance_records
	var maintenanceRecord models.MaintenanceRecord
	isNewMaintenanceRecord := false
	if err := tx.Where("car_id = ?", contract.CarID).First(&maintenanceRecord).Error; err != nil {
		if !errors.Is(err, gorm.ErrRecordNotFound) {
			tx.Rollback()
			c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถตรวจสอบประวัติการตรวจสอบและซ่อมบำรุงเดิมได้: " + err.Error()})
			return
		}
		isNewMaintenanceRecord = true
		maintenanceRecord.InspectionID = fmt.Sprintf("INS-%d", time.Now().UnixNano())
		maintenanceRecord.CarID = contract.CarID
	}

	statusToUpdate := carStatusUpdate
	if statusToUpdate == "" {
		statusToUpdate = "Return"
	}

	var mileageVal float64
	fmt.Sscanf(c.PostForm("mileage_value"), "%f", &mileageVal)
	if mileageVal == 0 {
		mileageVal = float64(actualOdometer)
	}
	maintenanceRecord.MileageValue = mileageVal
	maintenanceRecord.FuelLevelStatus = fuelLevel
	maintenanceRecord.CleanlinessStatus = c.PostForm("cleanliness_status")
	maintenanceRecord.FinalStatus = statusToUpdate

	if val := c.PostForm("engine_oil_status"); val != "" {
		maintenanceRecord.EngineOilStatus = val
	}
	if val := c.PostForm("engine_oil_reason"); val != "" {
		maintenanceRecord.EngineOilReason = val
	}

	if val := c.PostForm("brake_pads_status"); val != "" {
		maintenanceRecord.BrakePadsStatus = val
	}
	if val := c.PostForm("brake_pads_reason"); val != "" {
		maintenanceRecord.BrakePadsReason = val
	}

	if val := c.PostForm("electrical_system_status"); val != "" {
		maintenanceRecord.ElectricalSystemStatus = val
	}
	if val := c.PostForm("electrical_system_reason"); val != "" {
		maintenanceRecord.ElectricalSystemReason = val
	}

	if val := c.PostForm("tire_pressure_status"); val != "" {
		maintenanceRecord.TirePressureStatus = val
	}
	if val := c.PostForm("tire_pressure_reason"); val != "" {
		maintenanceRecord.TirePressureReason = val
	}

	if val := c.PostForm("readiness_status"); val != "" {
		maintenanceRecord.ReadinessStatus = val
	} else if isNewMaintenanceRecord {
		if statusToUpdate == "Return" {
			maintenanceRecord.ReadinessStatus = "พร้อมใช้งาน"
		} else {
			maintenanceRecord.ReadinessStatus = "ไม่พร้อมใช้งาน"
		}
	}

	if val := c.PostForm("readiness_reason"); val != "" {
		maintenanceRecord.ReadinessReason = val
	}

	if isNewMaintenanceRecord {
		if err := tx.Create(&maintenanceRecord).Error; err != nil {
			tx.Rollback()
			c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถบันทึกประวัติการตรวจสอบและซ่อมบำรุงได้: " + err.Error()})
			return
		}
	} else {
		if err := tx.Save(&maintenanceRecord).Error; err != nil {
			tx.Rollback()
			c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถอัปเดตประวัติการตรวจสอบและซ่อมบำรุงได้: " + err.Error()})
			return
		}
	}

	// 6. อัปเดตสถานะในตาราง cars ให้ตรงกับ maintenanceRecord.FinalStatus 100%
	// ใช้ map[string]interface{} บังคับเขียนค่า status โดยตรงเพื่อไม่ให้ default struct tag มาเขียนทับ
	if err := tx.Unscoped().
		Table("cars").
		Where("car_id = ?", contract.CarID).
		Updates(map[string]interface{}{
			"status": maintenanceRecord.FinalStatus,
		}).Error; err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถอัปเดตสถานะรถยนต์ได้: " + err.Error()})
		return
	}

	// Commit Transaction
	if err := tx.Commit().Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถบันทึกข้อมูลลงฐานข้อมูลได้"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "บันทึกการคืนรถ ค่าปรับ และอัปโหลดรูปภาพสำเร็จ",
		"data": gin.H{
			"return_info":    carReturn,
			"additional_fee": additionalFee,
			"images":         imageURLs,
		},
	})
}