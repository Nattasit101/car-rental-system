package dto

// UserResponse defines the payload returned to API clients.
type UserResponse struct {
	ID          uint   `json:"id"`
	UserID      string `json:"user_id"`
	FirstName   string `json:"first_name"`
	LastName    string `json:"last_name"`
	Email       string `json:"email"`
	Gender      string `json:"gender"`
	PhoneNumber string `json:"phone_number"`
	UserType    string `json:"user_type"`
	Role        string `json:"role"`
	Position    string `json:"position,omitempty"`
	CreatedAt   string `json:"created_at"`
	UpdatedAt   string `json:"updated_at"`
}

// UpdateUserRequest defines allowed profile updates.
type UpdateUserRequest struct {
	FirstName   string `json:"first_name" validate:"omitempty,min=2,max=100"`
	LastName    string `json:"last_name" validate:"omitempty,min=2,max=100"`
	Email       string `json:"email" validate:"omitempty,email"`
	Password    string `json:"password" validate:"omitempty,min=6,max=72"`
	Gender      string `json:"gender" validate:"omitempty"`
	PhoneNumber string `json:"phone_number" validate:"omitempty,min=9,max=20"`
}
