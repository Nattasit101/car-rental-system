package dto

type CreatePricingPolicyRequest struct {
	PolicyName  string  `json:"policy_name" binding:"required"`
	Category    string  `json:"category" binding:"required"`
	RentalRate  float64 `json:"rental_rate"`
	DepositRate float64 `json:"deposit_rate"`
	StartDate   string  `json:"start_date" binding:"required"` // YYYY-MM-DD
	EndDate     string  `json:"end_date" binding:"required"`   // YYYY-MM-DD
	Status      string  `json:"status"`                        // Active, Inactive
	Note        string  `json:"note"`
	ManagerID   string  `json:"manager_id" binding:"required"`
}

type UpdatePricingPolicyRequest struct {
	PolicyName  string  `json:"policy_name" binding:"required"`
	Category string `json:"category" binding:"required"`
	RentalRate  float64 `json:"rental_rate"`
	DepositRate float64 `json:"deposit_rate"`
	StartDate   string  `json:"start_date" binding:"required"` // YYYY-MM-DD
	EndDate     string  `json:"end_date" binding:"required"`   // YYYY-MM-DD
	Status      string  `json:"status"`                        // Active, Inactive
	Note        string  `json:"note"`
	ManagerID   string  `json:"manager_id" binding:"required"`
}
