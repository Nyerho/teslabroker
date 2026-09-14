# Firestore configuration

This directory contains the Firebase web configuration and Firestore rules/indexes for the Tesla site.

## Security

The Firebase web config is safe to expose in browser code. The Firebase Admin service-account JSON is **server-only** and must never be committed, placed under `assets/`, or sent to the browser. Keep the supplied service-account JSON in a password manager or local ignored storage.

## Vercel environment variables

Add the variables in `vercel.env.example` to the Vercel project. Use the `VITE_` variables only for browser-side Firebase initialization. Use the `FIREBASE_*` variables only in server-side code or serverless functions.

For `FIREBASE_PRIVATE_KEY`, copy the `private_key` value from the supplied service-account JSON exactly, preserving the literal `\\n` line breaks in the Vercel value. Do not paste the JSON service-account file into a public repository.

The current repository is a static HTML site and does not yet include a serverless Firestore API. These files prepare the project for adding that API without leaking credentials.
