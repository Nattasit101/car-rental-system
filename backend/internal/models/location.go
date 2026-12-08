package models

import "gorm.io/gorm"

type Location struct {
    gorm.Model
    Name string `gorm:"size:100;not null;uniqueIndex" json:"name"`
}