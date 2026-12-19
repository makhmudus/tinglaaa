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

In Firebase Console, enable Authentication → Google and create a Firestore database. Then open Firestore → Rules and paste this (only the admin email can add books or PDFs; everyone can read them):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /books/{bookId} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.token.email == 'mahmudkilbot@gmail.com';
      match /{kind}/{chunk} {
        allow read: if true;
        allow write: if request.auth != null && request.auth.token.email == 'mahmudkilbot@gmail.com';
      }
    }
  }
}
```

## PDF books

In Admin → Books, choose a PDF. The title, author, cover, reading text and a quote are filled in automatically. The reader then shows the real PDF pages (with a PDF / Text switch). PDFs up to 10 MB are stored in Firestore as small binary chunks (`books/{id}/pdf/*`), so no paid Storage plan is needed. If the rules above are not set, the PDF stays only on the device that uploaded it.

## Audio (MP3)

In Admin → Books you can also attach an MP3 (up to 20 MB). It is stored the same way as the PDF (`books/{id}/audio/*`). In Reels the Listen button then opens a real audio player; books without audio still use the built-in voice.

## Publish

The site is served from the `gh-pages` branch. Build with the Firebase values in `.env` and the Pages base path, then push `dist` to `gh-pages`:

```bash
npx vite build --base=/tinglaaa/
```

## Build

```bash
npm run build
```
