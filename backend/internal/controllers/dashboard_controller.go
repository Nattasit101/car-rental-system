package controllers

import (
	"net/http"
	"time"

	"github.com/SA-1-69/T05/backend/internal/dto"
	"github.com/SA-1-69/T05/backend/internal/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// GetDashboardSummary ดึงข้อมูลสถิติภาพรวมสำหรับ Dashboard
func GetDashboardSummary(c *gin.Context) {
	// ดึง db connection จาก Gin context
	db := c.MustGet("db").(*gorm.DB)
	var response dto.DashboardSummaryResponse

	// 1. KPI & Fleet Metrics
	var totalCars, activeRentals int64
	db.Model(&models.Car{}).Count(&totalCars)
	db.Model(&models.RentalContract{}).Where("contract_status = ?", "Active").Count(&activeRentals)

	response.Metrics.TotalFleetCount = totalCars
	response.Metrics.ActiveRentalsCount = activeRentals
	if totalCars > 0 {
		response.Metrics.FleetUtilizationRate = (float64(activeRentals) / float64(totalCars)) * 100.0
	}

	// 2. Financial Metrics & Net Revenue
	var totalPaid, totalRefunded, baseFee float64
	db.Model(&models.Payment{}).Where("payment_status = ?", "Paid").Select("COALESCE(SUM(total_amount), 0)").Scan(&totalPaid)
	db.Model(&models.Refund{}).Where("refund_status = ?", "Completed").Select("COALESCE(SUM(refund_amount), 0)").Scan(&totalRefunded)
	db.Model(&models.RentalContract{}).Select("COALESCE(SUM(base_rental_fee), 0)").Scan(&baseFee)

	response.Metrics.TotalNetRevenue = totalPaid - totalRefunded
	response.RevenueStream.BaseRentalRevenue = baseFee
	response.RevenueStream.TotalRefunded = totalRefunded

	// Additional Fees
	type FeeSum struct {
		Late   float64
		Fuel   float64
		Damage float64
	}
	var fees FeeSum
	db.Model(&models.AdditionalFeeCalculation{}).
		Select("COALESCE(SUM(late_fee), 0) as late, COALESCE(SUM(fuel_fee), 0) as fuel, COALESCE(SUM(damage_fee), 0) as damage").
		Scan(&fees)
	response.RevenueStream.TotalLateFee = fees.Late
	response.RevenueStream.TotalFuelFee = fees.Fuel
	response.RevenueStream.TotalDamageFee = fees.Damage

	// Payment Method Distribution
	type PayMethodResult struct {
		PaymentMethod string
		Total         float64
	}
	var payResults []PayMethodResult
	db.Model(&models.Payment{}).
		Where("payment_status = ?", "Paid").
		Select("payment_method, COALESCE(SUM(total_amount), 0) as total").
		Group("payment_method").
		Scan(&payResults)

	response.RevenueStream.PaymentMethodSplit = make(map[string]float64)
	for _, p := range payResults {
		response.RevenueStream.PaymentMethodSplit[p.PaymentMethod] = p.Total
	}

	// 3. Fleet Distribution
	type GroupCount struct {
		Name  string
		Count int64
	}
	var statusCounts, categoryCounts []GroupCount
	db.Model(&models.Car{}).Select("status as name, count(*) as count").Group("status").Scan(&statusCounts)
	db.Table("cars").
		Joins("JOIN car_models ON car_models.car_model_id = cars.car_model_id").
		Select("car_models.category as name, count(cars.id) as count").
		Group("car_models.category").
		Scan(&categoryCounts)

	response.FleetOverview.StatusDistribution = make(map[string]int64)
	for _, s := range statusCounts {
		response.FleetOverview.StatusDistribution[s.Name] = s.Count
	}
	response.FleetOverview.CategoryDistribution = make(map[string]int64)
	for _, cat := range categoryCounts {
		response.FleetOverview.CategoryDistribution[cat.Name] = cat.Count
	}

	// Top Performing Models
	db.Table("bookings").
		Joins("JOIN car_models ON car_models.car_model_id = bookings.car_model_id").
		Select("car_models.model_name, car_models.brand, COALESCE(SUM(bookings.total_amount), 0) as total_revenue, count(bookings.id) as total_trips").
		Group("car_models.model_name, car_models.brand").
		Order("total_revenue DESC").
		Limit(5).
		Scan(&response.FleetOverview.TopRevenueModels)

	// 4. Customer & Location Insights
	db.Model(&models.User{}).Where("user_type = ?", "Member").Count(&response.CustomerInsights.MemberCount)
	db.Model(&models.User{}).Where("user_type = ?", "Guest").Count(&response.CustomerInsights.GuestCount)

	// Top Promotions
	db.Table("bookings").
		Joins("JOIN promotions ON promotions.promotion_id = bookings.promotion_id").
		Select("promotions.promotion_code, count(bookings.id) as used_count").
		Group("promotions.promotion_code").
		Order("used_count DESC").
		Limit(5).
		Scan(&response.CustomerInsights.TopPromotions)

	// Top Pickup Locations
	db.Table("bookings").
		Joins("JOIN locations ON locations.id = bookings.pickup_location_id").
		Select("locations.name as location_name, count(bookings.id) as booking_count").
		Group("locations.name").
		Order("booking_count DESC").
		Limit(5).
		Scan(&response.CustomerInsights.TopPickupLocations)

	// 5. Risk & Expiring Insurance Watchlist
	now := time.Now()
	firstOfMonth := time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, now.Location())
	db.Model(&models.IncidentReport{}).Where("date_time >= ?", firstOfMonth).Count(&response.RiskAndHealth.TotalIncidentsThisMonth)
	db.Model(&models.Claim{}).Where("status = ?", "Pending").Count(&response.RiskAndHealth.PendingClaimsCount)

	thirtyDaysLater := now.AddDate(0, 0, 30)
	db.Table("insurance_policies").
		Joins("JOIN cars ON cars.car_id = insurance_policies.car_id").
		Select("cars.license_plate, insurance_policies.insurance_company, insurance_policies.policy_no, insurance_policies.end_date").
		Where("insurance_policies.end_date BETWEEN ? AND ?", now, thirtyDaysLater).
		Scan(&response.RiskAndHealth.ExpiringInsurances)

	// 6. Action Items (Tasks pending approval/review)
	db.Model(&models.BankTransferPayment{}).Where("is_slip_verified = ?", false).Count(&response.PendingActions.UnverifiedSlipsCount)
	db.Model(&models.FineWaiverRequest{}).Where("request_status = ?", "Pending").Count(&response.PendingActions.PendingFineWaiversCount)
	db.Model(&models.ChangeOrCancellationRequest{}).Where("approval_status = ?", "Pending").Count(&response.PendingActions.PendingChangeCancelCount)
	db.Model(&models.Verification{}).Where("verification_status = ?", "Pending").Count(&response.PendingActions.PendingIdentityVerifCount)

	c.JSON(http.StatusOK, gin.H{
		"status":  "success",
		"message": "Dashboard summary retrieved successfully",
		"data":    response,
	})
}