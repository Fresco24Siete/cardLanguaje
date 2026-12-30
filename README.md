# CARDLENGUAJE

Aplicación de tarjetas de aprendizaje de idiomas con:

- **Backend:** Go + Gin + PostgreSQL (`pgx/v5`)
- **Frontend:** React + TypeScript + Vite
- **Infraestructura local:** Docker Compose

## Estructura del proyecto

```text
CARDLENGUAJE/
├── backend/
│   ├── cmd/api/main.go
│   ├── internal/
│   │   ├── config/
│   │   ├── database/
│   │   ├── handlers/
│   │   ├── models/
│   │   └── routes/
│   ├── migrations/001_init.sql
│   ├── Dockerfile
│   ├── .env.example
│   └── go.mod
├── frontend/
│   ├── src/
│   │   ├── services/api.ts
│   │   ├── types/card.ts
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── styles.css
│   ├── Dockerfile
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
└── docker-compose.yml
```

## Desarrollo local

### Opción 1: Docker Compose

```bash
docker compose up --build
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:8080/api/v1/health`
- PostgreSQL: `localhost:5432`

### Opción 2: Sin Docker

1. **PostgreSQL:** crea la base de datos `cardlenguaje` y ejecuta `backend/migrations/001_init.sql`.
2. **Backend (requiere Go 1.23+):**
   ```bash
   cd backend
   cp .env.example .env
   go mod tidy
   go run ./cmd/api
   ```
3. **Frontend (requiere Node 20+):**
   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm run dev
   ```

## Endpoints iniciales

- `GET /api/v1/health` — Estado de la API y conexión a PostgreSQL
- `GET /api/v1/cards` — Listar tarjetas
- `POST /api/v1/cards` — Crear tarjeta
- `DELETE /api/v1/cards/:id` — Eliminar tarjeta
