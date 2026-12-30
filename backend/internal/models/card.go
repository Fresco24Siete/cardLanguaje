package models

import "time"

type Card struct {
	ID          int64     `json:"id"`
	FrontText   string    `json:"front_text"`
	BackText    string    `json:"back_text"`
	Language    string    `json:"language"`
	ExampleText string    `json:"example_text"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type CreateCardInput struct {
	FrontText   string `json:"front_text" binding:"required"`
	BackText    string `json:"back_text" binding:"required"`
	Language    string `json:"language" binding:"required"`
	ExampleText string `json:"example_text"`
}
