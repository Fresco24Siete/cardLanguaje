package main

import (
	"context"
	"log"

	"github.com/Fresco24Siete/CARDLENGUAJE/backend/internal/config"
	"github.com/Fresco24Siete/CARDLENGUAJE/backend/internal/database"
	"github.com/Fresco24Siete/CARDLENGUAJE/backend/internal/routes"
)

func main() {
	cfg := config.Load()

	ctx := context.Background()
	db, err := database.Connect(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("database connection error: %v", err)
	}
	defer db.Close()

	router := routes.SetupRouter(db, cfg.CORSOrigin)

	log.Printf("CARDLENGUAJE API running on :%s", cfg.Port)
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Fatalf("server error: %v", err)
	}
}
