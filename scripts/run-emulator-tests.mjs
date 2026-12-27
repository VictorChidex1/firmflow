#!/usr/bin/env node
/**
 * Runs the Phase 3 tenancy/rules/callable suite against a throwaway, isolated
 * Firebase Emulator Suite (demo project, random free ports, temporary config).
 * Never touches the developer's running emulator or `.firebase/emulator-data`.
 */
import { spawnSync } from 'node:child_process'
import {
  cpSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
  existsSync,
  mkdirSync,
} from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(scriptDir, '..')
const PROJECT_ID = 'demo-firmflow-phase3'

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer()
    server.unref()
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      server.close(() => resolve(port))
    })
  })
}

async function main() {
  if (!existsSync(path.join(repoRoot, 'functions', 'lib', 'index.js'))) {
    console.error('Functions are not built. Run `npm run functions:build` first.')
    process.exit(1)
  }

  const [authPort, firestorePort, functionsPort, storagePort] = await Promise.all([
    getFreePort(),
    getFreePort(),
    getFreePort(),
    getFreePort(),
  ])

  const tempDir = mkdtempSync(path.join(os.tmpdir(), 'firmflow-phase3-emulator-'))
  try {
    mkdirSync(path.join(tempDir, 'functions-link'), { recursive: true })
    // Firebase resolves function sources relative to the config directory.
    // A symlink keeps this throwaway config pointed at the real Functions build.
    symlinkSync(path.join(repoRoot, 'functions'), path.join(tempDir, 'functions'), 'dir')
    cpSync(path.join(repoRoot, 'firestore.rules'), path.join(tempDir, 'firestore.rules'))
    cpSync(path.join(repoRoot, 'storage.rules'), path.join(tempDir, 'storage.rules'))
    cpSync(
      path.join(repoRoot, 'firestore.indexes.json'),
      path.join(tempDir, 'firestore.indexes.json'),
    )

    writeFileSync(
      path.join(tempDir, 'firebase.json'),
      JSON.stringify(
        {
          firestore: { rules: 'firestore.rules', indexes: 'firestore.indexes.json' },
          storage: { rules: 'storage.rules' },
          functions: { source: 'functions', codebase: 'default' },
          emulators: {
            auth: { port: authPort },
            functions: { port: functionsPort },
            firestore: { port: firestorePort },
            storage: { port: storagePort },
            ui: { enabled: false },
            singleProjectMode: true,
          },
        },
        null,
        2,
      ),
    )

    const testScript = path.join(repoRoot, 'scripts', 'emulator-tenancy-tests.mjs')
    const command = `EMU_PROJECT=${PROJECT_ID} EMU_FUNCTIONS_PORT=${functionsPort} node ${JSON.stringify(testScript)}`
    const result = spawnSync(
      'firebase',
      [
        'emulators:exec',
        '--only',
        'functions,firestore,auth,storage',
        '--project',
        PROJECT_ID,
        '--config',
        path.join(tempDir, 'firebase.json'),
        command,
      ],
      {
        cwd: tempDir,
        env: {
          ...process.env,
          EMU_PROJECT: PROJECT_ID,
          EMU_FUNCTIONS_PORT: String(functionsPort),
          E2E_STORAGE_PORT: String(storagePort),
        },
        stdio: 'inherit',
      },
    )
    process.exitCode = result.status ?? 1
  } finally {
    // Remove only the throwaway temp directory created by this script above.
    rmSync(tempDir, { recursive: true, force: true })
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
