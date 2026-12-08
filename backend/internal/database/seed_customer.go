package database

import (
	"time"

	"gorm.io/gorm"

	"github.com/SA-1-69/T05/backend/internal/models"
)

func SeedCustomers(db *gorm.DB) {
	natID1 := "1234567890123"
	dlNo1 := "DL-998877"
	dlExp1 := time.Now().AddDate(2, 0, 0)

	natID2 := "9876543210987"
	dlNo2 := "DL-112233"
	dlExp2 := time.Now().AddDate(3, 0, 0)

	natID3 := "3300112233445"
	dlNo3 := "DL-334455"
	dlExp3 := time.Now().AddDate(1, 6, 0)

	natID4 := "4400223344556"
	dlNo4 := "DL-556677"
	dlExp4 := time.Now().AddDate(2, 3, 0)

	natID5 := "5500334455667"
	dlNo5 := "DL-889900"
	dlExp5 := time.Now().AddDate(2, 0, 0)

	natID6 := "6600445566778"
	dlNo6 := "DL-445566"
	dlExp6 := time.Now().AddDate(3, 0, 0)

	customers := []models.Customer{
		{
			CustomerID:       "CUST-001",
			UserID:           "USR-001",
			NationalID:       &natID1,
			DriverLicenseNo:  &dlNo1,
			DriverLicenseExp: &dlExp1,
		},
		{
			CustomerID:       "CUST-002",
			UserID:           "USR-002",
			NationalID:       &natID2,
			DriverLicenseNo:  &dlNo2,
			DriverLicenseExp: &dlExp2,
		},
		// 📌 ลูกค้าสำหรับสัญญาที่ 3 และ 4
		{
			CustomerID:       "CUST-003",
			UserID:           "USR-003",
			NationalID:       &natID3,
			DriverLicenseNo:  &dlNo3,
			DriverLicenseExp: &dlExp3,
		},
		{
			CustomerID:       "CUST-004",
			UserID:           "USR-004",
			NationalID:       &natID4,
			DriverLicenseNo:  &dlNo4,
			DriverLicenseExp: &dlExp4,
		},

		{
			CustomerID:       "CUST-005",
			UserID:           "USR-005",
			NationalID:       &natID5,
			DriverLicenseNo:  &dlNo5,
			DriverLicenseExp: &dlExp5,
		},
		{
			CustomerID:       "CUST-006",
			UserID:           "USR-006",
			NationalID:       &natID6,
			DriverLicenseNo:  &dlNo6,
			DriverLicenseExp: &dlExp6,
		},
	}

	for _, customer := range customers {
		db.Where(models.Customer{CustomerID: customer.CustomerID}).Assign(customer).FirstOrCreate(&customer)
	}
}