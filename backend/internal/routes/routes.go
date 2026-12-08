// backend/internal/routes/routes.go
package routes

import (
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/SA-1-69/T05/backend/internal/config"
	"github.com/SA-1-69/T05/backend/internal/controllers"
	"github.com/SA-1-69/T05/backend/internal/middleware"
	"github.com/SA-1-69/T05/backend/internal/utils"
)

// SetupRouter initializes the Gin engine with middlewares, health check, and route groups.
func SetupRouter(db *gorm.DB, cfg *config.Config) *gin.Engine {
	router := gin.Default()
	router.Use(gin.Recovery())
	router.Use(middleware.CORSMiddleware())

	// 📌 1. เปิด Static Route เพื่อให้เข้าถึงไฟล์รูปภาพในโฟลเดอร์ ./uploads ได้
	router.Static("/uploads", "./uploads")

	// 📌 ส่งตัวแปร db เข้า Gin Context เพื่อให้ controllers ดึงไปใช้ได้ทุกฟังก์ชัน
	router.Use(func(c *gin.Context) {
		c.Set("db", db)
		c.Next()
	})

	// Health check endpoint
	router.GET("/api/health", func(c *gin.Context) {
		routerName := c
		routerName.JSON(200, gin.H{
			"status":  "success",
			"message": "Car Rental Backend is Running! 🚀",
		})
	})

	jwtProvider := utils.NewJWTProvider(cfg.JWTSecret, cfg.JWTExpiresIn)
	authController := controllers.NewAuthController(db, jwtProvider)
	userController := controllers.NewUserController(db)
	locationController := controllers.NewLocationController(db)

	carController := controllers.NewCarController(db)
	carModelController := controllers.NewCarModelController(db)
	maintenanceRecordController := controllers.NewMaintenanceRecordController(db)
	insurancePolicyController := controllers.NewInsurancePolicyController(db)

	SetupAuthRoutes(router, authController, userController, jwtProvider)
	SetupCustomerRoutes(router, db)
	SetupLocationRoutes(router, locationController)
	SetupContractRoutes(router)
	SetupBookingRoutes(router)
	SetupCarRoutes(router, carController)
	SetupCarModelRoutes(router, carModelController)
	SetupMaintenanceRecordRoutes(router, maintenanceRecordController)
	SetupInsurancePolicyRoutes(router, insurancePolicyController)
	SetupBookingRequestRoutes(router)
	SetupAccidentRoutes(router, db, jwtProvider)
	SetupPromotionRoutes(router, db)
	SetupPricingPolicyRoutes(router, db, jwtProvider)
	SetupCarReturnRoutes(router)          // SetupRouter FAH
	SetupDrivingLicenseRoutes(router, db) // 📌 เพิ่มเรียกใช้งาน Driving License Routes
	SetupDashboardRoutes(router)          // 📌 เติมเรียกใช้งาน Dashboard
    SetupPaymentRoutes(router)

	return router
}

// SetupAuthRoutes registers authentication and user management routes.
func SetupAuthRoutes(
	router *gin.Engine,
	authController *controllers.AuthController,
	userController *controllers.UserController,
	jwtProvider utils.JWTProvider,
) {
	api := router.Group("/api/v1")
	{
		// Public Auth Routes
		auth := api.Group("/auth")
		{
			auth.POST("/register", authController.Register)
			auth.POST("/login", authController.Login)
		}

		// Protected User Routes
		users := api.Group("/users")
		users.Use(middleware.JWTAuthMiddleware(jwtProvider))
		{
			users.GET("/profile", userController.GetProfile)
			users.PUT("/profile", userController.UpdateProfile)
			users.DELETE("/profile", userController.DeleteUser)
			users.GET(
				"",
				middleware.RequireRole("Manager"),
				userController.GetAllUsers,
			)
			users.GET(
				"/:id",
				middleware.RequireRole("Manager"),
				userController.GetUserByID,
			)
		}
	}
}

// SetupCustomerRoutes registers customer routes.
func SetupCustomerRoutes(router *gin.Engine, db *gorm.DB) {
	api := router.Group("/api")
	{
		customers := api.Group("/customers")
		{
			customers.GET("/by-user/:user_id", controllers.GetCustomerByUserID(db))
			customers.PUT("/:customer_id", controllers.UpdateCustomerInfo(db))
		}
	}
}

