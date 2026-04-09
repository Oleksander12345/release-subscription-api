import app from './app';
import { env } from './config/env';

const { PORT } = env;

app.listen(PORT, () => {
  console.log(`[server] Listening on http://localhost:${PORT}`);
  console.log(`[server] Environment: ${env.NODE_ENV}`);
});
