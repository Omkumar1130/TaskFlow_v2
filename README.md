# ToDoList (Task Flow ver2)

A modular PERN stack task management application.

## Architecture

- **Database**: MySQL 8.0 (`server/src/db/schema.sql`)
- **Backend**: Node.js + Express (`server/`)
- **Frontend**: React + Vite (`client/`)

## Getting Started

### 1. Database Setup
Create a PostgreSQL database and run the schema:
```sql
psql -U postgres -d todolist_db -f server/src/db/schema.sql
```

### 2. Backend Setup
1. Copy `.env.example` to `.env` in `server/` and fill in your DB credentials.
2. Install dependencies:
   ```bash
   cd server
   npm install
   ```
3. Run development server:
   ```bash
   npm run dev
   ```

### 3. Frontend Setup
1. Install dependencies:
   ```bash
   cd client
   npm install
   ```
2. Run Vite dev server:
   ```bash
   npm run dev
   ```
