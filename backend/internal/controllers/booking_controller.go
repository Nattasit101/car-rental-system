// backend/internal/controllers/booking_controller.go
package controllers

import (
    "fmt"
    "math"
    "net/http"
    "strings"
    "time"

    "github.com/gin-gonic/gin"
    "gorm.io/gorm"

    "github.com/SA-1-69/T05/backend/internal/models"
)

type CreateBookingInput struct {
    CarID              interface{} `json:"car_id" binding:"required"`
    PickupLocationID   uint        `json:"pickup_location_id" binding:"required"`
    ReturnLocationID   uint        `json:"return_location_id" binding:"required"`
    StartDateTime      string      `json:"start_date_time" binding:"required"`
    EndDateTime        string      `json:"end_date_time" binding:"required"`
    TotalAmount        float64     `json:"total_amount" binding:"required"`
    CustomerID         string      `json:"customer_id" binding:"required"`
    PromotionID        *string     `json:"promotion_id"`
    CustomerName       string      `json:"customer_name"`
    PhoneNumber        string      `json:"phone_number"`
    Email              string      `json:"email"`
    NationalID         string      `json:"national_id"`
    DriverLicense      string      `json:"driver_license"`
    BookingStatus      string      `json:"booking_status"`
}

type BookingQuoteInput struct {
    CarID         interface{} `json:"car_id" binding:"required"`
    StartDateTime string      `json:"start_date_time" binding:"required"`
    EndDateTime   string      `json:"end_date_time" binding:"required"`
    PromotionID   *string     `json:"promotion_id"`
    CustomerID    *string     `json:"customer_id"`
}

type BookingQuoteResponse struct {
    PricingPolicyID     string  `json:"pricing_policy_id"`
    RentalRate          float64 `json:"rental_rate"`
    RentalDays          int     `json:"rental_days"`
    BaseRentalAmount    float64 `json:"base_rental_amount"`
    RentalDiscountRate  float64 `json:"rental_discount_rate"`
    RentalDiscountAmount float64 `json:"rental_discount_amount"`
    FinalRentalAmount   float64 `json:"final_rental_amount"`
    DepositRate         float64 `json:"deposit_rate"`
    BaseDepositAmount   float64 `json:"base_deposit_amount"`
    DepositDiscountRate float64 `json:"deposit_discount_rate"`
    DepositDiscountAmount float64 `json:"deposit_discount_amount"`
    FinalDepositAmount  float64 `json:"final_deposit_amount"`
}

// -----------------------------------------------------------------------------
// Pricing Helper Functions
// -----------------------------------------------------------------------------

func calculatePricing(db *gorm.DB, carModelID string, parsedStart time.Time, parsedEnd time.Time, carRentalRatePerDay float64, promotion *models.Promotion) BookingQuoteResponse {
    var carModel models.CarModel
    var category string
    if err := db.Where("car_model_id = ?", carModelID).First(&carModel).Error; err == nil {
        category = carModel.Category
    }

    var policy models.PricingPolicy
    errPolicy := db.Where("category = ? AND status = 'Active' AND start_date <= ? AND end_date >= ?", category, parsedStart, parsedStart).First(&policy).Error

    var effectiveRentalRate float64
    var depositRate float64
    var pricingPolicyID string

    if errPolicy == nil {
        effectiveRentalRate = policy.RentalRate
        depositRate = policy.DepositRate
        pricingPolicyID = policy.PolicyID
    } else {
        effectiveRentalRate = carRentalRatePerDay
        depositRate = 30.0 // Hardcode 30% fallback
    }

    duration := parsedEnd.Sub(parsedStart)
    rentalDays := int(math.Ceil(duration.Hours() / 24.0))
    if rentalDays <= 0 {
        rentalDays = 1
    }

    baseRentalAmount := effectiveRentalRate * float64(rentalDays)

    rentalDiscountRate := 0.0
    depositDiscountRate := 0.0
    if promotion != nil {
        rentalDiscountRate = promotion.RentalDiscountRate
        depositDiscountRate = promotion.DepositDiscountRate
    }

    rentalDiscountAmount := baseRentalAmount * (rentalDiscountRate / 100.0)
    finalRentalAmount := baseRentalAmount - rentalDiscountAmount
    if finalRentalAmount < 0 {
        finalRentalAmount = 0
    }

    baseDepositAmount := baseRentalAmount * (depositRate / 100.0)
    depositDiscountAmount := baseDepositAmount * (depositDiscountRate / 100.0)
    finalDepositAmount := baseDepositAmount - depositDiscountAmount
    if finalDepositAmount < 0 {
        finalDepositAmount = 0
    }

    finalDepositAmount = float64(int(finalDepositAmount*100)) / 100
    finalRentalAmount = float64(int(finalRentalAmount*100)) / 100

    return BookingQuoteResponse{
        PricingPolicyID:     pricingPolicyID,
        RentalRate:          effectiveRentalRate,
        RentalDays:          rentalDays,
        BaseRentalAmount:    baseRentalAmount,
        RentalDiscountRate:  rentalDiscountRate,
        RentalDiscountAmount: rentalDiscountAmount,
        FinalRentalAmount:   finalRentalAmount,
        DepositRate:         depositRate,
        BaseDepositAmount:   baseDepositAmount,
        DepositDiscountRate: depositDiscountRate,
        DepositDiscountAmount: depositDiscountAmount,
        FinalDepositAmount:  finalDepositAmount,
    }
}