// SetupBookingRoutes registers booking routes.
func SetupBookingRoutes(router *gin.Engine) {
	api := router.Group("/api/v1")
	{
		bookings := api.Group("/bookings")
		{
			bookings.GET("", controllers.GetAllBookingRequests)
			bookings.POST("", controllers.CreateBooking)
			bookings.POST("/quote", controllers.GetBookingQuote)

			// 📌 ย้าย static route /check-availability ขึ้นก่อน param /:id
			bookings.GET("/check-availability", controllers.CheckAvailability)

			// 📌 เพิ่ม Route สำหรับหน้าตาราง Timeline ปฏิทินจองรถ (วางก่อน /:id)
			bookings.GET("/schedule", controllers.GetBookingSchedule)

			bookings.GET("/:id", controllers.GetBookingByID)
			bookings.PATCH("/:id/payment", controllers.UpdateContractPayment)
			bookings.PATCH("/:id/cancel", controllers.CancelBooking)
			
			// 📌 เพิ่ม Route สำหรับอัปเดต car_id ของการจอง (รองรับการกดอนุมัติเปลี่ยนรถ)
			bookings.PATCH("/:id", controllers.UpdateBookingCar)
			bookings.PUT("/:id", controllers.UpdateBookingCar)
		}
	}
}

// SetupLocationRoutes registers location routes.
func SetupLocationRoutes(router *gin.Engine, locationController *controllers.LocationController) {
	api := router.Group("/api/v1")
	{
		locations := api.Group("/locations")
		{
			locations.GET("", locationController.GetLocations)
		}
	}

	router.GET("/api/locations", locationController.GetLocations)
}

// SetupContractRoutes registers rental contract routes.
func SetupContractRoutes(router *gin.Engine) {
	api := router.Group("/api")
	{
		contracts := api.Group("/contracts")
		{
			contracts.GET("", controllers.GetAllRentalContracts)
			contracts.GET("/:id", controllers.GetRentalContractByID)
			contracts.POST("", controllers.CreateRentalContract)
			contracts.PUT("/:id", controllers.UpdateRentalContract)
			contracts.PATCH("/:id/status", controllers.UpdateContractStatus)
			contracts.PATCH("/:id/payment", controllers.UpdateContractPayment)
		}
	}
}

// SetupAccidentRoutes registers routes for accident reporting and searching.
func SetupAccidentRoutes(
	router *gin.Engine,
	db *gorm.DB,
	jwtProvider utils.JWTProvider,
) {
	api := router.Group("/api")
	{
		// ค้นหารถ / ผู้เช่า
		api.GET("/search-booking", controllers.SearchBookingInfo)
		// สร้าง Incident
		api.POST("/incidents", controllers.CreateIncident(db))
		// อัปเดต Incident
		api.PATCH("/incidents/:id", controllers.UpdateIncident(db))
		// เพิ่มรูป Incident
		api.POST("/incidents/:id/images", controllers.AddIncidentImages(db))
		// ดึง Incident ทั้งหมด
		api.GET("/incidents", controllers.GetIncidents(db))
		api.GET("/incidents/:id/review", controllers.GetIncidentReview(db))
		// ดึง Incident รายตัว
		api.GET("/incidents/:id", controllers.GetIncidentByID(db))
		api.POST(
			"/claims/review",
			middleware.JWTAuthMiddleware(jwtProvider),
			middleware.RequireInsuranceOfficer(db),
			controllers.SaveClaimReview(db),
		)
	}
}

// SetupCarRoutes registers car inventory CRUD routes.
func SetupCarRoutes(router *gin.Engine, carController *controllers.CarController) {
	api := router.Group("/api/v1")
	{
		cars := api.Group("/cars")
		{
			cars.GET("", carController.GetCars)
			cars.GET("/:id", carController.GetCarByID)
			cars.POST("", carController.CreateCar)
			cars.PUT("/:id", carController.UpdateCar)
			cars.DELETE("/:id", carController.DeleteCar)
		}
	}
}

// SetupCarModelRoutes registers car model CRUD routes.
func SetupCarModelRoutes(router *gin.Engine, carModelController *controllers.CarModelController) {
	api := router.Group("/api/v1")
	{
		carModels := api.Group("/car-models")
		{
			carModels.GET("", carModelController.GetCarModels)
			carModels.POST("", carModelController.CreateCarModel)
			carModels.PUT("/:id", carModelController.UpdateCarModel)
		}
	}
}

// SetupMaintenanceRecordRoutes registers maintenance inspection routes.
func SetupMaintenanceRecordRoutes(router *gin.Engine, maintenanceRecordController *controllers.MaintenanceRecordController) {
	api := router.Group("/api/v1")
	{
		maintenanceRecords := api.Group("/maintenance-records")
		{
			maintenanceRecords.GET("", maintenanceRecordController.GetMaintenanceRecords)
			maintenanceRecords.POST("", maintenanceRecordController.CreateMaintenanceRecord)
		}
	}
}

