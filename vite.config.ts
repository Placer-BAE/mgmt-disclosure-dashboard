import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function localChatApiPlugin(): Plugin {
  const attachMiddleware = (middlewares: {
    use: (
      path: string,
      handler: (
        req: { method?: string; on: (ev: string, cb: (chunk: Buffer) => void) => void },
        res: {
          statusCode: number;
          setHeader: (k: string, v: string) => void;
          end: (body: string) => void;
        },
      ) => void,
    ) => void;
  }) => {
    middlewares.use('/api/chat', (req, res) => {
      if (req.method !== 'POST') {
        res.statusCode = 405;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Method not allowed' }));
        return;
      }
      const chunks: Buffer[] = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', async () => {
        try {
          const bodyStr = Buffer.concat(chunks).toString('utf8');
          const mod = await import('./api/chat.ts');
          const fakeReq = { method: 'POST', headers: {}, body: bodyStr };
          const fakeRes = {
            status(code: number) {
              res.statusCode = code;
              return fakeRes;
            },
            json(data: unknown) {
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(data));
            },
          };
          await mod.default(fakeReq, fakeRes);
        } catch {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ mode: 'fallback', reason: 'local_dev' }));
        }
      });
    });
  };

  return {
    name: 'local-chat-api',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}

const isOfflineBuild = process.env.VITE_OFFLINE === 'true';

export default defineConfig({
  plugins: [react(), tailwindcss(), localChatApiPlugin()],
  ...(isOfflineBuild
    ? {
        base: './',
        build: {
          outDir: 'dist-offline-tmp',
          emptyOutDir: true,
          cssCodeSplit: false,
          assetsInlineLimit: 100_000_000,
          rollupOptions: {
            output: {
              format: 'iife',
              inlineDynamicImports: true,
              entryFileNames: 'assets/app.js',
              assetFileNames: 'assets/[name][extname]',
            },
          },
        },
      }
    : {}),
});
