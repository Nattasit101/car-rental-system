package dto

type CreateIncidentRequest struct {
	CarID       string `json:"car_id" binding:"required"`
	DateTime    string `json:"date_time" binding:"required"`
	Location    string `json:"location" binding:"required"`
	Description string `json:"description" binding:"required"`
	Type        string `json:"type" binding:"required"`
}

type AddIncidentImagesRequest struct {
	ImageURLs []string `json:"image_urls"`
}

type UpdateIncidentRequest struct {
	Location    string `json:"location"`
	Description string `json:"description"`
}