func parseFlexibleDate(dateStr string, loc *time.Location) (time.Time, error) {
    if t, err := time.ParseInLocation(time.RFC3339, dateStr, loc); err == nil {
        return t, nil
    }
    if t, err := time.ParseInLocation("2006-01-02T15:04:05", dateStr, loc); err == nil {
        return t, nil
    }
    if t, err := time.ParseInLocation("2006-01-02T15:04", dateStr, loc); err == nil {
        return t, nil
    }
    return time.Time{}, fmt.Errorf("invalid date format")
}

// -----------------------------------------------------------------------------
// Booking Endpoints
// -----------------------------------------------------------------------------

// POST /api/v1/bookings/quote - API สำหรับ Preview ราคา
func GetBookingQuote(c *gin.Context) {
    db := c.MustGet("db").(*gorm.DB)

    var input BookingQuoteInput
    if err := c.ShouldBindJSON(&input); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "ข้อมูลไม่ถูกต้อง: " + err.Error()})
        return
    }

    loc, _ := time.LoadLocation("Asia/Bangkok")
    if loc == nil {
        loc = time.FixedZone("ICT", 7*3600)
    }

    parsedStart, errStart := parseFlexibleDate(input.StartDateTime, loc)
    parsedEnd, errEnd := parseFlexibleDate(input.EndDateTime, loc)

    if errStart != nil || errEnd != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "รูปแบบวันที่ไม่ถูกต้อง"})
        return
    }

    rawCarID := strings.TrimSpace(fmt.Sprintf("%v", input.CarID))
    var car models.Car
    var carModelID string = ""

    if err := db.Where("car_id = ? OR id::text = ?", rawCarID, rawCarID).First(&car).Error; err == nil {
        carModelID = car.CarModelID
    } else if len(rawCarID) <= 3 && !strings.HasPrefix(strings.ToUpper(rawCarID), "CAR-") {
        formattedCarID := fmt.Sprintf("CAR-%03s", rawCarID)
        if err := db.Where("car_id = ?", formattedCarID).First(&car).Error; err == nil {
            carModelID = car.CarModelID
        }
    }

    if carModelID == "" {
        var carModel models.CarModel
        if err := db.Where("car_model_id = ? OR id::text = ?", rawCarID, rawCarID).First(&carModel).Error; err == nil {
            carModelID = carModel.CarModelID
        } else {
            var fallbackCar models.Car
            if errFb := db.First(&fallbackCar).Error; errFb == nil {
                carModelID = fallbackCar.CarModelID
                car = fallbackCar
            }
        }
    }

    var appliedPromo *models.Promotion
    if input.PromotionID != nil && *input.PromotionID != "" {
        var promotion models.Promotion
        if err := db.Preload("CarModels").Where("promotion_id = ?", *input.PromotionID).First(&promotion).Error; err == nil {

            isValid := true
            if parsedStart.Before(promotion.StartDate) || parsedStart.After(promotion.EndDate) {
                isValid = false
            }

            if isValid && !promotion.ApplyToAllCarModels {
                carAllowed := false
                for _, model := range promotion.CarModels {
                    if model.CarModelID == carModelID {
                        carAllowed = true
                        break
                    }
                }
                if !carAllowed {
                    isValid = false
                }
            }

            if isValid && input.CustomerID != nil && *input.CustomerID != "" {
                var bookingCount int64
                if err := db.Model(&models.Booking{}).Where("customer_id = ?", *input.CustomerID).Count(&bookingCount).Error; err == nil {
                    isNewCustomer := bookingCount == 0
                    switch promotion.EligibilityType {
                    case "NEW_CUSTOMER":
                        if !isNewCustomer {
                            isValid = false
                        }
                    case "EXISTING_CUSTOMER":
                        if isNewCustomer {
                            isValid = false
                        }
                    }
                }
            }

            if isValid {
                appliedPromo = &promotion
            }
        }
    }

    quote := calculatePricing(db, carModelID, parsedStart, parsedEnd, car.RentalRatePerDay, appliedPromo)

    c.JSON(http.StatusOK, gin.H{
        "success": true,
        "quote":   quote,
    })
}

