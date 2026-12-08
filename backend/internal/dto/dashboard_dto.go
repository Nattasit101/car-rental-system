package dto

import "time"

type DashboardSummaryResponse struct {
	Metrics         KPIMetrics             `json:"metrics"`
	RevenueStream   RevenueBreakdownDTO    `json:"revenue_stream"`
	FleetOverview   FleetOverviewDTO       `json:"fleet_overview"`
	CustomerInsights CustomerInsightsDTO   `json:"customer_insights"`
	RiskAndHealth   RiskAndHealthDTO       `json:"risk_and_health"`
	PendingActions  PendingActionsDTO      `json:"pending_actions"`
}

type KPIMetrics struct {
	TotalNetRevenue      float64 `json:"total_net_revenue"`
	ActiveRentalsCount   int64   `json:"active_rentals_count"`
	TotalFleetCount      int64   `json:"total_fleet_count"`
	FleetUtilizationRate float64 `json:"fleet_utilization_rate"` // % (e.g. 78.5)
}

type RevenueBreakdownDTO struct {
	BaseRentalRevenue float64            `json:"base_rental_revenue"`
	TotalLateFee      float64            `json:"total_late_fee"`
	TotalFuelFee      float64            `json:"total_fuel_fee"`
	TotalDamageFee    float64            `json:"total_damage_fee"`
	TotalRefunded     float64            `json:"total_refunded"`
	PaymentMethodSplit map[string]float64 `json:"payment_method_split"` // Cash, BankTransfer, CreditCard
}

type FleetOverviewDTO struct {
	StatusDistribution map[string]int64       `json:"status_distribution"` // Available, Rented, Maintenance
	CategoryDistribution map[string]int64     `json:"category_distribution"` // SEDAN, SUV, SPORT
	TopRevenueModels    []TopPerformingModel `json:"top_revenue_models"`
}

type TopPerformingModel struct {
	ModelName    string  `json:"model_name"`
	Brand        string  `json:"brand"`
	TotalRevenue float64 `json:"total_revenue"`
	TotalTrips   int64   `json:"total_trips"`
}

type CustomerInsightsDTO struct {
	MemberCount        int64            `json:"member_count"`
	GuestCount         int64            `json:"guest_count"`
	TopPromotions      []TopPromoDTO    `json:"top_promotions"`
	TopPickupLocations []LocationStatDTO `json:"top_pickup_locations"`
}

type TopPromoDTO struct {
	PromotionCode string `json:"promotion_code"`
	UsedCount     int64  `json:"used_count"`
}

type LocationStatDTO struct {
	LocationName string `json:"location_name"`
	BookingCount int64  `json:"booking_count"`
}

type RiskAndHealthDTO struct {
	TotalIncidentsThisMonth int64                  `json:"total_incidents_this_month"`
	PendingClaimsCount      int64                  `json:"pending_claims_count"`
	ExpiringInsurances      []ExpiringInsuranceDTO `json:"expiring_insurances"`
}

type ExpiringInsuranceDTO struct {
	LicensePlate     string    `json:"license_plate"`
	InsuranceCompany string    `json:"insurance_company"`
	PolicyNo         string    `json:"policy_no"`
	EndDate          time.Time `json:"end_date"`
}

type PendingActionsDTO struct {
	UnverifiedSlipsCount     int64 `json:"unverified_slips_count"`
	PendingFineWaiversCount  int64 `json:"pending_fine_waivers_count"`
	PendingChangeCancelCount int64 `json:"pending_change_cancel_count"`
	PendingIdentityVerifCount int64 `json:"pending_identity_verif_count"`
}