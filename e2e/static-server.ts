import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join } from 'node:path'

const mimeTypes: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
}

export async function serveStatic({
  directory,
  base,
  port = 0,
  workerRevision,
  connectivityPayload,
}: {
  directory: string
  base: string
  port?: number
  workerRevision?: () => number
  connectivityPayload?: () => unknown
}) {
  const server = createServer(async (request, response) => {
    const path = new URL(request.url ?? '/', 'http://127.0.0.1').pathname
    const relative = path.slice(base.length)
    if (
      !path.startsWith(base) ||
      !/^(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]*$/.test(relative) ||
      relative.includes('..')
    ) {
      response.writeHead(404).end()
      return
    }

    const file = relative || 'index.html'
    try {
      const body = await readFile(join(directory, file))
      const contentType = mimeTypes[extname(file)] ?? 'application/octet-stream'
      response.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': 'no-store',
      })
      if (file === 'sw.js' && workerRevision) {
        response.end(
          Buffer.concat([
            body,
            Buffer.from(`\n// revision ${workerRevision()}\n`),
          ]),
        )
      } else if (file === 'connectivity.json' && connectivityPayload) {
        response.end(JSON.stringify(connectivityPayload()))
      } else {
        response.end(body)
      }
    } catch {
      response.writeHead(404).end()
    }
  })

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', resolve)
  })

  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}${base}`,
    close() {
      server.close()
      server.closeAllConnections()
    },
  }
}

if (import.meta.main) {
  const server = await serveStatic({
    directory: 'dist-pages',
    base: '/BeChat/',
    port: 4174,
  })
  process.stdout.write(`Serving the Pages build at ${server.url}\n`)
}
