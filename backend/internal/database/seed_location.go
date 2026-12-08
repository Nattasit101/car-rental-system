package database

import (
	"log"

	"gorm.io/gorm"

	"github.com/SA-1-69/T05/backend/internal/models"
)

// SeedLocations จัดการ mock ข้อมูลสาขา
func SeedLocations(db *gorm.DB) {
	log.Println("Seeding locations...")

	locations := []models.Location{
		{Name: "สาขาจักราช"},
		{Name: "สาขาชุมพวง"},
		{Name: "สาขาโชคชัย"},
		{Name: "สาขาด่านขุนทด"},
		{Name: "สาขาโนนสูง"},
		{Name: "สาขาบัวใหญ่"},
		{Name: "สาขาประทาย"},
		{Name: "สาขาปากช่อง"},
		{Name: "สาขาปักธงชัย"},
		{Name: "สาขาพิมาย"},
		{Name: "สาขาวังน้ำเขียว"},
		{Name: "สาขาสีคิ้ว"},
		{Name: "สาขาสูงเนิน"},
		{Name: "สาขาห้วยแถลง"},
		{Name: "สาขาเฉลิมพระเกียรติ"},
	}

	for _, loc := range locations {
		db.Where(models.Location{Name: loc.Name}).FirstOrCreate(&loc)
	}
}