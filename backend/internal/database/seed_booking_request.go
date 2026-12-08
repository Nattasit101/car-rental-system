// backend/internal/database/seed_booking_request.go
package database

import (
	"log"
	"time"

	"gorm.io/gorm"

	"github.com/SA-1-69/T05/backend/internal/models"
)

func SeedBookingRequests(db *gorm.DB) {
	log.Println("Seeding Booking Requests & Supporting Documents...")



	requests := []models.ChangeOrCancellationRequest{
		// คำร้องที่ 1: ขอยกเลิกการจอง (สถานะ Pending)
		{
			RequestID:      "REQ-2026-001",
			BookingID:      "BK-2026-003",
			RequestType:    "Cancel",
			RequestReason:  "ติดภารกิจด่วนต่างประเทศกะทันหัน ไม่สามารถเดินทางในวันดังกล่าวได้",
			RequestDate:    time.Now().AddDate(0, 0, -2),
			ApprovalStatus: "Pending",
		},

	}

	for _, req := range requests {
		db.Where(models.ChangeOrCancellationRequest{RequestID: req.RequestID}).Assign(req).FirstOrCreate(&req)
	}

	// Seed เอกสารแนบ
	documents := []models.SupportingDocument{
		{
			DocumentID:      "DOC-2026-001",
			RequestID:       "REQ-2026-001",
			FileName:        "Flight_Cancellation_Proof.pdf",
			FilePath:        "https://spsyinwzngjybfyfdnck.supabase.co/storage/v1/object/public/car-rental/sample_doc.pdf",
			UploadTimestamp: time.Now().AddDate(0, 0, -2),
		},
		{
			DocumentID:      "DOC-2026-002",
			RequestID:       "REQ-2026-002",
			FileName:        "Airline_Reschedule_Notice.jpg",
			FilePath:        "https://spsyinwzngjybfyfdnck.supabase.co/storage/v1/object/public/car-rental/sample_proof.jpg",
			UploadTimestamp: time.Now().AddDate(0, 0, -1),
		},
	}

	for _, doc := range documents {
		db.Where(models.SupportingDocument{DocumentID: doc.DocumentID}).Assign(doc).FirstOrCreate(&doc)
	}
}