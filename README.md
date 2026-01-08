# Weather Dashboard — Vercel Deployment

This project is a static front-end plus a small serverless proxy used to keep your OpenWeather API key secret. The proxy is implemented as a Vercel serverless function at `api/weather.js` and expects an environment variable named `OPENWEATHER_KEY`.

Quick steps to deploy to Vercel

1. Install Vercel CLI (optional) and log in:

```bash
npm i -g vercel
vercel login
```

2. Add your OpenWeather API key to Vercel project environment variables (via web dashboard or CLI):

- Key: `OPENWEATHER_KEY`
- Value: your OpenWeather API key

Using the web dashboard: go to your project → Settings → Environment Variables → Add.

Using the CLI (example):

```bash
vercel env add OPENWEATHER_KEY production
# follow prompts to paste your key
```

3. Deploy:

```bash
vercel --prod
```

Local development

- Create a `.env` file with:

```
OPENWEATHER_KEY=your_key_here
```

- Run the Vercel dev server:

```bash
vercel dev
```

This will run the serverless function locally and the front-end at `http://localhost:3000` by default.

Notes

- The client now calls `/api/weather?city=...&units=metric` (or `units=imperial`) so the API key remains server-side.
- The function forwards requests to OpenWeather and returns only the necessary fields (current and hourly), minimizing exposure and payload size.
- If you prefer Netlify, the same proxy logic can be adapted into `netlify/functions` with minor changes.

Security reminders

- Never commit your API key to the repository. Keep it in environment variables.
- Limit usage via the OpenWeather dashboard (if available) or rotate keys if exposed.

If you want, I can also add a `vercel.json` with rewrites or a small `.env.example` file. Want me to add those?

Local dev direct API (temporary, not for production)

If you want to test locally without deploying the proxy, create a file named `dev-config.js` in the project root containing:

```js
window.__DEV_OPENWEATHER_KEY__ = "your_openweather_key_here";
```

This file is listed in `.gitignore` so it won't be committed. Then run a local static server (or open via `vercel dev`) and open the results page on `http://localhost:3000/results.html?city=London`.

The client will automatically use the direct API when it detects `dev-config.js` and you're on `localhost`. You can also force dev mode by adding `?dev=1` to the URL.

Warning: Do not commit `dev-config.js` or your API key to any public repository.