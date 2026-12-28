import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function localApiPlugin() {
  return {
    name: 'local-vercel-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) return next();
        const pathname = req.url.split('?')[0];
        const routes = {
          '/api/auth': './api/auth.js',
          '/api/content': './api/content.js',
          '/api/contact': './api/contact.js',
        };
        const target = routes[pathname];
        if (!target) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'API route not found' }));
          return;
        }
        try {
          const mod = await server.ssrLoadModule(target);
          await mod.default(req, res);
        } catch (err) {
          console.error('Local API error:', err);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err.message || 'Internal server error' }));
          }
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localApiPlugin()],
  build: {
    target: 'esnext',
  },
});