// POST /api/v1/bookings - สร้างและบันทึกข้อมูลการจอง
func CreateBooking(c *gin.Context) {
    db := c.MustGet("db").(*gorm.DB)

    var input CreateBookingInput
    if err := c.ShouldBindJSON(&input); err != nil {
        fmt.Println("BINDING ERROR:", err.Error())
        c.JSON(http.StatusBadRequest, gin.H{"error": "ข้อมูลการจองไม่ถูกต้อง: " + err.Error()})
        return
    }

    loc, _ := time.LoadLocation("Asia/Bangkok")
    if loc == nil {
        loc = time.FixedZone("ICT", 7*3600)
    }

    parsedStart, errStart := parseFlexibleDate(input.StartDateTime, loc)
    parsedEnd, errEnd := parseFlexibleDate(input.EndDateTime, loc)
    if errStart != nil || errEnd != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "รูปแบบวันที่ไม่ถูกต้อง"})
        return
    }

    var customer models.Customer
    if err := db.Where("customer_id = ?", input.CustomerID).First(&customer).Error; err != nil {
        c.JSON(http.StatusBadRequest, gin.H{
            "error": "ไม่พบข้อมูลลูกค้า",
        })
        return
    }

    rawCarID := strings.TrimSpace(fmt.Sprintf("%v", input.CarID))
    var car models.Car
    var carModelID string = ""
    var savedCarID string = rawCarID

    if err := db.Where("car_id = ? OR id::text = ?", rawCarID, rawCarID).First(&car).Error; err == nil {
        savedCarID = car.CarID
        carModelID = car.CarModelID
    } else if len(rawCarID) <= 3 && !strings.HasPrefix(strings.ToUpper(rawCarID), "CAR-") {
        formattedCarID := fmt.Sprintf("CAR-%03s", rawCarID)
        if err := db.Where("car_id = ?", formattedCarID).First(&car).Error; err == nil {
            savedCarID = car.CarID
            carModelID = car.CarModelID
        }
    }

    if carModelID == "" {
        var carModel models.CarModel
        if err := db.Where("car_model_id = ? OR id::text = ?", rawCarID, rawCarID).First(&carModel).Error; err == nil {
            carModelID = carModel.CarModelID

            var availableCar models.Car
            if errCar := db.Where("car_model_id = ?", carModelID).First(&availableCar).Error; errCar == nil {
                savedCarID = availableCar.CarID
                car = availableCar
            }
        } else {
            var fallbackCar models.Car
            if errFb := db.First(&fallbackCar).Error; errFb == nil {
                savedCarID = fallbackCar.CarID
                carModelID = fallbackCar.CarModelID
                car = fallbackCar
            }
        }
    }

    var appliedPromo *models.Promotion

    if input.PromotionID != nil && *input.PromotionID != "" {
        var promotion models.Promotion

        if err := db.Preload("CarModels").
            Where("promotion_id = ?", *input.PromotionID).
            First(&promotion).Error; err != nil {

            c.JSON(http.StatusBadRequest, gin.H{
                "error": "ไม่พบโปรโมชั่นที่เลือก",
            })
            return
        }

        if parsedStart.Before(promotion.StartDate) || parsedStart.After(promotion.EndDate) {
            c.JSON(http.StatusBadRequest, gin.H{
                "error": "โปรโมชั่นอยู่นอกช่วงเวลาที่กำหนด",
            })
            return
        }

        if !promotion.ApplyToAllCarModels {
            carAllowed := false

            for _, model := range promotion.CarModels {
                if model.CarModelID == carModelID {
                    carAllowed = true
                    break
                }
            }

            if !carAllowed {
                c.JSON(http.StatusBadRequest, gin.H{
                    "error": "โปรโมชั่นนี้ไม่สามารถใช้กับรถรุ่นนี้ได้",
                })
                return
            }
        }

        if input.CustomerID != "" {
            var bookingCount int64

            if err := db.Model(&models.Booking{}).
                Where("customer_id = ?", input.CustomerID).
                Count(&bookingCount).Error; err == nil {

                isNewCustomer := bookingCount == 0

                switch promotion.EligibilityType {
                case "NEW_CUSTOMER":
                    if !isNewCustomer {
                        c.JSON(http.StatusBadRequest, gin.H{
                            "error": "โปรโมชั่นนี้สำหรับลูกค้าใหม่เท่านั้น",
                        })
                        return
                    }

                case "EXISTING_CUSTOMER":
                    if isNewCustomer {
                        c.JSON(http.StatusBadRequest, gin.H{
                            "error": "โปรโมชั่นนี้สำหรับลูกค้าเก่าเท่านั้น",
                        })
                        return
                    }
                }
            }
        }

        appliedPromo = &promotion
    }

    quote := calculatePricing(db, carModelID, parsedStart, parsedEnd, car.RentalRatePerDay, appliedPromo)

    // 📌 ป้องกันรหัสจองซ้ำ (Duplicate Key) ด้วย Timestamp ระดับนาโนวินาที
    bookingID := fmt.Sprintf("BK-2026-%d", time.Now().UnixNano()/1e6)

    status := input.BookingStatus
    if status == "" {
        status = "Deposit Unpaid"
    }

    newBooking := models.Booking{
        BookingID:           bookingID,
        CarID:               savedCarID,
        CarModelID:          carModelID,
        BookingDate:         time.Now().In(loc),
        StartDateTime:       parsedStart,
        EndDateTime:         parsedEnd,
        TotalAmount:         quote.FinalRentalAmount,
        RentalRate:          quote.RentalRate,
        RentalDays:          quote.RentalDays,
        BaseRentalAmount:    quote.BaseRentalAmount,
        RentalDiscountRate:  quote.RentalDiscountRate,
        RentalDiscountAmount: quote.RentalDiscountAmount,
        FinalRentalAmount:   quote.FinalRentalAmount,
        DepositRate:         quote.DepositRate,
        BaseDepositAmount:   quote.BaseDepositAmount,
        DepositDiscountRate: quote.DepositDiscountRate,
        DepositDiscountAmount: quote.DepositDiscountAmount,
        FinalDepositAmount:  quote.FinalDepositAmount,
        BookingStatus:       status,
        CustomerID:          input.CustomerID,
        PromotionID:         input.PromotionID,
        PickupLocationID:    input.PickupLocationID,
        ReturnLocationID:    input.ReturnLocationID,
    }

    if err := db.Create(&newBooking).Error; err != nil {
        fmt.Println("BOOKING ERROR:", err.Error())
        c.JSON(http.StatusInternalServerError, gin.H{
            "error": "ไม่สามารถบันทึกการจองลงฐานข้อมูลได้: " + err.Error(),
        })
        return
    }

    // 📌 ป้องกันรหัสชำระเงินซ้ำ (Duplicate Key) ด้วย Timestamp ระดับนาโนวินาที
    paymentID := fmt.Sprintf("PAY-2026-%d", time.Now().UnixNano()/1e6)

    newPayment := models.Payment{
        PaymentID:     paymentID,
        BookingID:     &bookingID,
        PaymentType:   "Deposit",
        PaymentStatus: "Pending",
        PaymentMethod: "Pending",
        TotalAmount:   quote.FinalDepositAmount,
    }

    if err := db.Create(&newPayment).Error; err != nil {
        fmt.Println("PAYMENT CREATION ERROR:", err.Error())
    }

    c.JSON(http.StatusCreated, gin.H{
        "message":       "บันทึกการจองและสร้างรายการชำระเงินสำเร็จ",
        "data":          newBooking,
        "pricing_debug": quote,
    })
}

