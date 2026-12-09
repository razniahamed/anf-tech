# ANF TECH Online Bookstore

Two independent projects (see `NEW_ANF.md` §07):

| Folder | Stack | Run | URL |
|--------|-------|-----|-----|
| `anftech-backend/` | Spring Boot 4 · Java 21 · MySQL 8 · Flyway | `mvn spring-boot:run` | http://localhost:8081 (Swagger: `/swagger-ui.html`) |
| `anftech-frontend/` | React 19 · Vite · Tailwind v4 · motion | `npm install` then `npm run dev` | http://localhost:5173 |

## First-time setup (this machine)

1. **Database** (already done): database `anftech_bookstore`, user `anftech_app`.
   Credentials live in `anftech-backend/config/application-local.yml` (git-ignored; copy
   `application-local.example.yml` on a new machine). Flyway creates all tables and loads
   sample catalogue data in the `dev` profile.
2. **Port**: Apache (XAMPP) uses 8080 here, so the local config runs the API on **8081** and
   `anftech-frontend/.env.development.local` points the Vite proxy at it. Remove both overrides to use 8080.
3. **Admin login**: http://localhost:5173/admin/login, with `admin@anftech.local` / `Admin12345`
   (dev-only bootstrap account, created on first start; change it in *My profile*). For production set
   `ANF_ADMIN_EMAIL` / `ANF_ADMIN_PASSWORD` and run with `SPRING_PROFILES_ACTIVE=prod`.
4. **WhatsApp**: set the shop's number in *Admin → Settings → WhatsApp number* (format `94771234567`);
   order messages open `wa.me/<number>`.

## Build

- Backend JAR: `mvn -DskipTests package` → `target/anftech-backend-0.1.0-SNAPSHOT.jar`
- Frontend: `npm run build` → `dist/` (serve with Nginx and proxy `/api` + `/uploads` to the JAR)
