import { LIMITS } from './upload'

/**
 * Encode an asset tag as a Data Matrix PNG (FND-12). bwip-js is loaded on first use and only its
 * Data Matrix encoder is imported. The PNG is small (a few kB), far under Cloudinary's 2 MB limit.
 */
export async function encodeDataMatrix(tag: string, scale = 8): Promise<Blob> {
  const { datamatrix } = await import('bwip-js/browser')
  const canvas = document.createElement('canvas')
  datamatrix(canvas, { bcid: 'datamatrix', text: tag, scale, padding: 2, backgroundcolor: 'FFFFFF' })
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Data Matrix encoding failed')
  if (blob.size > LIMITS.dataMatrix) throw new Error('Data Matrix image exceeds 2 MB')
  return blob
}

/** File wrapper with the name the backend expects for a single upload (`dataMatrixImage`). */
export async function dataMatrixFile(tag: string) {
  return new File([await encodeDataMatrix(tag)], `${tag}.png`, { type: 'image/png' })
}