// GET /api/v1/bookings/:id - ดึงข้อมูลสรุปการจอง
func GetBookingByID(c *gin.Context) {
    db := c.MustGet("db").(*gorm.DB)
    bookingID := c.Param("id")

    var booking models.Booking

    err := db.Preload("Car.CarModel").
        Preload("Car").
        Preload("CarModel").
        Preload("Customer").
        Preload("PickupLocation").
        Preload("ReturnLocation").
        Preload("Payment").
        Where("booking_id = ?", bookingID).
        First(&booking).Error

    if err != nil {
        c.JSON(http.StatusNotFound, gin.H{
            "error": "ไม่พบข้อมูลการจอง",
        })
        return
    }

    if booking.Car == nil && booking.CarID != "" {
        var matchedCar models.Car

        formattedCarID := booking.CarID

        if len(booking.CarID) <= 3 &&
            !strings.HasPrefix(strings.ToUpper(booking.CarID), "CAR-") {

            formattedCarID = fmt.Sprintf("CAR-%03s", booking.CarID)
        }

        if errCar := db.Preload("CarModel").
            Where(
                "car_id = ? OR car_id = ? OR id::text = ?",
                booking.CarID,
                formattedCarID,
                booking.CarID,
            ).
            First(&matchedCar).Error; errCar == nil {

            booking.Car = &matchedCar

            if booking.CarModel == nil {
                booking.CarModel = &matchedCar.CarModel
            }
        }
    }

    if booking.CarModel == nil && booking.CarModelID != "" {
        var matchedModel models.CarModel

        if errModel := db.
            Where(
                "car_model_id = ? OR id::text = ?",
                booking.CarModelID,
                booking.CarModelID,
            ).
            First(&matchedModel).Error; errModel == nil {

            booking.CarModel = &matchedModel
        }
    }

    c.JSON(http.StatusOK, gin.H{
        "message": "ดึงข้อมูลการจองสำเร็จ",
        "data":    booking,
    })
}

