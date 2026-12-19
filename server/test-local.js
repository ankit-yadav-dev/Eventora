const { spawn } = require('node:child_process')
const { mkdtempSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { once } = require('node:events')
const { MongoClient } = require('mongoose').mongo
const { setTimeout: wait } = require('node:timers/promises')
async function main() {
  const dir = mkdtempSync(join(tmpdir(), 'eventora-test-'))
  const port = String(30000 + require('node:crypto').randomInt(10000))
  const host = '127.0.0.1:' + port
  const proc = spawn(
    'mongod',
    [
      '--bind_ip',
      '127.0.0.1',
      '--port',
      port,
      '--replSet',
      'test',
      '--dbpath',
      dir,
    ],
    { stdio: 'ignore', windowsHide: true },
  )
  const closed = once(proc, 'close')
  const client = new MongoClient(
    'mongodb://' + host + '/?directConnection=true',
    { serverSelectionTimeoutMS: 8000 },
  )
  try {
    await once(proc, 'spawn')
    await client.connect()
    const admin = client.db('admin')
    const opts = await admin.command({ getCmdLineOpts: 1 })
    if (opts.parsed.storage.dbPath !== dir)
      throw Error('Unexpected database path')
    await admin.command({
      replSetInitiate: { _id: 'test', members: [{ _id: 0, host }] },
    })
    for (let i = 0; i < 50; i++) {
      if ((await admin.command({ hello: 1 })).isWritablePrimary) break
      await wait(200)
    }
    const tests = spawn(
      process.execPath,
      ['--test', 'test/api.test.js', 'test/mail.test.js'],
      {
        cwd: __dirname,
        env: { ...process.env, TEST_MONGO_PORT: port },
        stdio: 'inherit',
      },
    )
    const [code] = await once(tests, 'exit')
    process.exitCode = code ?? 1
  } finally {
    await client.close()
    proc.kill()
    await closed
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 })
  }
}
main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
