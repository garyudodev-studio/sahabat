import DOMPurify from 'dompurify'

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
] as const

export const ALLOWED_VIDEO_MIME_TYPES = ['video/mp4', 'video/webm'] as const

export const MAX_IMAGE_INPUT_BYTES = 15 * 1024 * 1024 // 15 MB raw before WebP compression
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024 // 50 MB

export function sanitizeHtml(dirtyHtml: string): string {
  return DOMPurify.sanitize(dirtyHtml, {
    ALLOWED_TAGS: [
      'h2',
      'h3',
      'h4',
      'p',
      'br',
      'strong',
      'em',
      'u',
      'ul',
      'ol',
      'li',
      'blockquote',
      'a',
      'code',
      'hr',
    ],
    ALLOWED_ATTR: ['href', 'target', 'rel'],
    ALLOW_DATA_ATTR: false,
  })
}

export function validateImageFile(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    return {
      valid: false,
      error: 'Format gambar tidak didukung. Gunakan JPG, JPEG, PNG, atau WEBP.',
    }
  }
  if (file.size > MAX_IMAGE_INPUT_BYTES) {
    return {
      valid: false,
      error: 'Ukuran gambar maksimal 15 MB sebelum kompresi.',
    }
  }
  return { valid: true }
}

export function validateVideoFile(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_VIDEO_MIME_TYPES.includes(file.type as (typeof ALLOWED_VIDEO_MIME_TYPES)[number])) {
    return {
      valid: false,
      error: 'Format video tidak didukung. Gunakan MP4 atau WebM.',
    }
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return {
      valid: false,
      error: 'Ukuran video maksimal 50 MB.',
    }
  }
  return { valid: true }
}

export function getSessionRemainingSeconds(expiresAt?: number): number {
  if (!expiresAt) return 0
  return Math.max(0, expiresAt - Math.floor(Date.now() / 1000))
}
