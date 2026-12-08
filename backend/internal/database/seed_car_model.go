package database

import (
	"gorm.io/gorm"

	"github.com/SA-1-69/T05/backend/internal/models"
)

func SeedCarModels(db *gorm.DB) {
	carModels := []models.CarModel{
		{
			CarModelID: "MOD-001",
			ModelName:  "Civic",
			Brand:      "Honda",
			Capacity:   5,
			Category:   "SEDAN",
		},
		{
			CarModelID: "MOD-002",
			ModelName:  "Camry 2.5 HEV",
			Brand:      "Toyota",
			Capacity:   5,
			Category:   "SEDAN",
		},
		// 📌 เพิ่มโมเดลใหม่สำหรับ Subaru BRZ และ BMW Z4
		{
			CarModelID: "MOD-003",
			ModelName:  "BRZ",
			Brand:      "Subaru",
			Capacity:   4,
			Category:   "COUPE",
		},
		{
			CarModelID: "MOD-004",
			ModelName:  "Z4",
			Brand:      "BMW",
			Capacity:   2,
			Category:   "CONVERTIBLE",
		},
	}

	for _, model := range carModels {
		db.Where(models.CarModel{CarModelID: model.CarModelID}).Assign(model).FirstOrCreate(&model)
	}
}