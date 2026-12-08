package models

type Manager struct {
	ManagerID string `gorm:"size:50;primaryKey" json:"manager_id"`

	EmployeeID string   `gorm:"size:50;not null;uniqueIndex" json:"employee_id"`
	Employee   Employee `gorm:"foreignKey:EmployeeID;references:EmployeeID" json:"employee"`

	Branch string `gorm:"size:100;not null" json:"branch"`
}