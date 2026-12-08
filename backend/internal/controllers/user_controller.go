package controllers

import (
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"
	"gorm.io/gorm"

	"github.com/SA-1-69/T05/backend/internal/dto"
	"github.com/SA-1-69/T05/backend/internal/models"
	"github.com/SA-1-69/T05/backend/internal/utils"
)

// UserController manages user endpoints.
type UserController struct {
	db       *gorm.DB
	validate *validator.Validate
}

// NewUserController creates a new UserController.
func NewUserController(db *gorm.DB) *UserController {
	return &UserController{
		db:       db,
		validate: validator.New(),
	}
}

// GetProfile returns the current user's profile.
func (h *UserController) GetProfile(c *gin.Context) {
	userID, ok := utils.GetUserIDFromContext(c)
	if !ok {
		utils.JSONError(
			c,
			http.StatusUnauthorized,
			"authorization required",
			"user id missing from token",
		)
		return
	}

	user, err := h.findByID(userID)
	if err != nil {
		utils.JSONError(
			c,
			http.StatusInternalServerError,
			"failed to load profile",
			err.Error(),
		)
		return
	}

	if user == nil {
		utils.JSONError(
			c,
			http.StatusNotFound,
			"profile not found",
			"user not found",
		)
		return
	}

	response := gin.H{
		"user": mapUserToResponse(h.db, user),
	}

	// ==========================
	// Customer
	// ==========================
	if user.Role == "Customer" {
		var customer models.Customer

		err := h.db.
			Where("user_id = ?", user.UserID).
			First(&customer).Error

		if err == nil {
			response["customer"] = gin.H{
				"customer_id":        customer.CustomerID,
				"national_id":        customer.NationalID,
				"driver_license_no":  customer.DriverLicenseNo,
				"driver_license_exp": customer.DriverLicenseExp,
			}
		} else if !errors.Is(err, gorm.ErrRecordNotFound) {
			utils.JSONError(
				c,
				http.StatusInternalServerError,
				"failed to load customer profile",
				err.Error(),
			)
			return
		}
	}

	// ==========================
	// Employee
	// ==========================
	if user.Role == "Employee" {
		var employee models.Employee

		err := h.db.
			Where("user_id = ?", user.UserID).
			First(&employee).Error

		if err == nil {
			response["employee"] = gin.H{
				"employee_id": employee.EmployeeID,
				"position":    employee.Position,
			}
		} else if !errors.Is(err, gorm.ErrRecordNotFound) {
			utils.JSONError(
				c,
				http.StatusInternalServerError,
				"failed to load employee profile",
				err.Error(),
			)
			return
		}
	}

	// ==========================
	// Manager
	// ==========================
	if user.Role == "Manager" {
		var employee models.Employee

		err := h.db.
			Where("user_id = ?", user.UserID).
			First(&employee).Error

		if err == nil {
			response["employee"] = gin.H{
				"employee_id": employee.EmployeeID,
				"position":    employee.Position,
			}

			var manager models.Manager

			err = h.db.
				Where("employee_id = ?", employee.EmployeeID).
				First(&manager).Error

			if err == nil {
				response["manager"] = gin.H{
					"manager_id": manager.ManagerID,
					"branch":     manager.Branch,
				}
			} else if !errors.Is(err, gorm.ErrRecordNotFound) {
				utils.JSONError(
					c,
					http.StatusInternalServerError,
					"failed to load manager profile",
					err.Error(),
				)
				return
			}
		} else if !errors.Is(err, gorm.ErrRecordNotFound) {
			utils.JSONError(
				c,
				http.StatusInternalServerError,
				"failed to load employee profile",
				err.Error(),
			)
			return
		}
	}

	utils.JSONSuccess(c, http.StatusOK, response)
}

