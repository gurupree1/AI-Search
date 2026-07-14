# AI Search Component

A production-ready React + Vite UI for an AI-powered search experience. It includes a polished search input, real Gemini-powered result display, loading skeletons, empty state, and error handling.

## Features

- Responsive AI search interface
- Search input with suggested prompts
- Gemini-powered AI-generated answer card
- Loading, empty, and error states
- Reusable React components in `src/App.jsx`
- Server-side Gemini API middleware in `vite.config.js`
- Clean styling in `src/App.css` and global defaults in `src/index.css`

## Local Setup

Install dependencies:

```bash
npm install
```

Create your environment file:

```bash
cp .env.example .env
```

Add your Gemini API key in `.env`:

```bash
GEMINI_API_KEY=your_real_key_here
GEMINI_MODEL=gemini-2.0-flash
```

Start the development server:

```bash
npm run dev
```

Create a production build:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

Run linting:

```bash
npm run lint
```

## Demo Behavior

This project uses the Gemini API through a local Vite middleware endpoint at `/api/ai-search`. The API key stays on the server side and is never sent to the React browser bundle.

If `GEMINI_API_KEY` is missing or invalid, the UI shows an error message in the search screen.

## Deployment

For production deployment, move the `/api/ai-search` logic from `vite.config.js` into your hosting provider's serverless function or backend API route. The React app can still be deployed as a static Vite build, but the Gemini call needs a server-side environment where `GEMINI_API_KEY` is protected.
# AI-Search
