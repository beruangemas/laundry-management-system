# Laundry Management System

Angular 19 UI (standalone components, signals, CSS-only motion) styled after shadcn/ui.
All data is mock; no backend is needed to run the UI.

## Run
    cd frontend
    npm install
    npm start        # http://localhost:4200

## Pages
- /login       Sign in (choose Customer or Admin tab)
- /register    Create a customer account
- /dashboard   Admin overview, or customer order tracker
- /users       Admin only: searchable, filterable user list
- /checkout    Customer only: 3-step laundry order checkout (try promo code FRESH10)

The `backend/` folder is an untouched Spring Boot skeleton and can be ignored for now.