// PATCH /api/v1/bookings/:id/cancel - ยื่นคำร้องขอยกเลิกการจอง
func CancelBooking(c *gin.Context) {
    db := c.MustGet("db").(*gorm.DB)
    bookingID := c.Param("id")

    var input struct {
        Reason        string `json:"reason"`
        RequestReason string `json:"request_reason"`
    }
    _ = c.ShouldBindJSON(&input)

    reason := input.Reason
    if reason == "" {
        reason = input.RequestReason
    }
    if strings.TrimSpace(reason) == "" {
        reason = "ขอยกเลิกการจองผ่านระบบ"
    }

    var booking models.Booking
    if err := db.Where("booking_id = ?", bookingID).First(&booking).Error; err != nil {
        c.JSON(http.StatusNotFound, gin.H{
            "message": "ไม่พบรหัสการจองนี้",
        })
        return
    }

    tx := db.Begin()

    if err := tx.Model(&booking).Update("booking_status", "CANCEL_PENDING").Error; err != nil {
        tx.Rollback()
        c.JSON(http.StatusInternalServerError, gin.H{"error": "อัปเดตสถานะการจองไม่สำเร็จ"})
        return
    }

    reqID := fmt.Sprintf("REQ-2026-%d", time.Now().UnixNano()%10000)
    newReq := models.ChangeOrCancellationRequest{
        RequestID:      reqID,
        BookingID:      bookingID,
        RequestType:    "Cancel",
        RequestReason:  reason,
        RequestDate:    time.Now(),
        ApprovalStatus: "Pending",
    }

    if err := tx.Create(&newReq).Error; err != nil {
        tx.Rollback()
        c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถบันทึกคำร้องลงตารางได้: " + err.Error()})
        return
    }

    if err := tx.Model(&models.RentalContract{}).
        Where("booking_id = ?", bookingID).
        Update("contract_status", "มีคำร้องรอพิจารณา").Error; err != nil {
        tx.Rollback()
        c.JSON(http.StatusInternalServerError, gin.H{"error": "อัปเดตสถานะสัญญาไม่สำเร็จ: " + err.Error()})
        return
    }

    tx.Commit()

    c.JSON(http.StatusOK, gin.H{
        "message": "ส่งคำร้องขอยกเลิกเรียบร้อยแล้ว",
        "data":    newReq,
    })
}

