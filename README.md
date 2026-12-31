# Portfolio website (HTML, CSS, JavaScript, Node.js, SQLite)

## Run it on your computer
1. Install Node.js 22 or later from nodejs.org.
2. Open this folder in VS Code, then open a terminal.
3. `npm install`
4. Copy `.env.example` to `.env`, then set SESSION_SECRET, ADMIN_USERNAME and ADMIN_PASSWORD.
5. `npm run init-db`
6. `npm run create-admin`
7. `npm start`, then open http://localhost:3000 (admin: http://localhost:3000/admin)

Run the tests with `npm test`.

## Change things
- Projects, skills, experience and messages: use the admin page.
- Name, title and About text: `public/index.html`.
- Colours: top of `public/css/style.css`.
- CV download: replace `public/files/cv.pdf`. It is public, so leave out your home address and referees.

## Deploy
The host must keep files between restarts, or you will lose messages and images. On Render this needs a paid web service with a persistent disk.
1. Push the project to GitHub. `.env`, the database and uploads are ignored.
2. Create a Web Service. Build command: `npm install`. Start command: `npm run init-db && npm start`.
3. Add a persistent disk mounted at `/var/data`.
4. Set NODE_ENV=production, SESSION_SECRET, SITE_URL, DB_PATH=/var/data/portfolio.db, UPLOAD_DIR=/var/data/uploads.
5. Set ADMIN_USERNAME and ADMIN_PASSWORD, run `npm run create-admin` in the Shell, then delete ADMIN_PASSWORD.

## Back up
Stop the app, then copy the database file (and any `-wal` file beside it) and the uploads folder.
