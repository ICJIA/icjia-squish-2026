import { describe, it, expect, vi, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// public/compression-worker.js is a plain worker script. It is run here with a
// stand-in `self`, OffscreenCanvas and createImageBitmap, so its cache can be
// tested without a browser.
const source = readFileSync(resolve(__dirname, '../../../public/compression-worker.js'), 'utf8')

interface FakeBitmap { width: number, height: number, close: ReturnType<typeof vi.fn> }

function loadWorker() {
  const posted: unknown[] = []
  const self: { onmessage?: (e: { data: unknown }) => Promise<void>, postMessage: (m: unknown) => void } = {
    postMessage: m => posted.push(m),
  }
  const bitmaps: FakeBitmap[] = []
  const pendingOpens: Array<() => void> = []
  const createImageBitmap = vi.fn(() => new Promise<FakeBitmap>((done) => {
    const bitmap = { width: 10, height: 10, close: vi.fn() }
    bitmaps.push(bitmap)
    pendingOpens.push(() => done(bitmap))
  }))
  class OffscreenCanvas {
    getContext() { return { fillRect() {}, drawImage() {} } }
    convertToBlob() { return Promise.resolve(new Blob(['x'])) }
  }
  new Function('self', 'OffscreenCanvas', 'createImageBitmap', source)(self, OffscreenCanvas, createImageBitmap)
  const send = (data: unknown) => self.onmessage!({ data })
  return { send, posted, bitmaps, pendingOpens, createImageBitmap }
}

const job = (id: number, key: string) => ({ id, key, file: new Blob(), quality: 75, format: 'image/jpeg', maxPixels: 1e8, maxDimension: 0, cachePixels: 1e6 })

describe('compression worker cache', () => {
  let w: ReturnType<typeof loadWorker>
  beforeEach(() => {
    w = loadWorker()
  })

  it('keeps an opened picture for the next quality change', async () => {
    const first = w.send(job(1, 'k'))
    w.pendingOpens.shift()!()
    await first
    await w.send(job(2, 'k'))

    expect(w.createImageBitmap).toHaveBeenCalledTimes(1)
    expect(w.posted).toHaveLength(2)
  })

  it('does not keep a picture released while it was being compressed', async () => {
    const first = w.send(job(1, 'k'))
    await w.send({ type: 'release', key: 'k' }) // arrives while the picture is still opening
    w.pendingOpens.shift()!()
    await first

    expect(w.bitmaps[0]!.close).toHaveBeenCalled()
  })

  it('does not keep any picture after a release of everything during a job', async () => {
    const first = w.send(job(1, 'k'))
    await w.send({ type: 'release' })
    w.pendingOpens.shift()!()
    await first

    expect(w.bitmaps[0]!.close).toHaveBeenCalled()
  })

  it('still keeps a picture opened again after an earlier release', async () => {
    const first = w.send(job(1, 'k'))
    await w.send({ type: 'release', key: 'k' })
    w.pendingOpens.shift()!()
    await first

    const second = w.send(job(2, 'k'))
    w.pendingOpens.shift()!()
    await second

    expect(w.bitmaps[1]!.close).not.toHaveBeenCalled()
  })
})
