package models

import "gorm.io/gorm"

type CarModel struct {
	gorm.Model
	CarModelID string `gorm:"size:50;not null;uniqueIndex" json:"car_model_id"`
	ModelName  string `gorm:"size:100;not null" json:"model_name"`
	Brand      string `gorm:"size:50;not null" json:"brand"`
	Capacity   int    `gorm:"not null" json:"capacity"` // Seat count
	Category   string `gorm:"size:50;not null" json:"category"` // SPORT, SUV, SEDAN, etc.

	// Relationships
	Cars       []Car       `gorm:"foreignKey:CarModelID;references:CarModelID" json:"cars,omitempty"`
	Promotions []Promotion `gorm:"many2many:promotion_car_models;" json:"promotions,omitempty"`
}