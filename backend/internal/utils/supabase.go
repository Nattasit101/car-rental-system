package utils

import (
	"bytes"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"os"
	"path/filepath"
	"time"
)

// UploadToSupabase อัปโหลดไฟล์ขึ้น Supabase และคืนค่าเป็น Public URL
func UploadToSupabase(fileHeader *multipart.FileHeader, folder string) (string, error) {
	supabaseURL := os.Getenv("SUPABASE_URL")
	supabaseKey := os.Getenv("SUPABASE_SECRET_KEY")
	bucketName := os.Getenv("SUPABASE_BUCKET")

	file, err := fileHeader.Open()
	if err != nil {
		return "", err
	}
	defer file.Close()

	// สร้างชื่อไฟล์แบบสุ่มตามเวลาเพื่อป้องกันการเขียนทับ
	ext := filepath.Ext(fileHeader.Filename)
	fileName := fmt.Sprintf("%s/%d%s", folder, time.Now().UnixNano(), ext)

	// แปลงไฟล์เป็น Buffer
	var buf bytes.Buffer
	if _, err := io.Copy(&buf, file); err != nil {
		return "", err
	}

	// เรียก REST API ของ Supabase Storage
	uploadURL := fmt.Sprintf("%s/storage/v1/object/%s/%s", supabaseURL, bucketName, fileName)
	req, err := http.NewRequest("POST", uploadURL, &buf)
	if err != nil {
		return "", err
	}

	req.Header.Set("Authorization", "Bearer "+supabaseKey)
	req.Header.Set("apikey", supabaseKey)
	req.Header.Set("Content-Type", fileHeader.Header.Get("Content-Type"))

	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK && resp.StatusCode != http.StatusCreated {
		body, _ := io.ReadAll(resp.Body)
		return "", fmt.Errorf("upload failed (%d): %s", resp.StatusCode, string(body))
	}

	// คืนค่า Public URL เต็มรูปแบบสำหรับนำไปบันทึกลง Database
	publicURL := fmt.Sprintf("%s/storage/v1/object/public/%s/%s", supabaseURL, bucketName, fileName)
	return publicURL, nil
}