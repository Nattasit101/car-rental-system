package middleware

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"github.com/SA-1-69/T05/backend/internal/utils"
)

func RequireRole(allowedRoles ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		role, ok := utils.GetRoleFromContext(c)

		if !ok {
			utils.JSONError(
				c,
				http.StatusUnauthorized,
				"authorization required",
				"user role missing from token",
			)
			c.Abort()
			return
		}

		for _, allowedRole := range allowedRoles {
			if role == allowedRole {
				c.Next()
				return
			}
		}

		utils.JSONError(
			c,
			http.StatusForbidden,
			"permission denied",
			"you do not have permission to access this resource",
		)

		c.Abort()
	}
}