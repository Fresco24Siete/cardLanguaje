package models

import "time"

type Card struct {
	ID                 int64      `json:"id"`
	PresentForm        string     `json:"present_form"`
	PastForm           string     `json:"past_form"`
	PresentPerfectForm string     `json:"present_perfect_form"`
	Translation        string     `json:"translation"`
	VerbType       string     `json:"verb_type"`
	Pattern        string     `json:"pattern"`
	EdSound        string     `json:"ed_sound"`
	Note           string     `json:"note"`
	ExampleText    string     `json:"example_text"`
	ImageURL       string     `json:"image_url"`
	Status         string     `json:"status"`
	TimesReviewed  int        `json:"times_reviewed"`
	TimesCorrect   int        `json:"times_correct"`
	LastReviewedAt *time.Time `json:"last_reviewed_at,omitempty"`
	CreatedAt      time.Time  `json:"created_at"`
	UpdatedAt      time.Time  `json:"updated_at"`
}

type CreateCardInput struct {
	PresentForm        string `json:"present_form" binding:"required"`
	PastForm           string `json:"past_form" binding:"required"`
	PresentPerfectForm string `json:"present_perfect_form"`
	Translation        string `json:"translation" binding:"required"`
	VerbType    string `json:"verb_type"`
	Pattern     string `json:"pattern"`
	EdSound     string `json:"ed_sound"`
	Note        string `json:"note"`
	ExampleText string `json:"example_text"`
	ImageURL    string `json:"image_url"`
	Status      string `json:"status"`
}

type UpdateCardInput struct {
	PresentForm        *string `json:"present_form"`
	PastForm           *string `json:"past_form"`
	PresentPerfectForm *string `json:"present_perfect_form"`
	Translation        *string `json:"translation"`
	VerbType    *string `json:"verb_type"`
	Pattern     *string `json:"pattern"`
	EdSound     *string `json:"ed_sound"`
	Note        *string `json:"note"`
	ExampleText *string `json:"example_text"`
	ImageURL    *string `json:"image_url"`
	Status      *string `json:"status"`
}

type ReviewCardInput struct {
	Status  string `json:"status" binding:"required"`
	Correct bool   `json:"correct"`
}
