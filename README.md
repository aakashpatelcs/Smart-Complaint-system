# Smart Campus Complaint Management System

A simple Node.js + Express + SQLite web application for managing campus complaints.

## Features

- Student registration and login
- Admin login and dashboard
- Complaint submission with smart priority detection
- Duplicate complaint detection
- Notification system
- Complaint history and feedback
- SQLite persistence with seeded demo accounts

## Tech Stack

- Node.js
- Express.js
- SQLite3
- bcryptjs
- express-session
- Vanilla HTML/CSS/JS frontend

## Demo Accounts

Student:
- Email: student@campus.edu
- Password: student123

Admin:
- Email: admin@campus.edu
- Password: admin123

## Run Locally

```bash
cd "C:\Users\Shivam Maurya\Downloads\akash proj"
npm install
npm start
```

Then open:
- http://localhost:3000/
- http://localhost:3000/login
- http://localhost:3000/admin/login

## Project Structure

- `server.js` - application entry point
- `database/database.js` - SQLite setup and seed data
- `routes/` - API endpoints for auth, complaints, admin, and notifications
- `public/` - frontend pages and scripts
- `utils/` - smart detection helpers

## Notes

This is intentionally a lightweight college-project implementation designed for local use and easy demonstration.
