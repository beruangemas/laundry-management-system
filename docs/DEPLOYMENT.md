# Free deployment setup

The main application is the root Angular 20 frontend plus the Java 17 Servlet WAR on Tomcat 11. `uiux/` is not part of this deployment. The included `Dockerfile` builds the Angular app into the WAR, and `render.yaml` defines one free Render web service.

## Before publishing

Treat this application as public. The `/api/users` and `/api/orders` endpoints currently return data without checking a signed-in user's identity or role. The UI stores its role in browser storage, which is not server-side authorization. Do not put real customer or assignment data in the hosted database until server-side access control is added.

The demo seed migrations V2–V5 include demo logins and student account records. Do not apply them to a hosted database. The existing GitHub repository is public, so review its already-published files and history for material you intended to keep private.

## 1. Create a MySQL-compatible free database

TiDB Cloud Starter offers a MySQL-protocol free quota. Create a MySQL-compatible Starter instance and keep its monthly spending limit at **$0**. With that setting, usage beyond the free quota is throttled instead of billed. The current published allowance is 5 GiB of row storage, 5 GiB of columnar storage, and 50 million request units per month for each eligible instance. No payment card is required for the free plan.

In TiDB's SQL editor or a MySQL client, apply only:

1. `src/main/resources/db/migration/V1__create_laundry_schema.sql`
2. `src/main/resources/db/migration/V6__add_order_payment_methods.sql`
3. `src/main/resources/db/migration/V7__add_shop_locations.sql`

V1 creates the database and base tables; V6 adds the order payment-method column; V7 creates the `MAIN` shop location and adds the required location reference to orders. Skip V2–V5 because they seed demo and student records. Update the `MAIN` row with the real shop address and contact details. Keep a local backup of any data you later add.

## 2. Deploy the free web service

1. Push the deployment files and application code to the `najmuddin` branch. The workflow in `.github/workflows/build.yml` runs on pushes and pull requests to `main` and `najmuddin`.
2. In Render, choose **New → Blueprint**, connect the GitHub repository, select the `najmuddin` branch, and review the single service. Confirm the instance plan says **Free** before creating it.
3. Render will ask for `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD`. Set them from the TiDB connection panel; never commit the values. Use the JDBC URL form below with your actual TiDB hostname:

   ```text
   jdbc:mysql://<host>:4000/laundry_db?sslMode=VERIFY_IDENTITY&serverTimezone=UTC
   ```

4. Start the deploy and wait for `/ui/` to pass its health check. The application URL serves the Angular UI and API from the same Tomcat context, so no cross-origin configuration is needed.
5. Check `<app-url>/api/services`, `<app-url>/api/locations`, `<app-url>/api/users`, and `<app-url>/api/orders`. With only V1, V6, and V7 applied, the services, users, and orders tables are empty until you add data; the `MAIN` location is available for report selection.

## Free-tier limits

Render's free web service sleeps after 15 minutes without traffic, may restart, and has 750 instance hours per workspace per month. TiDB's free MySQL-compatible database throttles when its monthly free quota is reached. Both services can therefore be unavailable or slow at times; the app may need a minute to wake up after idle time.
