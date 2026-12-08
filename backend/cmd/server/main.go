package main

import (
	"fmt"
	"log"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"

	"github.com/SA-1-69/T05/backend/internal/config"
	"github.com/SA-1-69/T05/backend/internal/routes"
)

// CORSMiddleware ป้องกันปัญหาติด CORS จาก Frontend Vite: localhost:5173
func CORSMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
		c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization, accept, origin, Cache-Control, X-Requested-With")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT, PATCH, DELETE")

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	}
}

func main() {
	// โหลดไฟล์ .env (ถ้ามี)
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found, using environment variables or defaults")
	}

	// โหลดค่า Config
	cfg, err := config.LoadConfig()
	if err != nil {
		log.Fatalf("failed to load configuration: %v", err)
	}

	// เชื่อมต่อ Database และทำ AutoMigrate + Run Seeder
	db, err := config.ConnectDatabase(cfg)
	if err != nil {
		log.Fatalf("failed to connect to database: %v", err)
	}

	// สร้างตัวแปร router โดยใช้ Gin และผูก Routes ทั้งหมด
	router := routes.SetupRouter(db, cfg)

	// ตั้งค่า Port
	port := cfg.ServerPort
	if port == "" {
		port = "8080"
	}

	// รันเซิร์ฟเวอร์
	log.Printf("Server is running on port %s 🚗💨", port)
	if err := router.Run(fmt.Sprintf(":%s", port)); err != nil {
		log.Fatalf("failed to run server: %v", err)
	}
}