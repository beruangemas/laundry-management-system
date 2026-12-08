Hi. This project is built to fulfill our Enterprise Programming course requirement.

The project is built using the following tech stack:
> Tomcat 11.0.27
> 
> MySQL (for database)
> 
> Java (Servlet backend)
>
> Angular (frontend)
> 
> IntelliJ IDEA (IDE)

## Project structure

```text
frontend/                      Angular application and UI source
src/main/java/                 Java Servlet application
  .../config/                  JDBC connection and environment configuration
  .../controller/              Servlet request handlers
  .../dao/                     SQL queries and persistence
  .../dto/                     Request and response data
  .../model/                   Database-backed domain models
  .../security/                Password hashing
  .../service/                 Registration, directory, catalog, and order logic
src/main/webapp/               WAR web root and Angular build output
  index.jsp                    Redirects to the Angular sign-in screen
  WEB-INF/views/               Legacy JSP registration view
src/main/resources/db/         Versioned MySQL schema migrations
src/test/java/                 Automated Java tests
docs/                          Project proposal and documentation
```

`uiux/` is the original design-template/reference folder and is not part of the build. The application is built from `frontend/` and `src/main/java/`.

## Angular frontend

The Angular UI lives in `frontend/`. It includes customer/admin sign-in, customer registration, the dashboard, user management, and customer checkout. Start the preview locally with:

```sh
cd frontend
npm install
npm start
```

Then open `http://127.0.0.1:4200/#/login`. Login checks the account against MySQL and uses its stored role, so the customer/admin choice is not controlled by the browser. The Users directory, service catalog, and order list load from the Java API; dashboard totals are derived from saved orders. Checkout saves new orders and their details to MySQL. Online checkout payment methods are simulated for the demo; no real payment is processed. User create/edit/status actions are not persisted.

For local development without Tomcat, start MySQL on port 3307 and run `scripts/start-local-api.ps1` in one terminal. The script rebuilds the Java API before starting it, so restart it after backend changes (press Ctrl+C in the old API terminal first). Start the Angular app with `npm start` in another terminal. The local Java API binds only to `127.0.0.1:8080` and permits requests from loopback browser origins. The API endpoints include `POST /api/auth/login`, `GET /api/users`, `GET /api/services`, `GET /api/orders`, and `POST /api/orders`. For deployment, use Tomcat 11 and `target/laundry-management-system.war`; the Angular UI then calls the API on the same application context.

To serve the built Angular UI from Tomcat, run `npm run build` in `frontend/`. The Angular build is written to `frontend/dist`; the container build copies those static files into Tomcat's root web application.

## Java backend

The WAR targets Java 17, which is required by Tomcat 11 and Jakarta Servlet 6.1. Backend packages use a simple layered structure: Servlets handle HTTP, services coordinate application behavior, DAOs run SQL, and DTOs define API data.

The JDBC connection defaults to `localhost:3307/laundry_db`. Set `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` environment variables to override the local development defaults.

## Deployment

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the student Azure deployment steps. The complete MySQL 8 demo dump is `src/main/resources/db/migration/db_laundry.sql`; import it once into an empty hosted database and use synthetic records only.

### Database schema

The initial schema migration is `src/main/resources/db/migration/V1__create_laundry_schema.sql`. It creates the `laundry_db` database and its customers, employees, services, orders, order details, payments, and order status history tables. `V2__seed_demo_data.sql` seeds the project demo accounts and service catalog. `V3__seed_dashboard_demo_data.sql` adds 12 demo orders. `V4__seed_extended_dashboard_data.sql` adds 48 more orders, giving 60 demo orders with matching detail/history rows and collected-order payments. `V5__fix_demo_customer_passwords.sql` corrects the two documented demo customer credentials. `V6__add_order_payment_methods.sql` stores a selected payment method on every order, separate from recorded payments. `V7__add_shop_locations.sql` adds shop locations and assigns existing orders to the `MAIN` branch. `V8__correct_student_email_domain.sql` updates already-seeded student addresses to `student.uitm.edu.my`. V3 and V4 are repeatable and intended for local/demo databases only; do not apply them in production. These migrations have been applied to the local MySQL 8 server on port 3307. To apply them to another fresh local server, run from the repository root in PowerShell:

```powershell
Get-Content -Raw src/main/resources/db/migration/V1__create_laundry_schema.sql | mysql --protocol=TCP --host=127.0.0.1 --port=3307 --user=root
Get-Content -Raw src/main/resources/db/migration/V2__seed_demo_data.sql | mysql --protocol=TCP --host=127.0.0.1 --port=3307 --user=root
Get-Content -Raw src/main/resources/db/migration/V3__seed_dashboard_demo_data.sql | mysql --protocol=TCP --host=127.0.0.1 --port=3307 --user=root
Get-Content -Raw src/main/resources/db/migration/V4__seed_extended_dashboard_data.sql | mysql --protocol=TCP --host=127.0.0.1 --port=3307 --user=root
Get-Content -Raw src/main/resources/db/migration/V5__fix_demo_customer_passwords.sql | mysql --protocol=TCP --host=127.0.0.1 --port=3307 --user=root
Get-Content -Raw src/main/resources/db/migration/V6__add_order_payment_methods.sql | mysql --protocol=TCP --host=127.0.0.1 --port=3307 --user=root
Get-Content -Raw src/main/resources/db/migration/V7__add_shop_locations.sql | mysql --protocol=TCP --host=127.0.0.1 --port=3307 --user=root
Get-Content -Raw src/main/resources/db/migration/V8__correct_student_email_domain.sql | mysql --protocol=TCP --host=127.0.0.1 --port=3307 --user=root
```

Apply V1 once to a fresh database, then apply later versioned migrations in order. V2 uses `INSERT IGNORE` so its seed rows can be safely reapplied. Keep applied migration files unchanged; add future data changes in a new migration using the next version number. Demo credentials are `aisyah.rahman@example.test` / `CustomerDemo!2026`, `daniel.lim@example.test` / `CustomerDemo!2026`, and `admin@example.test` / `EmployeeDemo!2026`; remove or change these sample accounts before deployment.

Java customer registration inserts into `customers` and hashes submitted passwords using PBKDF2-SHA256. Angular sign-in uses the database authentication API. The Angular registration form still creates a local-only profile and must be connected to the registration endpoint before it can create database accounts. Checkout submission is also not connected yet, so its form does not create orders in the database.

