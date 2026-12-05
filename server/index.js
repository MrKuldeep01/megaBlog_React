// Local dev entry: `npm run dev:server` (reads the root .env).
import app from "./app.js";
import config from "./config/env.js";

app.listen(config.port, () => console.log(`API listening on http://localhost:${config.port}/api`));
