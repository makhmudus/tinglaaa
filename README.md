# Tinglaaa

Tinglaaa is a scrollable reading app for public-domain books. It has Home, Reels, and Account, works in Uzbek, Russian, and English, and changes the nature background and design on every Reels page.

## Books

The library uses texts that can be shared legally:

- Project Gutenberg
- Wikisource
- Public-domain classics such as Meditations, Walden, Self-Reliance, Leaves of Grass, The Prophet, and Bobur’s Topilmas

## Run

```bash
npm install
npm run dev
```

## Account and admin

Gmail and Google sign-in use Firebase. Copy `.env.example` to `.env` and add the web app config from Firebase, plus the admin email:

```bash
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_ADMIN_EMAILS=you@gmail.com
```

The Admin tab can add books in three languages, hide and restore books, moderate comments and feedback, and download a JSON report. Until Firebase keys are set, Admin is available on this device. After keys are set, only a signed-in email from `VITE_ADMIN_EMAILS` can open it.

In Firebase Console, enable Authentication → Google, create a Firestore database, and allow the admin to write books. A simple starting rule:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /books/{bookId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

## Build

```bash
npm run build
```
