package middleware

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"

	"github.com/SA-1-69/T05/backend/internal/utils"
)

func JWTAuthMiddleware(jwtProvider utils.JWTProvider) gin.HandlerFunc {
	return func(c *gin.Context) {

		authHeader := c.GetHeader("Authorization")

		if authHeader == "" {
			utils.JSONError(
				c,
				http.StatusUnauthorized,
				"authorization header missing",
				"provide Authorization: Bearer <token>",
			)
			c.Abort()
			return
		}

		const bearerPrefix = "Bearer "

		if !strings.HasPrefix(authHeader, bearerPrefix) {
			utils.JSONError(
				c,
				http.StatusUnauthorized,
				"invalid authorization header",
				"authorization type must be Bearer",
			)
			c.Abort()
			return
		}

		tokenString := strings.TrimSpace(
			strings.TrimPrefix(authHeader, bearerPrefix),
		)

		if tokenString == "" {
			utils.JSONError(
				c,
				http.StatusUnauthorized,
				"invalid token",
				"token is empty",
			)
			c.Abort()
			return
		}

		claims, err := jwtProvider.ParseToken(tokenString)

		if err != nil {
			utils.JSONError(
				c,
				http.StatusUnauthorized,
				"invalid token",
				err.Error(),
			)
			c.Abort()
			return
		}

		c.Set(utils.ContextUserIDKey, claims.UserID)
		c.Set(utils.ContextCustomUserIDKey, claims.CustomUserID)
		c.Set(utils.ContextRoleKey, claims.Role)
		c.Set(utils.ContextEmailKey, claims.Email)

		c.Next()
	}
}