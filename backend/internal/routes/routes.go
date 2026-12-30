package routes

import (
	"github.com/Fresco24Siete/CARDLENGUAJE/backend/internal/handlers"
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
)

func SetupRouter(db *pgxpool.Pool, corsOrigin string) *gin.Engine {
	router := gin.Default()

	router.Use(cors.New(cors.Config{
		AllowOrigins:     []string{corsOrigin},
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		AllowCredentials: true,
	}))

	healthHandler := handlers.NewHealthHandler(db)
	cardHandler := handlers.NewCardHandler(db)

	api := router.Group("/api/v1")
	{
		api.GET("/health", healthHandler.Check)
		api.GET("/cards", cardHandler.List)
		api.POST("/cards", cardHandler.Create)
		api.PUT("/cards/:id", cardHandler.Update)
		api.PATCH("/cards/:id/review", cardHandler.Review)
		api.DELETE("/cards/:id", cardHandler.Delete)
	}

	return router
}
