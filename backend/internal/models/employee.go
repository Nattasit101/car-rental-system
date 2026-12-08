package models

type Employee struct {
	EmployeeID string `gorm:"size:50;primaryKey" json:"employee_id"`

	UserID string `gorm:"size:50;not null;uniqueIndex" json:"user_id"`
	User   User   `gorm:"foreignKey:UserID;references:UserID" json:"user"`

	Position string `gorm:"size:50;not null" json:"position"`
}