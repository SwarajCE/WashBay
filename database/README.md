# WashBay MySQL Database

The database directory contains a development MySQL container definition.

1. Copy `.env.example` to `.env`.
2. Update the example passwords.
3. Run `docker compose --env-file .env -f docker-compose.yml up -d`.
4. Run Prisma migrations from `backend/` after the database is available.

The container persists data in a named Docker volume.
