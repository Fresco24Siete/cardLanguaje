# CARDLENGUAJE

Entorno visual de entrenamiento para memorizar verbos en inglés (**Presente y Pasado**), con interfaz estilo **Liquid Glass**, iconos **Heroicons**, imágenes para los **111 verbos** (72 irregulares + 39 regulares) y repetición espaciada configurable.

- **Backend:** Go + Gin + PostgreSQL (`pgx/v5`)
- **Frontend:** React + TypeScript + Vite
- **Base de datos incluida:** `database/cardlenguaje_dump.sql` y migraciones automáticas con los 111 verbos precargados sin dominar (`En repaso`).

## Funcionalidades principales

- **Modo Solo Imagen (sin traducción):** muestra la ilustración en grande y te permite ingresar varios posibles verbos (en presente o pasado) para verificar cuáles coinciden.
- **Modo Flashcards y Modo Escritura:** practica Presente y Pasado con audio de pronunciación en inglés (`Web Speech API`) y texto con la palabra resaltada.
- **Frecuencia de verbos dominados:** configura cada cuántos verbos (5, 10, 15, 25 o no repetir) vuelven a aparecer los verbos que ya dominaste.
- **Subir imagen, palabra y texto:** agrega nuevos verbos o edita la imagen/texto de cualquiera existente.
- **Limpiar dominados y recuperar biblioteca:** vuelve a estudiar todos tus verbos cuando quieras sin perder tus imágenes.

## Desarrollo local

### Opción 1: Docker Compose (carga automática de la BD con los 111 verbos)

```bash
docker compose up --build
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:8080/api/v1/health`
- PostgreSQL: `localhost:5432` (inicializada automáticamente con `001_init.sql` y `002_seed_verbs.sql`)

### Opción 2: Sin Docker

1. **PostgreSQL:** crea la base de datos `cardlenguaje` e importa la copia incluida:
   ```bash
   psql -U cardlenguaje -d cardlenguaje -f database/cardlenguaje_dump.sql
   ```
2. **Backend (Go 1.23+):**
   ```bash
   cd backend
   cp .env.example .env
   go mod tidy
   go run ./cmd/api
   ```
3. **Frontend (Node 20+):**
   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm run dev
   ```
   *(También funciona en modo local sin levantar el backend, precargando los 111 verbos automáticamente en el navegador.)*

## Endpoints API

- `GET /api/v1/health` — Estado de la API y conexión a PostgreSQL
- `GET /api/v1/cards` — Listar verbos
- `POST /api/v1/cards` — Crear verbo
- `PUT /api/v1/cards/:id` — Editar verbo (imagen, texto, estado, etc.)
- `PATCH /api/v1/cards/:id/review` — Registrar repaso y progreso
- `DELETE /api/v1/cards/:id` — Eliminar verbo