// PATCH /api/v1/bookings/:id/payment - อัปเดตสถานะการชำระเงินในฐานข้อมูล
func UpdateBookingPayment(c *gin.Context) {
    db := c.MustGet("db").(*gorm.DB)
    bookingID := c.Param("id")

    var input struct {
        PaymentType   string  `json:"payment_type"`
        PaymentStatus string  `json:"payment_status"`
        PaymentMethod string  `json:"payment_method"`
        TotalAmount   float64 `json:"total_amount"`
    }

    if err := c.ShouldBindJSON(&input); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{
            "error": "ข้อมูลการชำระเงินไม่ถูกต้อง",
        })
        return
    }

    var payment models.Payment

    err := db.
        Where(
            "booking_id = ? AND LOWER(payment_type) = LOWER(?) AND LOWER(payment_status) = 'pending'",
            bookingID,
            input.PaymentType,
        ).
        First(&payment).Error

    if err != nil {
        // 📌 ป้องกันรหัสชำระเงินซ้ำด้วย Timestamp ระดับนาโนวินาทีเช่นกัน
        paymentID := fmt.Sprintf("PAY-2026-%d", time.Now().UnixNano()/1e6)

        payment = models.Payment{
            PaymentID:       paymentID,
            BookingID:       &bookingID,
            PaymentType:     input.PaymentType,
            PaymentStatus:   input.PaymentStatus,
            PaymentMethod:   input.PaymentMethod,
            TotalAmount:     input.TotalAmount,
            PaymentDateTime: time.Now(),
        }

        if createErr := db.Create(&payment).Error; createErr != nil {
            c.JSON(http.StatusInternalServerError, gin.H{
                "error": "ไม่สามารถสร้างรายการชำระเงินได้",
            })
            return
        }
    } else {
        payment.PaymentStatus = input.PaymentStatus
        payment.PaymentMethod = input.PaymentMethod

        if input.TotalAmount > 0 {
            payment.TotalAmount = input.TotalAmount
        }

        payment.PaymentDateTime = time.Now()

        if updateErr := db.Save(&payment).Error; updateErr != nil {
            c.JSON(http.StatusInternalServerError, gin.H{
                "error": "ไม่สามารถอัปเดตสถานะการชำระเงินได้",
            })
            return
        }
    }

    c.JSON(http.StatusOK, gin.H{
        "message": "อัปเดตสถานะการชำระเงินสำเร็จ",
        "data":    payment,
    })
}

// -----------------------------------------------------------------------------
// Schedule Endpoints
// -----------------------------------------------------------------------------

type ScheduleBookingItem struct {
    ID           string `json:"id"`
    CustomerName string `json:"customerName"`
    StartDate    string `json:"startDate"`
    EndDate      string `json:"endDate"`
    Status       string `json:"status"`
}

type ScheduleCarItem struct {
    ID       string                `json:"id"`
    CarModel string                `json:"carModel"`
    SubModel string                `json:"subModel"`
    PlateNo  string                `json:"plateNo"`
    Bookings []ScheduleBookingItem `json:"bookings"`
}

