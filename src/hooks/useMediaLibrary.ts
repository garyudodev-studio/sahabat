import { useCallback, useEffect, useState } from 'react'
import { MEDIA_BUCKET, supabase } from '@/lib/supabase'

export type MediaFolder = 'articles/webp' | 'articles/videos' | 'posters/webp'

export interface StorageMediaItem {
  id: string
  name: string
  folder: MediaFolder
  fullPath: string
  publicUrl: string
  size: number
  mimeType: string
  createdAt: string
}

const FOLDERS: MediaFolder[] = ['articles/webp', 'articles/videos', 'posters/webp']

export function useMediaLibrary() {
  const [items, setItems] = useState<StorageMediaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchMedia = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const results = await Promise.all(
        FOLDERS.map(async (folder) => {
          const { data, error: listError } = await supabase.storage
            .from(MEDIA_BUCKET)
            .list(folder, {
              limit: 100,
              sortBy: { column: 'created_at', order: 'desc' },
            })

          if (listError) throw listError

          return (data ?? [])
            .filter((entry) => entry.name && !entry.name.startsWith('.'))
            .map((entry) => {
              const fullPath = `${folder}/${entry.name}`
              const {
                data: { publicUrl },
              } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(fullPath)
              const meta = (entry.metadata ?? {}) as Record<string, unknown>

              return {
                id: entry.id ?? fullPath,
                name: entry.name,
                folder,
                fullPath,
                publicUrl,
                size: typeof meta.size === 'number' ? meta.size : 0,
                mimeType:
                  typeof meta.mimetype === 'string'
                    ? meta.mimetype
                    : folder.endsWith('webp')
                      ? 'image/webp'
                      : 'video/mp4',
                createdAt: entry.created_at ?? new Date().toISOString(),
              } satisfies StorageMediaItem
            })
        }),
      )

      setItems(results.flat())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat Media Library.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchMedia()
  }, [fetchMedia])

  const removeMedia = useCallback(
    async (fullPath: string) => {
      const { error: delError } = await supabase.storage.from(MEDIA_BUCKET).remove([fullPath])
      if (delError) throw delError
      await fetchMedia()
    },
    [fetchMedia],
  )

  return { items, loading, error, refetch: fetchMedia, removeMedia }
}
