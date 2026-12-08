package utils

import (
	"errors"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

const (
	ContextUserIDKey       = "user_id"
	ContextCustomUserIDKey = "custom_user_id"
	ContextRoleKey         = "role"
	ContextEmailKey        = "email"

	DefaultJWTSecret = "car_rental_jwt_secret_key_2026"
)

type JWTProvider struct {
	secret    string
	expiresIn time.Duration
}

type JWTClaims struct {
	UserID       uint   `json:"user_id"`
	CustomUserID string `json:"custom_user_id"`
	Role         string `json:"role"`
	Email        string `json:"email"`

	jwt.RegisteredClaims
}

func NewJWTProvider(secret string, expiresIn time.Duration) JWTProvider {
	if secret == "" {
		secret = DefaultJWTSecret
	}

	return JWTProvider{
		secret:    secret,
		expiresIn: expiresIn,
	}
}

func (p JWTProvider) GenerateToken(
	userID uint,
	customUserID string,
	role string,
	email string,
) (string, error) {

	now := time.Now().UTC()

	claims := JWTClaims{
		UserID:       userID,
		CustomUserID: customUserID,
		Role:         role,
		Email:        email,
		RegisteredClaims: jwt.RegisteredClaims{
			IssuedAt:  jwt.NewNumericDate(now),
			ExpiresAt: jwt.NewNumericDate(now.Add(p.expiresIn)),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)

	return token.SignedString([]byte(p.secret))
}

func (p JWTProvider) ParseToken(tokenString string) (*JWTClaims, error) {
	claims := &JWTClaims{}

	parsed, err := jwt.ParseWithClaims(
		tokenString,
		claims,
		func(token *jwt.Token) (interface{}, error) {

			// ต้องเป็น HS256 เท่านั้น
			if token.Method != jwt.SigningMethodHS256 {
				return nil, errors.New("unexpected signing method")
			}

			return []byte(p.secret), nil
		},
	)

	if err != nil {
		return nil, err
	}

	if !parsed.Valid {
		return nil, errors.New("invalid token")
	}

	return claims, nil
}

// GetUserIDFromContext reads the authenticated user's database ID.
func GetUserIDFromContext(c *gin.Context) (uint, bool) {
	raw, ok := c.Get(ContextUserIDKey)
	if !ok {
		return 0, false
	}

	userID, ok := raw.(uint)
	return userID, ok
}

// GetCustomUserIDFromContext reads the custom UserID.
func GetCustomUserIDFromContext(c *gin.Context) (string, bool) {
	raw, ok := c.Get(ContextCustomUserIDKey)
	if !ok {
		return "", false
	}

	customID, ok := raw.(string)
	return customID, ok
}

// GetRoleFromContext reads the user's role.
func GetRoleFromContext(c *gin.Context) (string, bool) {
	raw, ok := c.Get(ContextRoleKey)
	if !ok {
		return "", false
	}

	role, ok := raw.(string)
	return role, ok
}