# Bank Demo (Express + MongoDB)

This workspace contains a simple bank demo with a static frontend and an Express + Mongoose backend.

Files added/changed:
- `login.html` - standalone login + create-account UI (client uses fetch to talk to server).
- `dashboard.html` - dashboard UI; now uses fetch and localStorage 'accountNumber' as a simple demo auth token.
- `app.js` - Express server with API endpoints and MongoDB models (Mongoose).
- `package.json` - dependencies and start script.
- `.env.example` - example env vars.

Important notes:
- This is a demo implementation. Storing an account number in localStorage is NOT secure and only suitable for local testing.
- For production, implement proper authentication (sessions/JWT + password) and secure the APIs with access control.

Quick start (Windows PowerShell):

```powershell
cd d:\web\bank
copy .env.example .env
# edit .env to set MONGODB_URI (for Atlas or local MongoDB)
npm install
npm start
```

Open http://localhost:3000/login.html to try the app.

React client (development):

Open a separate terminal and run:

```powershell
cd d:\web\bank\client
npm install
npm run dev
```

This starts the Vite dev server (default port 5173). The React app proxies calls to the server if you use absolute paths like `/api/...`.

To build the React app for production:

```powershell
cd d:\web\bank\client
npm run build
# then start the server with NODE_ENV=production so Express serves the built files
set NODE_ENV=production
npm start
```

Password hashing note
---------------------
This project now uses bcrypt to hash account passwords on creation and to verify on login. If you previously had plaintext passwords, the server will migrate them to hashed form on the first successful login.

After pulling these changes, run the following in the project root to install the new dependency:

```powershell
cd D:\web\bank
npm install
```

Next steps I can do for you:
- Add proper session-based or JWT authentication.
- Add more validation and admin endpoints with role checks.
- Add tests for API endpoints.
