package database

import (
	// "time"

	"gorm.io/gorm"

	// "github.com/SA-1-69/T05/backend/internal/models"
)

func SeedRentalContracts(db *gorm.DB) {
	// contracts := []models.RentalContract{
	// 	{
	// 		RentalContractID: "RC-2026-001",
	// 		ContractDate:     time.Now(),
	// 		RentalStartDate:  time.Now().AddDate(0, 0, 1),
	// 		RentalEndDate:    time.Now().AddDate(0, 0, 4),
	// 		BaseRentalFee:    4500.0,
	// 		DepositAmount:    2000.0,
	// 		ContractStatus:   "Active",
	// 		BookingID:        "BK-2026-001",
	// 		CustomerID:       "CUST-001",
	// 		CarID:            "CAR-001",
	// 	},
	// 	{
	// 		RentalContractID: "RC-2026-002",
	// 		ContractDate:     time.Now(),
	// 		RentalStartDate:  time.Now().AddDate(0, 0, 5),
	// 		RentalEndDate:    time.Now().AddDate(0, 0, 8),
	// 		BaseRentalFee:    7500.0,
	// 		DepositAmount:    3000.0,
	// 		ContractStatus:   "Pending",
	// 		BookingID:        "BK-2026-002",
	// 		CustomerID:       "CUST-002",
	// 		CarID:            "CAR-002",
	// 	},
	// 	// 📌 สัญญาเช่าชุดที่ 3 (รอขอยกเลิก)
	// 	{
	// 		RentalContractID: "RC-2026-003",
	// 		ContractDate:     time.Now().AddDate(0, 0, -5),
	// 		RentalStartDate:  time.Now().AddDate(0, 0, 10),
	// 		RentalEndDate:    time.Now().AddDate(0, 0, 13),
	// 		BaseRentalFee:    5400.0,
	// 		DepositAmount:    2000.0,
	// 		ContractStatus:   "Pending",
	// 		BookingID:        "BK-2026-003",
	// 		CustomerID:       "CUST-003",
	// 		CarID:            "CAR-003",
	// 	},
	// 	// 📌 สัญญาเช่าชุดที่ 4 (รอขอเลื่อนวัน)
	// 	{
	// 		RentalContractID: "RC-2026-004",
	// 		ContractDate:     time.Now().AddDate(0, 0, -3),
	// 		RentalStartDate:  time.Now().AddDate(0, 0, 14),
	// 		RentalEndDate:    time.Now().AddDate(0, 0, 17),
	// 		BaseRentalFee:    7500.0,
	// 		DepositAmount:    2500.0,
	// 		ContractStatus:   "Pending",
	// 		BookingID:        "BK-2026-004",
	// 		CustomerID:       "CUST-004",
	// 		CarID:            "CAR-004",
	// 	},
	// }

	// for _, contract := range contracts {
	// 	db.Where(models.RentalContract{RentalContractID: contract.RentalContractID}).Assign(contract).FirstOrCreate(&contract)
	// }
}