# Student Azure deployment

This project builds one container containing the Angular UI and Java 17/Tomcat API. The workflow publishes it to GitHub Container Registry (GHCR) when `najmuddin` is pushed. Azure Container Apps runs the container, and Azure Database for MySQL provides the database.

## Cost and student offer

The GitHub Student Developer Pack and Microsoft's Azure for Students offer are separate benefits. Check the [current GitHub Student Developer Pack](https://education.github.com/pack/) and activate [Azure for Students](https://azure.microsoft.com/en-us/free/students/) directly if eligible. Microsoft currently advertises $100 of Azure credit for 12 months without a credit card. Azure disables the subscription when credit expires or is exhausted unless it is upgraded; do not upgrade to pay-as-you-go for this project. See [Azure for Students offer terms](https://azure.microsoft.com/en-us/pricing/offers/ms-azr-0170p) and [what happens when credit runs out](https://learn.microsoft.com/azure/cost-management-billing/manage/azurestudents-subscription-disabled).

Azure Container Apps Consumption has monthly free grants, while Azure Database for MySQL advertises a 12-month free allowance for eligible Azure free accounts. Student subscriptions can also consume the $100 credit. These limits and eligibility can change, so check the Azure portal estimate and subscription before creating resources. Do not create a resource if Azure shows a charge you do not accept. With the student subscription, usage beyond included quantities consumes credit; when it is exhausted, services stop until you explicitly upgrade. See [Container Apps billing](https://learn.microsoft.com/azure/container-apps/billing) and [MySQL Flexible Server offer](https://learn.microsoft.com/azure/mysql/flexible-server/overview).

## Data and access limits

The API currently exposes `/api/users` and `/api/orders` without server-side authentication or ownership checks. Use only the synthetic records in `src/main/resources/db/migration/db_laundry.sql` for this public demo. Do not import real customer, employee, or order data. The legacy `/register` route is disabled below for the hosted deployment; this does not add authentication to the other API routes.

## 1. Publish the container

1. Review and commit the deployment changes, then push them to the `najmuddin` branch.
2. In GitHub, open **Actions** and wait for **Build application** to finish. Its `publish-container` job pushes `ghcr.io/beruangemas/laundry-management-system:najmuddin`.
3. Open the package under the repository's **Packages** tab and leave it private. Create a GitHub personal access token with only `read:packages` permission. Store it directly in Azure as the container registry password; never put the token in source, a command history, or chat. The workflow token only publishes the package and is not the Azure pull credential.

If GitHub doesn't show the package under the repository, link the package to this repository in its package settings. Keep package visibility private.

## 2. Create the MySQL database

1. In the Azure portal, confirm the active subscription is **Azure for Students** and that spending limits are still enabled. Create an Azure Database for MySQL Flexible Server using only a size and region covered by your displayed student/free allowance. Do not enable high availability or paid add-ons.
2. Create the `laundry_db` database and a dedicated application database user. Save the server hostname, database username, and password in a password manager.
3. Import `src/main/resources/db/migration/db_laundry.sql` once into the empty `laundry_db`. It is a complete MySQL 8 dump and includes synthetic seed records and the main branch. Do not also apply V1-V8: those are the separate development migrations and would duplicate the schema/data.
4. Configure MySQL networking to allow the Container Apps environment's outbound IP addresses only. Do not allow all public IP addresses. Require TLS for database connections.

## 3. Run it in Container Apps

1. Create an Azure Container Apps environment and a Container App with external HTTPS ingress. Select the private GHCR image `ghcr.io/beruangemas/laundry-management-system:najmuddin`, target port `8080`, and minimum replica count `0` (maximum `1` for this demo).
2. Add GHCR registry credentials in the Container App's protected **Secrets/Registry** settings, using your GitHub username and the `read:packages` token. Do not paste secrets into GitHub workflow files.
3. Add these environment variables to the Container App. Mark the password values as secrets:

   | Name | Value |
   | --- | --- |
   | `DB_URL` | `jdbc:mysql://<server-host>:3306/laundry_db?sslMode=REQUIRED&serverTimezone=UTC` |
   | `DB_USERNAME` | The dedicated MySQL user |
   | `DB_PASSWORD` | The MySQL password |
   | `PUBLIC_REGISTRATION_ENABLED` | `false` |

4. Set the startup/readiness probe to HTTP `GET /ui/` on port `8080`. Wait for the revision to become healthy, then open the Container App HTTPS URL.
5. Check the UI and `/api/services`, `/api/locations`, `/api/users`, and `/api/orders`. Confirm records match the imported synthetic database.

## Ongoing use

Check Azure credit and usage regularly. Stop or delete the app and database when you no longer need the demo; deleting the database permanently removes its data. Keep the SQL dump as the local backup. When you push a change to `najmuddin`, the workflow publishes a new image; update the Container App to that image/revision after the workflow succeeds.

This setup is for a public university demo with synthetic data, not production use. Add server-side authentication, authorization, and customer-scoped queries before using real records.
