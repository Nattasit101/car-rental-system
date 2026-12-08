package models

import "gorm.io/gorm"

type MaintenanceRecord struct {
	gorm.Model
	InspectionID           string `gorm:"size:50;not null;uniqueIndex" json:"inspection_id"`
	CarID                  string `gorm:"size:50;not null" json:"car_id"`
	EngineOilStatus        string `gorm:"size:30;not null" json:"engine_oil_status"`
	EngineOilReason        string `gorm:"size:255" json:"engine_oil_reason"`
	BrakePadsStatus        string `gorm:"size:30;not null" json:"brake_pads_status"`
	BrakePadsReason        string `gorm:"size:255" json:"brake_pads_reason"`
	ElectricalSystemStatus string `gorm:"size:30;not null" json:"electrical_system_status"`
	ElectricalSystemReason string `gorm:"size:255" json:"electrical_system_reason"`
	TirePressureStatus     string `gorm:"size:30;not null" json:"tire_pressure_status"`
	TirePressureReason     string `gorm:"size:255" json:"tire_pressure_reason"`
	FinalStatus            string `gorm:"size:30;not null;default:'Available'" json:"final_status"`

	// รายการตรวจเพิ่มเติม — ไม่มีผลต่อการเปลี่ยนสถานะรถ (car status) ยกเว้น
	// "สภาพความพร้อมของรถ" ซึ่งมีผลโดยตรง
	CleanlinessStatus string  `gorm:"size:30" json:"cleanliness_status"` // เช่น สะอาด / ปานกลาง / สกปรก
	FuelLevelStatus   string  `gorm:"size:30" json:"fuel_level_status"`  // เช่น เต็มถัง / ปานกลาง / ใกล้หมด
	MileageValue      float64 `gorm:"default:0" json:"mileage_value"`    // ระยะทางสะสม (กม.)

	// ค่า: "พร้อมใช้งาน" หรือ "ไม่พร้อมใช้งาน" — เป็นตัวกำหนด car status ร่วมกับ
	// รายการตรวจสภาพ 4 อย่างด้านบน
	ReadinessStatus string `gorm:"size:30" json:"readiness_status"`
	ReadinessReason string `gorm:"size:255" json:"readiness_reason"` // หมายเหตุที่พิมพ์เอง

	// Relationships
	Car *Car `gorm:"foreignKey:CarID;references:CarID" json:"car,omitempty"`
}

// AfterSave จะถูกทำงานอัตโนมัติเมื่อมีการ Create หรือ Update ข้อมูล MaintenanceRecord
func (m *MaintenanceRecord) AfterSave(tx *gorm.DB) (err error) {
	if m.CarID != "" && m.FinalStatus != "" {
		err = tx.Unscoped().
			Table("cars").
			Where("car_id = ?", m.CarID).
			Update("status", m.FinalStatus).Error
	}
	return err
}