// SetupInsurancePolicyRoutes registers insurance policy CRUD routes.
func SetupInsurancePolicyRoutes(router *gin.Engine, insurancePolicyController *controllers.InsurancePolicyController) {
	api := router.Group("/api/v1")
	{
		insurancePolicies := api.Group("/insurance-policies")
		{
			insurancePolicies.GET("", insurancePolicyController.GetInsurancePolicies)
			insurancePolicies.GET("/:id", insurancePolicyController.GetInsurancePolicyByID)
			insurancePolicies.POST("", insurancePolicyController.CreateInsurancePolicy)
			insurancePolicies.PUT("/:id", insurancePolicyController.UpdateInsurancePolicy)
			insurancePolicies.DELETE("/:id", insurancePolicyController.DeleteInsurancePolicy)
		}
	}
}

// SetupBookingRequestRoutes registers booking request routes.
func SetupBookingRequestRoutes(router *gin.Engine) {
	api := router.Group("/api")
	{
		requests := api.Group("/booking-requests")
		{
			requests.GET("", controllers.GetAllBookingRequests)
			requests.POST("", controllers.CreateBookingRequest)
			requests.PATCH("/:id/approval", controllers.ProcessBookingApproval)
		}
	}
}

// SetupPromotionRoutes registers promotion management routes.
func SetupPromotionRoutes(router *gin.Engine, db *gorm.DB) {
	api := router.Group("/api")
	{
		promotions := api.Group("/promotions")
		{
			promotions.GET("", controllers.GetAllPromotions(db))
			promotions.GET("/available", controllers.GetAvailablePromotions(db))
			promotions.POST("/validate", controllers.ValidatePromotion(db))
			promotions.GET("/:id", controllers.GetPromotionByID(db))
			promotions.POST("", controllers.CreatePromotion(db))
			promotions.PUT("/:id", controllers.UpdatePromotion(db))
			promotions.DELETE("/:id", controllers.DeletePromotion(db))
		}
	}
}

// SetupCarReturnRoutes registers car return and inspection routes. FAH
func SetupCarReturnRoutes(router *gin.Engine) {
	api := router.Group("/api")
	{
		api.POST("/car-returns", controllers.CreateCarReturn)
	}
}

// SetupDrivingLicenseRoutes registers driving license management routes.
func SetupDrivingLicenseRoutes(router *gin.Engine, db *gorm.DB) {
	api := router.Group("/api")
	{
		api.POST("/driving-licenses", controllers.CreateOrUpdateDrivingLicense(db))
		api.GET("/driving-licenses/customer/:customer_id", controllers.GetDrivingLicenseByCustomerID(db)) // 📌 เพิ่ม Route ดึงข้อมูล
	}
}

// SetupDashboardRoutes registers dashboard management and analytic routes.
func SetupDashboardRoutes(router *gin.Engine) {
	api := router.Group("/api/v1")
	{
		dashboard := api.Group("/dashboard")
		{
			dashboard.GET("/summary", controllers.GetDashboardSummary)
		}
	}
}

// SetupPricingPolicyRoutes registers pricing policy CRUD routes (Manager only for write).
func SetupPricingPolicyRoutes(router *gin.Engine, db *gorm.DB, jwtProvider utils.JWTProvider) {
	api := router.Group("/api")
	{
		policies := api.Group("/pricing-policies")
		{
			// GET endpoints are public/read-only as requested
			policies.GET("", controllers.GetAllPricingPolicies(db))
			policies.GET("/:id", controllers.GetPricingPolicyByID(db))

			// Write endpoints require JWT and Manager role
			policies.POST("", middleware.JWTAuthMiddleware(jwtProvider), middleware.RequireRole("Manager"), controllers.CreatePricingPolicy(db))
			policies.PUT("/:id", middleware.JWTAuthMiddleware(jwtProvider), middleware.RequireRole("Manager"), controllers.UpdatePricingPolicy(db))
			policies.DELETE("/:id", middleware.JWTAuthMiddleware(jwtProvider), middleware.RequireRole("Manager"), controllers.DeletePricingPolicy(db))
		}
	}
} // 📌 ต้องใส่ปีกกาปิดฟังก์ชัน SetupPricingPolicyRoutes ตรงนี้ให้เรียบร้อยก่อน

// SetupPaymentRoutes registers payment history routes.
func SetupPaymentRoutes(router *gin.Engine) {
	api := router.Group("/api")
	{
		api.GET("/payments", controllers.GetPaymentHistory)
	}
}
