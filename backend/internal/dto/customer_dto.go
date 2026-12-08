package dto

type UpdateCustomerInfoRequest struct {
	NationalID       string `json:"national_id"`
	DriverLicenseNo  string `json:"driver_license_no"`
	DriverLicenseExp string `json:"driver_license_exp"`
}