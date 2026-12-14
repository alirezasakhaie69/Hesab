# Hesab

Person-to-person ledger. Persian is the default language. The Settings tab stays in English.

## Run on Windows with Docker

1. Install nothing else if Docker Desktop is already installed and running.
2. Open a terminal in this folder.
3. Copy `.env.example` to `.env`.
4. Change `SESSION_SECRET` in `.env` to a long random string.
5. Run:

```
docker compose up --build
```

6. Open http://localhost:3434
7. Sign in with username `admin` and password `ChangeMe123!`
8. The first login asks you to scan a QR code with Google Authenticator or Bitwarden.

## What is stored

- Users sign in. Roles are Admin and User.
- People are the names used as debtor and creditor. They are not login accounts.
- A settlement date closes the balance up to the end of that date. Later rows start a new balance.
- Old settlements stay in the archive on the Invoices tab.

## GitHub

From this folder, after you create an empty GitHub repository:

```
git init
git add .
git commit -m "Initial Hesab service"
git branch -M main
git remote add origin YOUR_REPOSITORY_URL
git push -u origin main
```

On the Linux server:

```
git clone YOUR_REPOSITORY_URL
cd hesab
cp .env.example .env
docker compose up -d --build
```

Point Nginx Proxy Manager at the server port 3434. Enable SSL in Nginx Proxy Manager. The app already trusts forwarded HTTPS headers.

Do not commit `.env` or the `data` folder.
