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

## Account

Gmail and Google sign-in use Google Identity and CloudBase. Copy `.env.example` to `.env` and add:

```bash
VITE_CLOUDBASE_ENV_ID=your-cloudbase-env
VITE_GOOGLE_CLIENT_ID=your-google-client-id
```

Without those keys the rest of the app still works, and Account explains that the keys are needed.

## Build

```bash
npm run build
```