// UpdateProfile updates the current user's profile.
func (h *UserController) UpdateProfile(c *gin.Context) {
	userID, ok := utils.GetUserIDFromContext(c)
	if !ok {
		utils.JSONError(c, http.StatusUnauthorized, "authorization required", "user id missing from token")
		return
	}

	var payload dto.UpdateUserRequest
	if err := c.ShouldBindJSON(&payload); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "invalid request payload", err.Error())
		return
	}

	if err := h.validate.Struct(payload); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "validation error", err.Error())
		return
	}

	user, err := h.findByID(userID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "update failed", err.Error())
		return
	}
	if user == nil {
		utils.JSONError(c, http.StatusNotFound, "update failed", "user not found")
		return
	}

	normalizedEmail := strings.ToLower(strings.TrimSpace(payload.Email))

	if normalizedEmail != "" && normalizedEmail != user.Email {
		existing, err := h.findByEmail(normalizedEmail)
		if err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "update failed", err.Error())
			return
		}

		if existing != nil && existing.ID != user.ID {
			utils.JSONError(c, http.StatusBadRequest, "update failed", "email already in use")
			return
		}

		user.Email = normalizedEmail
	}

	if payload.FirstName != "" {
		user.FirstName = payload.FirstName
	}
	if payload.LastName != "" {
		user.LastName = payload.LastName
	}
	if payload.Password != "" {
		hashedPassword, err := utils.HashPassword(payload.Password)
		if err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "update failed", err.Error())
			return
		}
		user.Password = &hashedPassword
	}
	if payload.Gender != "" {
		user.Gender = payload.Gender
	}
	if payload.PhoneNumber != "" {
		user.PhoneNumber = payload.PhoneNumber
	}

	user.UpdatedAt = time.Now().UTC()
	if err := h.db.Save(user).Error; err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "update failed", err.Error())
		return
	}

	utils.JSONSuccess(c, http.StatusOK, mapUserToResponse(h.db, user))
}

// DeleteUser deletes the current user account.
func (h *UserController) DeleteUser(c *gin.Context) {
	userID, ok := utils.GetUserIDFromContext(c)
	if !ok {
		utils.JSONError(c, http.StatusUnauthorized, "authorization required", "user id missing from token")
		return
	}

	user, err := h.findByID(userID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "delete failed", err.Error())
		return
	}
	if user == nil {
		utils.JSONError(c, http.StatusNotFound, "delete failed", "user not found")
		return
	}

	if err := h.db.Delete(user).Error; err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "delete failed", err.Error())
		return
	}

	utils.JSONSuccess(c, http.StatusNoContent, nil)
}

// GetAllUsers returns a list of all users.
func (h *UserController) GetAllUsers(c *gin.Context) {
	var users []models.User
	if err := h.db.Find(&users).Error; err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "failed to load users", err.Error())
		return
	}

	responses := make([]dto.UserResponse, 0, len(users))
	for i := range users {
		responses = append(responses, mapUserToResponse(h.db, &users[i]))
	}

	utils.JSONSuccess(c, http.StatusOK, responses)
}

// GetUserByID returns a user by numeric ID or custom UserID.
func (h *UserController) GetUserByID(c *gin.Context) {
	idParam := c.Param("id")
	if idParam == "" {
		utils.JSONError(c, http.StatusBadRequest, "invalid user id", "path parameter id is required")
		return
	}

	var user *models.User
	if userID, err := strconv.ParseUint(idParam, 10, 64); err == nil {
		user, err = h.findByID(uint(userID))
		if err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "failed to load user", err.Error())
			return
		}
	} else {
		// หากไม่ใช่ตัวเลข ให้ลองค้นหาจาก custom UserID (เช่น U12345678)
		user, err = h.findByCustomUserID(idParam)
		if err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "failed to load user", err.Error())
			return
		}
	}

	if user == nil {
		utils.JSONError(c, http.StatusNotFound, "user not found", "no user exists with the given id")
		return
	}

	utils.JSONSuccess(c, http.StatusOK, mapUserToResponse(h.db, user))
}

func (h *UserController) findByID(id uint) (*models.User, error) {
	var user models.User
	err := h.db.First(&user, id).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &user, nil
}

func (h *UserController) findByCustomUserID(customUserID string) (*models.User, error) {
	var user models.User
	err := h.db.Where("user_id = ?", customUserID).First(&user).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &user, nil
}

func (h *UserController) findByEmail(email string) (*models.User, error) {
	var user models.User

	normalizedEmail := strings.ToLower(strings.TrimSpace(email))

	err := h.db.
		Where("LOWER(email) = ?", normalizedEmail).
		First(&user).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}

	return &user, nil
}

func mapUserToResponse(db *gorm.DB, user *models.User) dto.UserResponse {
	res := dto.UserResponse{
		ID:          user.ID,
		UserID:      user.UserID,
		FirstName:   user.FirstName,
		LastName:    user.LastName,
		Email:       user.Email,
		Gender:      user.Gender,
		PhoneNumber: user.PhoneNumber,
		UserType:    user.UserType,
		Role:        user.Role,
		CreatedAt:   user.CreatedAt.Format(time.RFC3339),
		UpdatedAt:   user.UpdatedAt.Format(time.RFC3339),
	}

	if (user.Role == "Employee" || user.Role == "Manager") && db != nil {
		var emp models.Employee
		if err := db.Where("user_id = ?", user.UserID).First(&emp).Error; err == nil {
			res.Position = emp.Position
		}
	}

	return res
}
