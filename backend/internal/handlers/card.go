package handlers

import (
	"net/http"
	"strconv"

	"github.com/Fresco24Siete/CARDLENGUAJE/backend/internal/models"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
)

type CardHandler struct {
	db *pgxpool.Pool
}

func NewCardHandler(db *pgxpool.Pool) *CardHandler {
	return &CardHandler{db: db}
}

const cardColumns = `id, present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status, times_reviewed, times_correct, last_reviewed_at, created_at, updated_at`

func (h *CardHandler) List(c *gin.Context) {
	rows, err := h.db.Query(
		c.Request.Context(),
		`SELECT `+cardColumns+` FROM cards ORDER BY created_at DESC, id DESC`,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to list cards"})
		return
	}
	defer rows.Close()

	cards := make([]models.Card, 0)
	for rows.Next() {
		var card models.Card
		if err := rows.Scan(
			&card.ID,
			&card.PresentForm,
			&card.PastForm,
			&card.PresentPerfectForm,
			&card.Translation,
			&card.VerbType,
			&card.Pattern,
			&card.EdSound,
			&card.Note,
			&card.ExampleText,
			&card.ImageURL,
			&card.Status,
			&card.TimesReviewed,
			&card.TimesCorrect,
			&card.LastReviewedAt,
			&card.CreatedAt,
			&card.UpdatedAt,
		); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to scan card"})
			return
		}
		cards = append(cards, card)
	}

	c.JSON(http.StatusOK, gin.H{"data": cards})
}

func (h *CardHandler) Create(c *gin.Context) {
	var input models.CreateCardInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if input.VerbType == "" {
		input.VerbType = "irregular"
	}
	if input.Status == "" {
		input.Status = "En repaso"
	}

	var card models.Card
	err := h.db.QueryRow(
		c.Request.Context(),
		`INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
		 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
		 RETURNING `+cardColumns,
		input.PresentForm,
		input.PastForm,
		input.PresentPerfectForm,
		input.Translation,
		input.VerbType,
		input.Pattern,
		input.EdSound,
		input.Note,
		input.ExampleText,
		input.ImageURL,
		input.Status,
	).Scan(
		&card.ID,
		&card.PresentForm,
		&card.PastForm,
		&card.PresentPerfectForm,
		&card.Translation,
		&card.VerbType,
		&card.Pattern,
		&card.EdSound,
		&card.Note,
		&card.ExampleText,
		&card.ImageURL,
		&card.Status,
		&card.TimesReviewed,
		&card.TimesCorrect,
		&card.LastReviewedAt,
		&card.CreatedAt,
		&card.UpdatedAt,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create card"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"data": card})
}

func (h *CardHandler) Update(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid card id"})
		return
	}

	var input models.UpdateCardInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var card models.Card
	err = h.db.QueryRow(
		c.Request.Context(),
		`UPDATE cards
		 SET present_form = COALESCE($1, present_form),
		     past_form = COALESCE($2, past_form),
		     present_perfect_form = COALESCE($3, present_perfect_form),
		     translation = COALESCE($4, translation),
		     verb_type = COALESCE($5, verb_type),
		     pattern = COALESCE($6, pattern),
		     ed_sound = COALESCE($7, ed_sound),
		     note = COALESCE($8, note),
		     example_text = COALESCE($9, example_text),
		     image_url = COALESCE($10, image_url),
		     status = COALESCE($11, status),
		     updated_at = NOW()
		 WHERE id = $12
		 RETURNING `+cardColumns,
		input.PresentForm,
		input.PastForm,
		input.PresentPerfectForm,
		input.Translation,
		input.VerbType,
		input.Pattern,
		input.EdSound,
		input.Note,
		input.ExampleText,
		input.ImageURL,
		input.Status,
		id,
	).Scan(
		&card.ID,
		&card.PresentForm,
		&card.PastForm,
		&card.PresentPerfectForm,
		&card.Translation,
		&card.VerbType,
		&card.Pattern,
		&card.EdSound,
		&card.Note,
		&card.ExampleText,
		&card.ImageURL,
		&card.Status,
		&card.TimesReviewed,
		&card.TimesCorrect,
		&card.LastReviewedAt,
		&card.CreatedAt,
		&card.UpdatedAt,
	)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "card not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": card})
}

func (h *CardHandler) Review(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid card id"})
		return
	}

	var input models.ReviewCardInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	correctInc := 0
	if input.Correct {
		correctInc = 1
	}

	var card models.Card
	err = h.db.QueryRow(
		c.Request.Context(),
		`UPDATE cards
		 SET status = $1,
		     times_reviewed = times_reviewed + 1,
		     times_correct = times_correct + $2,
		     last_reviewed_at = NOW(),
		     updated_at = NOW()
		 WHERE id = $3
		 RETURNING `+cardColumns,
		input.Status,
		correctInc,
		id,
	).Scan(
		&card.ID,
		&card.PresentForm,
		&card.PastForm,
		&card.PresentPerfectForm,
		&card.Translation,
		&card.VerbType,
		&card.Pattern,
		&card.EdSound,
		&card.Note,
		&card.ExampleText,
		&card.ImageURL,
		&card.Status,
		&card.TimesReviewed,
		&card.TimesCorrect,
		&card.LastReviewedAt,
		&card.CreatedAt,
		&card.UpdatedAt,
	)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "card not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": card})
}

func (h *CardHandler) Delete(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid card id"})
		return
	}

	tag, err := h.db.Exec(c.Request.Context(), `DELETE FROM cards WHERE id = $1`, id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to delete card"})
		return
	}
	if tag.RowsAffected() == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "card not found"})
		return
	}

	c.Status(http.StatusNoContent)
}
