package controllers

import (
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"
	"gorm.io/gorm"

	"github.com/SA-1-69/T05/backend/internal/dto"
	"github.com/SA-1-69/T05/backend/internal/models"
	"github.com/SA-1-69/T05/backend/internal/utils"
)

const (
	msgValidationError    = "validation error"
	msgRegistrationFailed = "registration failed"
	msgLoginFailed        = "login failed"
)

// AuthController manages authentication endpoints.
type AuthController struct {
	db          *gorm.DB
	jwtProvider utils.JWTProvider
	validate    *validator.Validate
}

// NewAuthController creates a new AuthController.
func NewAuthController(db *gorm.DB, jwtProvider utils.JWTProvider) *AuthController {
	return &AuthController{
		db:          db,
		jwtProvider: jwtProvider,
		validate:    validator.New(),
	}
}

// Register creates a new user account.
func (h *AuthController) Register(c *gin.Context) {
	var payload dto.RegisterRequest
	if err := c.ShouldBindJSON(&payload); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "invalid request payload", err.Error())
		return
	}

	if err := h.validate.Struct(payload); err != nil {
		utils.JSONError(c, http.StatusBadRequest, msgValidationError, err.Error())
		return
	}

	existing, err := h.findByEmail(payload.Email)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, msgRegistrationFailed, err.Error())
		return
	}
	if existing != nil {
		utils.JSONError(c, http.StatusBadRequest, msgRegistrationFailed, "email already registered")
		return
	}

	hashedPassword, err := utils.HashPassword(payload.Password)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, msgRegistrationFailed, err.Error())
		return
	}

	userType := "Member"
	role := "Customer"

	customUserID := fmt.Sprintf("U%d", time.Now().UnixNano()%100000000)
	user := &models.User{
		UserID:      customUserID,
		FirstName:   payload.FirstName,
		LastName:    payload.LastName,
		Email:       strings.ToLower(strings.TrimSpace(payload.Email)),
		Password:    &hashedPassword,
		Gender:      payload.Gender,
		PhoneNumber: payload.PhoneNumber,
		UserType:    userType,
		Role:        role,
	}

	// ใช้ Transaction ในการบันทึกข้อมูล
	err = h.db.Transaction(func(tx *gorm.DB) error {
		// สร้าง User
		if err := tx.Create(user).Error; err != nil {
			return err
		}

		// ถ้า Role เป็น Customer ให้สร้าง Record ในตาราง customers
		if user.Role == "Customer" {
			customCustomerID := fmt.Sprintf("CUST%d", time.Now().UnixNano()%100000000)
			customer := &models.Customer{
				CustomerID: customCustomerID,
				UserID:     user.UserID,
			}
			if err := tx.Create(customer).Error; err != nil {
				return err
			}
		}

		// ถ้า Role เป็น Employee ให้สร้าง Record ในตาราง employees อัตโนมัติ
		if user.Role == "Employee" {
			customEmployeeID := fmt.Sprintf("EMP%d", time.Now().UnixNano()%100000000)
			employee := &models.Employee{
				User:       *user,
				EmployeeID: customEmployeeID,
				Position:   "Staff",
			}
			if err := tx.Create(employee).Error; err != nil {
				return err
			}
		}

		return nil
	})

	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, msgRegistrationFailed, err.Error())
		return
	}

	token, err := h.jwtProvider.GenerateToken(user.ID, user.UserID, user.Role, user.Email)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, msgRegistrationFailed, err.Error())
		return
	}

	utils.JSONSuccess(c, http.StatusCreated, dto.AuthResponse{
		Token: token,
		User:  mapUserToResponse(h.db, user),
	})
}

// Login authenticates a user and returns a JWT token.
func (h *AuthController) Login(c *gin.Context) {
	var payload dto.LoginRequest
	if err := c.ShouldBindJSON(&payload); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "invalid request payload", err.Error())
		return
	}

	if err := h.validate.Struct(payload); err != nil {
		utils.JSONError(c, http.StatusBadRequest, msgValidationError, err.Error())
		return
	}

	user, err := h.findByEmail(payload.Email)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, msgLoginFailed, err.Error())
		return
	}
	if user == nil || user.Password == nil {
		utils.JSONError(c, http.StatusUnauthorized, msgLoginFailed, "invalid email or password")
		return
	}

	// เปรียบเทียบรหัสผ่าน
	if err := utils.ComparePassword(*user.Password, payload.Password); err != nil {
		utils.JSONError(c, http.StatusUnauthorized, msgLoginFailed, "invalid email or password")
		return
	}

	token, err := h.jwtProvider.GenerateToken(user.ID, user.UserID, user.Role, user.Email)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, msgLoginFailed, err.Error())
		return
	}

	utils.JSONSuccess(c, http.StatusOK, dto.AuthResponse{
		Token: token,
		User:  mapUserToResponse(h.db, user),
	})
}

func (h *AuthController) findByEmail(email string) (*models.User, error) {
	var user models.User
	err := h.db.Where("email = ?", email).First(&user).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &user, nil
}
