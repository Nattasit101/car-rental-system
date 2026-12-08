package middleware

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/SA-1-69/T05/backend/internal/models"
	"github.com/SA-1-69/T05/backend/internal/utils"
)

// RequireInsuranceOfficer checks if the authenticated user is an Employee with position "Insurance Officer".
func RequireInsuranceOfficer(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		activeDB := db
		if activeDB == nil {
			if dbVal, exists := c.Get("db"); exists {
				if gormDB, ok := dbVal.(*gorm.DB); ok {
					activeDB = gormDB
				}
			}
		}

		if activeDB == nil {
			utils.JSONError(
				c,
				http.StatusInternalServerError,
				"database connection unavailable",
				"failed to retrieve database handle",
			)
			c.Abort()
			return
		}

		customUserID, ok := utils.GetCustomUserIDFromContext(c)
		if !ok || customUserID == "" {
			userID, ok := utils.GetUserIDFromContext(c)
			if !ok {
				utils.JSONError(
					c,
					http.StatusUnauthorized,
					"authorization required",
					"user identity missing from token",
				)
				c.Abort()
				return
			}

			var user models.User
			if err := activeDB.First(&user, userID).Error; err != nil {
				utils.JSONError(
					c,
					http.StatusUnauthorized,
					"authorization required",
					"user not found",
				)
				c.Abort()
				return
			}
			customUserID = user.UserID
		}

		var employee models.Employee
		if err := activeDB.Where("user_id = ?", customUserID).First(&employee).Error; err != nil {
			utils.JSONError(
				c,
				http.StatusForbidden,
				"permission denied",
				"user is not an employee or position is not Insurance Officer",
			)
			c.Abort()
			return
		}

		if employee.Position != "Insurance Officer" {
			utils.JSONError(
				c,
				http.StatusForbidden,
				"permission denied",
				"only Insurance Officer can perform this action",
			)
			c.Abort()
			return
		}

		c.Next()
	}
}
