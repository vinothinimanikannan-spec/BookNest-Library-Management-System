# BookNest — React + Flask + MySQL

This project uses the supplied React/Vite frontend with a Flask REST API and MySQL (XAMPP). Library records, users, requests, issue/return records and audit events are stored in MySQL. The browser localStorage is used only for the signed session token and a small user display cache.

## Requirements
- Python 3.10+
- Node.js 20.19+ (Vite 8 requirement)
- XAMPP with MySQL
- Gmail account with 2-Step Verification and a Gmail App Password (only needed for Forgot Password OTP)

## 1. Create the database
1. Start **MySQL** in XAMPP. Apache is only needed if you want to open phpMyAdmin.
2. Open `http://localhost/phpmyadmin` in Chrome.
3. Select **Import**, choose `backend/schema.sql`, then click **Go**. This creates `booknest_db` and the required tables.

## 2. Configure and start Flask backend
Open a terminal in the `backend` folder:

```bash
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate
pip install -r requirements.txt
```

Copy `.env.example` to `.env` and update the values. For a default XAMPP install, MySQL user is often `root` and password is blank; change these if yours differs. Set a long random `FLASK_SECRET_KEY`.

For Gmail OTP, set `SMTP_EMAIL` to the Gmail address and `SMTP_APP_PASSWORD` to a Google App Password (not your normal Gmail password). Without these values, login/signup and other API features work, but OTP email sending will return a configuration error.

Start backend:

```bash
python app.py
```

Check `http://127.0.0.1:5000/api/health` — it should report database connected.

## 3. Create the first Admin account
In another terminal, still inside `backend` with the virtual environment active:

```bash
python create_admin.py
```

Enter the admin name, email and password. This creates the only initial Administrator. Do not expose this script or `.env` publicly. New accounts created through Signup are normal Users.

## 4. Start the React frontend
Open another terminal in the project root (`BookNest-Final`):

```bash
npm install
npm run dev
```

Open the URL printed by Vite, usually `http://localhost:5173`.

## Main functions
- Signup and login use the MySQL `users` table; passwords are hashed.
- Forgot Password sends a six-digit OTP to the registered Gmail only when the user submits that flow. OTPs are hashed, expire, and have limited verification attempts.
- Admin can block/unblock user accounts. Blocked users cannot use the API or log in.
- Admin can manage books and approve/reject requests; approvals create issue records.
- Users can browse books, request books, view requests and issued books, request a return, and update their profile.
- Admin can view activity history (latest 1,000 events) and returned-book history.
- Activity records exclude passwords and OTP values.

## Important setup/security notes
- Keep `.env` private. Never commit Gmail App Passwords or database credentials.
- Change the default secret key before real deployment; use HTTPS and a production WSGI server when hosting publicly.
- Configure `FRONTEND_ORIGIN` to your exact deployed frontend origin for production.
- The project is locally runnable after completing the setup above. Public production deployment additionally requires hosting for both frontend and backend plus a managed/hosted MySQL database and production security review.
