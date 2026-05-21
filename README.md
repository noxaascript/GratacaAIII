## GratacaAI (AI Designer/Coder)

Minimal black/white “ChatGPT-style” web app with:

- Email/password login (Supabase Auth)
- 3 pages: Home, Chat, Account
- Multi-session chat (separate threads)
- Multi-provider model support (5–8): OpenAI, Anthropic (Claude), Google (Gemini), DeepSeek, OpenRouter (Meta/Llama), xAI, Mistral
- Bring-your-own provider API keys (stored encrypted)

## Getting Started

### 1) Create a Supabase project

1. Create a new project in Supabase.
2. In Supabase SQL editor, run: [`supabase/schema.sql`](./supabase/schema.sql)
3. In Supabase Auth settings, enable Email/Password.

### 2) Configure environment variables

Copy `.env.example` to `.env.local` and fill values:

```bash
cp .env.example .env.local
```

### 3) Run locally

Install deps and start the dev server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### 4) Use the app

1. Go to **Sign in** → create an account.
2. Go to **Account** → save your provider API keys.
3. Go to **Chat** → choose provider + model, then chat. Sessions are listed on the left.

## Deploy (Vercel)

1. Push this repo to GitHub.
2. Import into Vercel.
3. Add the same environment variables in Vercel Project Settings (from `.env.local`).
4. Deploy (Vercel will run `npm run build` automatically).

## Notes

- For Meta/Llama models: use **OpenRouter** and set model to e.g. `meta-llama/llama-3.1-70b-instruct`.
- This MVP stores provider keys encrypted in Postgres; keep `API_KEY_ENCRYPTION_SECRET` private and rotate if needed.
