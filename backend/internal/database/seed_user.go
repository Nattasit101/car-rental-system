package database

import (
	"github.com/SA-1-69/T05/backend/internal/models"
	"github.com/SA-1-69/T05/backend/internal/utils"
	"gorm.io/gorm"
)

func SeedUsers(db *gorm.DB) {
	hashedPassword, err := utils.HashPassword("12345678")
	if err != nil {
		panic(err)
	}

	// =====================================
	// MANAGER : User
	// =====================================
	managerUser := models.User{
		UserID:      "EMP-MGR-001",
		Email:       "manager@test.com",
		Password:    &hashedPassword,
		FirstName:   "manager",
		LastName:    "test",
		Gender:      "Male",
		PhoneNumber: "0801112222",
		UserType:    "Member",
		Role:        "Manager",
	}

	db.Where("user_id = ?", managerUser.UserID).
		Assign(managerUser).
		FirstOrCreate(&managerUser)

	// =====================================
	// MANAGER : Employee
	// =====================================
	managerEmployee := models.Employee{
		EmployeeID: "MGR-001",
		UserID:     managerUser.UserID,
		Position:   "Manager",
	}

	db.Where("employee_id = ?", managerEmployee.EmployeeID).
		Assign(managerEmployee).
		FirstOrCreate(&managerEmployee)

	// =====================================
	// MANAGER
	// =====================================
	manager := models.Manager{
		ManagerID:  "MGR-001",
		EmployeeID: managerEmployee.EmployeeID,
		Branch:     "Main Branch",
	}

	db.Where("manager_id = ?", manager.ManagerID).
		Assign(manager).
		FirstOrCreate(&manager)

	// =====================================
	// EMPLOYEE : User
	// =====================================
	employeeUser := models.User{
		UserID:      "EMP-001",
		Email:       "employee@test.com",
		Password:    &hashedPassword,
		FirstName:   "employee",
		LastName:    "test",
		Gender:      "Female",
		PhoneNumber: "0869876543",
		UserType:    "Member",
		Role:        "Employee",
	}

	db.Where("user_id = ?", employeeUser.UserID).
		Assign(employeeUser).
		FirstOrCreate(&employeeUser)

	// =====================================
	// EMPLOYEE
	// =====================================
	employee := models.Employee{
		EmployeeID: "EMP-001",
		UserID:     employeeUser.UserID,
		Position:   "Service Staff",
	}

	db.Where("employee_id = ?", employee.EmployeeID).
		Assign(employee).
		FirstOrCreate(&employee)

	// =====================================
	// INSURANCE OFFICER : User
	// =====================================
	insuranceUser := models.User{
		UserID:      "EMP-INS-001",
		Email:       "insurance@test.com",
		Password:    &hashedPassword,
		FirstName:   "insurance",
		LastName:    "test",
		Gender:      "Male",
		PhoneNumber: "0809998888",
		UserType:    "Member",
		Role:        "Employee",
	}

	db.Where("user_id = ?", insuranceUser.UserID).
		Assign(insuranceUser).
		FirstOrCreate(&insuranceUser)

	// =====================================
	// INSURANCE OFFICER : Employee
	// =====================================
	insuranceEmployee := models.Employee{
		EmployeeID: "INS-001",
		UserID:     insuranceUser.UserID,
		Position:   "Insurance Officer",
	}

	db.Where("employee_id = ?", insuranceEmployee.EmployeeID).
		Assign(insuranceEmployee).
		FirstOrCreate(&insuranceEmployee)

	// =====================================
	// INSURANCE OFFICER
	// =====================================
	insuranceOfficer := models.InsuranceOfficer{
		Employee: insuranceEmployee,
	}

	db.Where("employee_id = ?", insuranceOfficer.EmployeeID).
		Assign(insuranceOfficer).
		FirstOrCreate(&insuranceOfficer)
}
