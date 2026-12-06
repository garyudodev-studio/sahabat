import { validateImageFile, validateVideoFile } from '@/lib/security'
import { formatBytes } from '@/lib/utils'

export type ImageTargetRole = 'article' | 'poster'

export interface CompressedWebPResult {
  file: File
  previewUrl: string
  originalSize: number
  compressedSize: number
  savingsPercent: number
  width: number
  height: number
  summaryText: string
}

export interface VideoInspectionResult {
  file: File
  previewUrl: string
  size: number
  durationSeconds: number
  width: number
  height: number
  mimeType: string
}

const MAX_WIDTH_BY_ROLE: Record<ImageTargetRole, number> = {
  article: 1600,
  poster: 800,
}

async function loadImageElement(file: File): Promise<HTMLImageElement> {
  const objectUrl = URL.createObjectURL(file)
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Gagal membaca file gambar.'))
    }
    img.src = objectUrl
  })
}

async function canvasToWebPBlob(
  img: HTMLImageElement,
  targetWidth: number,
  targetHeight: number,
  quality = 0.8,
): Promise<Blob> {
  if (typeof OffscreenCanvas !== 'undefined') {
    const offscreen = new OffscreenCanvas(targetWidth, targetHeight)
    const ctx = offscreen.getContext('2d')
    if (ctx) {
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight)
      return offscreen.convertToBlob({ type: 'image/webp', quality })
    }
  }

  const canvas = document.createElement('canvas')
  canvas.width = targetWidth
  canvas.height = targetHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Browser tidak mendukung Canvas 2D untuk kompresi gambar.')
  }
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight)

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Gagal mengonversi gambar ke format WebP.'))
          return
        }
        resolve(blob)
      },
      'image/webp',
      quality,
    )
  })
}

export async function compressImageToWebP(
  inputFile: File,
  role: ImageTargetRole = 'article',
  quality = 0.8,
): Promise<CompressedWebPResult> {
  const check = validateImageFile(inputFile)
  if (!check.valid) {
    throw new Error(check.error)
  }

  const img = await loadImageElement(inputFile)
  const maxWidth = MAX_WIDTH_BY_ROLE[role]

  let targetWidth = img.naturalWidth
  let targetHeight = img.naturalHeight

  if (targetWidth > maxWidth) {
    const ratio = maxWidth / targetWidth
    targetWidth = maxWidth
    targetHeight = Math.round(targetHeight * ratio)
  }

  const webpBlob = await canvasToWebPBlob(img, targetWidth, targetHeight, quality)
  const baseName = inputFile.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9-_]/g, '-')
  const webpFile = new File([webpBlob], `${baseName}.webp`, { type: 'image/webp' })

  const originalSize = inputFile.size
  const compressedSize = webpFile.size
  const savingsPercent =
    originalSize > 0 ? Math.round(((originalSize - compressedSize) / originalSize) * 100) : 0

  const savingsLabel = savingsPercent >= 0 ? `-${savingsPercent}%` : `+${Math.abs(savingsPercent)}%`
  const summaryText = `${formatBytes(originalSize)} → ${formatBytes(compressedSize)} (${savingsLabel})`

  return {
    file: webpFile,
    previewUrl: URL.createObjectURL(webpFile),
    originalSize,
    compressedSize,
    savingsPercent,
    width: targetWidth,
    height: targetHeight,
    summaryText,
  }
}

export async function inspectVideoFile(inputFile: File): Promise<VideoInspectionResult> {
  const check = validateVideoFile(inputFile)
  if (!check.valid) {
    throw new Error(check.error)
  }

  const previewUrl = URL.createObjectURL(inputFile)

  return new Promise((resolve, reject) => {
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.onloadedmetadata = () => {
      resolve({
        file: inputFile,
        previewUrl,
        size: inputFile.size,
        durationSeconds: Math.round(video.duration || 0),
        width: video.videoWidth || 0,
        height: video.videoHeight || 0,
        mimeType: inputFile.type,
      })
    }
    video.onerror = () => {
      URL.revokeObjectURL(previewUrl)
      reject(new Error('Gagal membaca metadata video. Pastikan file MP4/WebM valid.'))
    }
    video.src = previewUrl
  })
}
