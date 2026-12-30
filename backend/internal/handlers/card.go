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

func (h *CardHandler) List(c *gin.Context) {
	rows, err := h.db.Query(
		c.Request.Context(),
		`SELECT id, front_text, back_text, language, example_text, created_at, updated_at
		 FROM cards
		 ORDER BY created_at DESC`,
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
			&card.FrontText,
			&card.BackText,
			&card.Language,
			&card.ExampleText,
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

	var card models.Card
	err := h.db.QueryRow(
		c.Request.Context(),
		`INSERT INTO cards (front_text, back_text, language, example_text)
		 VALUES ($1, $2, $3, $4)
		 RETURNING id, front_text, back_text, language, example_text, created_at, updated_at`,
		input.FrontText,
		input.BackText,
		input.Language,
		input.ExampleText,
	).Scan(
		&card.ID,
		&card.FrontText,
		&card.BackText,
		&card.Language,
		&card.ExampleText,
		&card.CreatedAt,
		&card.UpdatedAt,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create card"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"data": card})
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
