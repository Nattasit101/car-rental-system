package dto

type CreatePromotionRequest struct {
	PromotionCode string `json:"promotion_code" binding:"required"`
	PromotionName string `json:"promotion_name" binding:"required"`

	// เงื่อนไขการรับสิทธิ์
	// ALL, NEW_CUSTOMER, EXISTING_CUSTOMER
	EligibilityType string `json:"eligibility_type" binding:"required"`

	// ส่วนลด (%)
	RentalDiscountRate  float64 `json:"rental_discount_rate"`
	DepositDiscountRate float64 `json:"deposit_discount_rate"`
	PenaltyDiscountRate float64 `json:"penalty_discount_rate"`

	// ระยะเวลาโปรโมชั่น
	StartDate string `json:"start_date" binding:"required"`
	EndDate   string `json:"end_date" binding:"required"`

	// รถที่ใช้โปรโมชั่นได้
	ApplyToAllCarModels bool     `json:"apply_to_all_car_models"`
	CarModelIDs         []string `json:"car_model_ids"`
}

type UpdatePromotionRequest struct {
	PromotionCode string `json:"promotion_code" binding:"required"`
	PromotionName string `json:"promotion_name" binding:"required"`

	// เงื่อนไขการรับสิทธิ์
	// ALL, NEW_CUSTOMER, EXISTING_CUSTOMER
	EligibilityType string `json:"eligibility_type" binding:"required"`

	// ส่วนลด (%)
	RentalDiscountRate  float64 `json:"rental_discount_rate"`
	DepositDiscountRate float64 `json:"deposit_discount_rate"`
	PenaltyDiscountRate float64 `json:"penalty_discount_rate"`

	// ระยะเวลาโปรโมชั่น
	StartDate string `json:"start_date" binding:"required"`
	EndDate   string `json:"end_date" binding:"required"`

	// รถที่ใช้โปรโมชั่นได้
	ApplyToAllCarModels bool     `json:"apply_to_all_car_models"`
	CarModelIDs         []string `json:"car_model_ids"`
}

type ValidatePromotionRequest struct {
	PromotionCode string `json:"promotion_code" binding:"required"`
	CustomerID    string `json:"customer_id" binding:"required"`
	CarModelID    string `json:"car_model_id" binding:"required"`
	BookingDate   string `json:"booking_date" binding:"required"`
}