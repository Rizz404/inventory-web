/**
 * Data Matrix decoding with zxing-wasm (FND-12). The reader build and its .wasm are loaded on first
 * use and served from our own origin (not a third-party CDN).
 */
let ready: Promise<typeof import('zxing-wasm/reader')> | null = null

function load() {
  ready ??= (async () => {
    const [mod, wasm] = await Promise.all([import('zxing-wasm/reader'), import('zxing-wasm/reader/zxing_reader.wasm?url')])
    mod.prepareZXingModule({
      overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasm.default : prefix + path) },
    })
    return mod
  })()
  return ready
}

/** Decode the first Data Matrix in a video frame; resolves to the text or null. */
export async function decodeFrame(image: ImageData): Promise<string | null> {
  const { readBarcodes } = await load()
  const results = await readBarcodes(image, { formats: ['DataMatrix'], tryHarder: true, maxNumberOfSymbols: 1 })
  const hit = results.find((r) => r.isValid && r.text)
  return hit?.text ?? null
}

/** Start loading the decoder early (e.g. when the camera permission prompt is shown). */
export function preloadDecoder() {
  void load()
}
