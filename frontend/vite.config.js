import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import fs from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const workspaceRoot = path.resolve(__dirname, '..')

function readRequestBody(request) {
  return new Promise((resolve, reject) => {
    let body = ''

    request.on('data', (chunk) => {
      body += chunk
    })

    request.on('end', () => resolve(body))
    request.on('error', reject)
  })
}

function runPythonExport(command, args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      env: {
        ...process.env,
        PYTHONIOENCODING: 'utf-8',
        PYTHONUTF8: '1',
      },
    })

    let stdout = ''
    let stderr = ''

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString()
    })

    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString()
    })

    child.on('error', reject)
    child.on('close', (code) => {
      if (code === 0) {
        resolve({ stdout, stderr })
        return
      }

      reject(new Error(stderr.trim() || stdout.trim() || `Python exited with code ${code}`))
    })
  })
}

function carouselExportPlugin() {
  const exportStore = new Map()

  return {
    name: 'carousel-export-plugin',
    configureServer(server) {
      server.middlewares.use('/api/export-carousel/asset', async (request, response, next) => {
        if (request.method !== 'GET') {
          next()
          return
        }

        try {
          const requestUrl = new URL(request.url || '', 'http://localhost')
          const exportId = requestUrl.searchParams.get('exportId')
          const output = requestUrl.searchParams.get('output')
          const file = requestUrl.searchParams.get('file')

          if (!file) {
            response.statusCode = 400
            response.end('Missing file parameter')
            return
          }

          let exportDir = null

          if (exportId) {
            exportDir = exportStore.get(exportId) || null
          }

          if (!exportDir && output) {
            const resolvedOutput = path.resolve(workspaceRoot, output)
            const workspacePrefix = `${workspaceRoot}${path.sep}`
            if (!resolvedOutput.startsWith(workspacePrefix)) {
              response.statusCode = 400
              response.end('Invalid output path')
              return
            }
            exportDir = resolvedOutput
          }

          if (!exportDir) {
            const fallbackCandidates = [
              path.resolve(workspaceRoot, 'exports/template_slides'),
              path.resolve(workspaceRoot, 'template_slides'),
            ]
            for (const candidate of fallbackCandidates) {
              try {
                await fs.access(path.resolve(candidate, path.basename(file)))
                exportDir = candidate
                break
              } catch {
                // Try next candidate
              }
            }
          }

          if (!exportDir) {
            response.statusCode = 404
            response.end('Unknown asset location')
            return
          }

          const safeFileName = path.basename(file)
          const targetPath = path.resolve(exportDir, safeFileName)
          const dirPrefix = `${path.resolve(exportDir)}${path.sep}`
          if (!targetPath.startsWith(dirPrefix)) {
            response.statusCode = 400
            response.end('Invalid file path')
            return
          }

          const imageBuffer = await fs.readFile(targetPath)
          response.statusCode = 200
          response.setHeader('Content-Type', 'image/png')
          response.setHeader('Cache-Control', 'no-store')
          response.end(imageBuffer)
        } catch {
          response.statusCode = 404
          response.end('Asset not found')
        }
      })

      server.middlewares.use('/api/export-carousel', async (request, response, next) => {
        if (request.method !== 'POST') {
          next()
          return
        }

        try {
          const rawBody = await readRequestBody(request)
          const payload = rawBody ? JSON.parse(rawBody) : {}

          const sourceFile = path.resolve(workspaceRoot, payload.source || 'template.html')
          const outputDir = path.resolve(workspaceRoot, payload.output || 'exports/template_slides')
          const scriptFile = path.resolve(workspaceRoot, payload.script || 'carousel_to_png.py')

          await fs.access(sourceFile)
          await fs.access(scriptFile)

          const pythonCommand = process.env.PYTHON || (process.platform === 'win32' ? 'py' : 'python3')
          const pythonArgs = process.platform === 'win32'
            ? ['-3', '-X', 'utf8', scriptFile, sourceFile]
            : [scriptFile, sourceFile]

          if (payload.output) {
            pythonArgs.push('-o', outputDir)
          }
          if (payload.selector) {
            pythonArgs.push('--selector', String(payload.selector))
          }
          if (payload.width) {
            pythonArgs.push('--width', String(payload.width))
          }
          if (payload.height) {
            pythonArgs.push('--height', String(payload.height))
          }
          if (payload.logo) {
            pythonArgs.push('--logo', path.resolve(workspaceRoot, payload.logo))
          }
          if (payload.prefix) {
            pythonArgs.push('--prefix', String(payload.prefix))
          }
          if (payload.timeout) {
            pythonArgs.push('--timeout', String(payload.timeout))
          }
          if (payload.quiet !== false) {
            pythonArgs.push('--quiet')
          }

          const { stdout, stderr } = await runPythonExport(pythonCommand, pythonArgs, workspaceRoot)
          const files = await fs.readdir(outputDir, { withFileTypes: true })
          const pngFiles = files
            .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.png'))
            .map((entry) => entry.name)
          const exportId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
          exportStore.set(exportId, outputDir)
          const relativeOutput = path.relative(workspaceRoot, outputDir).replaceAll('\\', '/')
          const pngUrls = pngFiles.map((fileName) =>
            `/api/export-carousel/asset?output=${encodeURIComponent(relativeOutput)}&file=${encodeURIComponent(fileName)}`
          )

          response.statusCode = 200
          response.setHeader('Content-Type', 'application/json; charset=utf-8')
          response.end(JSON.stringify({
            ok: true,
            exportId,
            sourceFile,
            scriptFile,
            outputDir,
            pngFiles,
            pngUrls,
            stdout,
            stderr,
          }))
        } catch (error) {
          response.statusCode = 500
          response.setHeader('Content-Type', 'application/json; charset=utf-8')
          response.end(JSON.stringify({
            ok: false,
            error: error?.message || 'Impossible de lancer le script carousel_to_png.py',
          }))
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), carouselExportPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
    dedupe: ['react', 'react-dom'],
  },
})
