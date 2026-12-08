package dto

// RegisterRequest contains the fields needed to create a new user account.
type RegisterRequest struct {
	FirstName   string `json:"first_name" validate:"required,min=2,max=100"`
	LastName    string `json:"last_name" validate:"required,min=2,max=100"`
	Email       string `json:"email" validate:"required,email"`
	Password    string `json:"password" validate:"required,min=6,max=72"`
	Gender      string `json:"gender" validate:"required"`
	PhoneNumber string `json:"phone_number" validate:"required,min=9,max=20"`
	UserType    string `json:"user_type" validate:"omitempty"` // "Member", "Guest"
	Role        string `json:"role" validate:"omitempty"`      // "Customer", "Employee", "Manager"
}

// LoginRequest contains the fields needed for user login.
type LoginRequest struct {
	Email    string `json:"email" validate:"required,email"`
	Password string `json:"password" validate:"required"`
}

// AuthResponse contains the JWT token and user profile returned after auth.
type AuthResponse struct {
	Token string       `json:"token"`
	User  UserResponse `json:"user"`
}
