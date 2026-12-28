import { createServer } from 'node:http'
import { createServer as createViteServer } from 'vite'
import assistantHandler from './api/assistant.js'

const host = '127.0.0.1'
const port = Number(process.env.PORT || 5174)

const httpServer = createServer((req, res) => {
  const pathname = new URL(req.url || '/', `http://${host}:${port}`).pathname
  if (pathname === '/api/assistant') return void assistantHandler(req, res)
  vite.middlewares(req, res)
})
const vite = await createViteServer({ server: { middlewareMode: true, hmr: { server: httpServer } }, appType: 'spa' })
httpServer.listen(port, host, () => console.log(`Prashanth’s local site is ready at http://${host}:${port}`))
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, async () => { await vite.close(); httpServer.close(() => process.exit(0)) })
