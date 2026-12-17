# Filing

A rotating idea archive with guided reflection and links to possibly related entries.

## Run

Requires Node.js, MySQL, and a server capable of running Node; GitHub Pages alone cannot run the API. Install dependencies with `npm ci`, configure the environment, create the database schema with `npm run db:push`, then use `npm run build` and `npm start` (or `npm run dev` for development).

Set these values as server-side environment variables or deployment secrets, never in frontend code or the repository:

- `DATABASE_URL`: Neon Postgres connection string.
- `APP_ID` and `APP_SECRET`: application configuration required by the original server.
- `OPENAI_API_KEY`: OpenAI API key. Create and set it directly in the hosting platform's secret settings.
- `OPENAI_MODEL`: optional; defaults to `gpt-4.1-mini`.

The server uses the OpenAI Responses API for reflection and maps. The current idea, conversation, category reason, and up to three possible matches from the same archive are sent to OpenAI when the feature is used. If OpenAI is unavailable, the server supplies a basic question or map instead. OpenAI usage can incur charges. The key is never sent to the browser.

Related-page suggestions use shared words rather than semantic search, so they may miss meaningful connections or suggest imperfect ones. The category reason is stored and informs reflection; it is not yet used to retrain or automatically change categories.

The original project identifies an archive with a browser-stored ID, not a login. A database stores records on the server, but it does not yet provide authenticated cross-device synchronization. Add proper user authentication and authorization before exposing private archives publicly. Moving existing Kimi data requires a separate export and migration.
