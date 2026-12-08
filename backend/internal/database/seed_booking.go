package database

import (
	"time"

	"gorm.io/gorm"

	"github.com/SA-1-69/T05/backend/internal/models"
)

func SeedBookings(db *gorm.DB) {
	bookings := []models.Booking{
		{
			BookingID:     "BK-2026-001",
			BookingDate:   time.Now(),
			StartDateTime: time.Now().AddDate(0, 0, 1),
			EndDateTime:   time.Now().AddDate(0, 0, 4),
			TotalAmount:   4500.0,
			BookingStatus: "Approved",
			CustomerID:    "CUST-001",
			CarModelID:    "MOD-001",
		},
		{
			BookingID:     "BK-2026-002",
			BookingDate:   time.Now(),
			StartDateTime: time.Now().AddDate(0, 0, 5),
			EndDateTime:   time.Now().AddDate(0, 0, 8),
			TotalAmount:   7500.0,
			BookingStatus: "Approved",
			CustomerID:    "CUST-002",
			CarModelID:    "MOD-002",
		},
		{
			BookingID:     "BK-2026-003",
			BookingDate:   time.Now().AddDate(0, 0, -5),
			StartDateTime: time.Now().AddDate(0, 0, 10),
			EndDateTime:   time.Now().AddDate(0, 0, 13),
			TotalAmount:   5400.0,
			BookingStatus: "Confirmed",
			CustomerID:    "CUST-003",
			CarModelID:    "MOD-001",
		},
		{
			BookingID:     "BK-2026-004",
			BookingDate:   time.Now().AddDate(0, 0, -3),
			StartDateTime: time.Now().AddDate(0, 0, 14),
			EndDateTime:   time.Now().AddDate(0, 0, 17),
			TotalAmount:   7500.0,
			BookingStatus: "Confirmed",
			CustomerID:    "CUST-004",
			CarModelID:    "MOD-002",
		},
		{
			BookingID:     "BK-2026-005",
			BookingDate:   time.Now(),
			StartDateTime: time.Now().AddDate(0, 0, 20),
			EndDateTime:   time.Now().AddDate(0, 0, 23),
			TotalAmount:   13500.0,
			BookingStatus: "Approved",
			CustomerID:    "CUST-005",
			CarModelID:    "MOD-003",
		},
		{
			BookingID:     "BK-2026-006",
			BookingDate:   time.Now(),
			StartDateTime: time.Now().AddDate(0, 0, 25),
			EndDateTime:   time.Now().AddDate(0, 0, 28),
			TotalAmount:   19500.0,
			BookingStatus: "Approved",
			CustomerID:    "CUST-006",
			CarModelID:    "MOD-004",
		},
	}

	for _, booking := range bookings {
		db.Where(models.Booking{BookingID: booking.BookingID}).Assign(booking).FirstOrCreate(&booking)
	}
}