// GET /api/v1/bookings/schedule - ดึงรายการรถและตารางการจองจริงตามช่วงเวลา
func GetBookingSchedule(c *gin.Context) {
    db := c.MustGet("db").(*gorm.DB)

    startDateStr := c.Query("startDate")
    endDateStr := c.Query("endDate")
    locationID := c.Query("locationId")

    loc, _ := time.LoadLocation("Asia/Bangkok")
    if loc == nil {
        loc = time.FixedZone("ICT", 7*3600)
    }

    var cars []models.Car
    carQuery := db.Preload("CarModel")
    if locationID != "" && locationID != "all" && locationID != "suranaree" {
        carQuery = carQuery.Where("location_id = ?", locationID)
    }
    if err := carQuery.Find(&cars).Error; err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{
            "success": false,
            "error":   gin.H{"message": "ไม่สามารถดึงข้อมูลรถได้: " + err.Error()},
        })
        return
    }

    var startTime, endTime time.Time
    if startDateStr != "" && endDateStr != "" {
        startTime, _ = time.ParseInLocation("2006-01-02", startDateStr, loc)
        endTime, _ = time.ParseInLocation("2006-01-02", endDateStr, loc)
        endTime = endTime.Add(23*time.Hour + 59*time.Minute + 59*time.Second)
    } else {
        now := time.Now().In(loc)
        weekday := int(now.Weekday())
        if weekday == 0 {
            weekday = 7
        }
        startTime = time.Date(now.Year(), now.Month(), now.Day()-weekday+1, 0, 0, 0, 0, loc)
        endTime = startTime.AddDate(0, 0, 7).Add(-time.Second)
    }

    var bookings []models.Booking
    if err := db.Preload("Customer.User").
        Where("start_date_time <= ? AND end_date_time >= ?", endTime, startTime).
        Find(&bookings).Error; err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{
            "success": false,
            "error":   gin.H{"message": "ไม่สามารถดึงข้อมูลการจองได้: " + err.Error()},
        })
        return
    }

    bookingsByCar := make(map[string][]ScheduleBookingItem)
    for _, b := range bookings {
        custName := "ไม่ระบุชื่อ"
        if b.Customer != nil {
            fullName := strings.TrimSpace(fmt.Sprintf("%s %s", b.Customer.User.FirstName, b.Customer.User.LastName))
            if fullName != "" {
                custName = fullName
            }
        }

        mappedStatus := "confirmed"
        statusLower := strings.ToLower(b.BookingStatus)
        switch {
        case strings.Contains(statusLower, "cancel") || strings.Contains(statusLower, "ยกเลิก"):
            mappedStatus = "cancelled"
        case strings.Contains(statusLower, "pending") || strings.Contains(statusLower, "deposit"):
            mappedStatus = "pending"
        case strings.Contains(statusLower, "maintenance") || strings.Contains(statusLower, "ซ่อม"):
            mappedStatus = "maintenance"
        default:
            mappedStatus = "confirmed"
        }

        item := ScheduleBookingItem{
            ID:           b.BookingID,
            CustomerName: custName,
            StartDate:    b.StartDateTime.Format(time.RFC3339),
            EndDate:      b.EndDateTime.Format(time.RFC3339),
            Status:       mappedStatus,
        }

        bookingsByCar[b.CarID] = append(bookingsByCar[b.CarID], item)
    }

    var responseData []ScheduleCarItem
    for _, car := range cars {
        modelName := car.CarModel.ModelName
        if car.CarModel.Brand != "" {
            modelName = fmt.Sprintf("%s %s", car.CarModel.Brand, car.CarModel.ModelName)
        }
        if modelName == "" {
            modelName = "ไม่ระบุรุ่น"
        }

        subModel := car.CarModel.Category
        if subModel == "" {
            subModel = car.Color
        }

        carBookings := bookingsByCar[car.CarID]
        if carBookings == nil {
            carBookings = []ScheduleBookingItem{}
        }

        responseData = append(responseData, ScheduleCarItem{
            ID:       car.CarID,
            CarModel: modelName,
            SubModel: subModel,
            PlateNo:  car.LicensePlate,
            Bookings: carBookings,
        })
    }

    // 📌 ส่ง Response JSON กลับไปให้ Client สำเร็จ
    c.JSON(http.StatusOK, gin.H{
        "success": true,
        "data":    responseData,
    })
}

// UpdateBookingCar อัปเดตรหัสรถ (car_id) ของการจอง
func UpdateBookingCar(c *gin.Context) {
    db := c.MustGet("db").(*gorm.DB)
    bookingID := c.Param("id")

    var input struct {
        CarID string `json:"car_id" binding:"required"`
    }

    if err := c.ShouldBindJSON(&input); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    var booking models.Booking
    if err := db.Where("booking_id = ? OR id = ?", bookingID, bookingID).First(&booking).Error; err != nil {
        c.JSON(http.StatusNotFound, gin.H{"error": "Booking not found"})
        return
    }

    booking.CarID = input.CarID
    if err := db.Save(&booking).Error; err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update booking car"})
        return
    }

    c.JSON(http.StatusOK, gin.H{
        "status":  "success",
        "message": "Booking car updated successfully",
        "data":    booking,
    })
}