import { useState } from 'react'
import { Copy, Film, Image as ImageIcon, RefreshCw, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useMediaLibrary, type StorageMediaItem } from '@/hooks/useMediaLibrary'
import { formatBytes, formatDateID } from '@/lib/utils'

export function AdminMediaPage() {
  const { items, loading, error, refetch, removeMedia } = useMediaLibrary()
  const [deleteTarget, setDeleteTarget] = useState<StorageMediaItem | null>(null)

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      toast.success('URL media disalin ke clipboard.')
    } catch {
      toast.error('Gagal menyalin URL.')
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await removeMedia(deleteTarget.fullPath)
      toast.success('File media berhasil dihapus.')
      setDeleteTarget(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menghapus file.')
    }
  }

  const renderGrid = (filtered: StorageMediaItem[]) => {
    if (loading) {
      return <p className="text-sm text-[#52606D] py-8">Memuat daftar media...</p>
    }
    if (filtered.length === 0) {
      return (
        <div className="rounded-2xl border border-dashed border-[#E6E0D6] bg-white p-10 text-center text-sm text-[#52606D]">
          Belum ada file pada folder ini.
        </div>
      )
    }
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => (
          <div
            key={item.fullPath}
            className="flex flex-col justify-between rounded-2xl border border-[#E6E0D6] bg-white p-4 shadow-xs"
          >
            <div className="space-y-3">
              <div className="aspect-video overflow-hidden rounded-xl bg-[#FAF8F5] border border-[#E6E0D6] flex items-center justify-center">
                {item.folder === 'articles/videos' ? (
                  <video
                    src={item.publicUrl}
                    controls
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <img
                    src={item.publicUrl}
                    alt={item.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div>
                <p className="text-sm font-medium text-[#1F2933] truncate" title={item.name}>
                  {item.name}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#52606D]">
                  <Badge variant="outline" className="text-[10px]">
                    {item.folder}
                  </Badge>
                  <span>{formatBytes(item.size)}</span>
                  <span>&middot;</span>
                  <span>{formatDateID(item.createdAt)}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 pt-3 border-t border-[#E6E0D6]/70">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => void handleCopy(item.publicUrl)}
              >
                <Copy className="h-3.5 w-3.5" />
                Salin URL
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setDeleteTarget(item)}
                aria-label="Hapus file media"
              >
                <Trash2 className="h-4 w-4 text-red-600" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#1F2933]">
            Galeri Media
          </h1>
          <p className="text-sm text-[#52606D]">
            Kelola seluruh gambar ilustrasi, sampul, dan video edukasi.
          </p>
        </div>
        <Button variant="outline" onClick={() => void refetch()}>
          <RefreshCw className="h-4 w-4" />
          Muat Ulang
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </div>
      )}

      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">Semua ({items.length})</TabsTrigger>
          <TabsTrigger value="articles/webp">
            <ImageIcon className="h-3.5 w-3.5 mr-1.5" />
            Gambar ({items.filter((i) => i.folder === 'articles/webp').length})
          </TabsTrigger>
          <TabsTrigger value="articles/videos">
            <Film className="h-3.5 w-3.5 mr-1.5" />
            Video ({items.filter((i) => i.folder === 'articles/videos').length})
          </TabsTrigger>
          <TabsTrigger value="posters/webp">
            Sampul Video ({items.filter((i) => i.folder === 'posters/webp').length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all">{renderGrid(items)}</TabsContent>
        <TabsContent value="articles/webp">
          {renderGrid(items.filter((i) => i.folder === 'articles/webp'))}
        </TabsContent>
        <TabsContent value="articles/videos">
          {renderGrid(items.filter((i) => i.folder === 'articles/videos'))}
        </TabsContent>
        <TabsContent value="posters/webp">
          {renderGrid(items.filter((i) => i.folder === 'posters/webp'))}
        </TabsContent>
      </Tabs>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus File Media?</AlertDialogTitle>
            <AlertDialogDescription>
              File <code>{deleteTarget?.name}</code> akan dihapus permanen dari galeri media.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleDelete()}>Hapus File</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
