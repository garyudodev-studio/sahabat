import { useState, type ChangeEvent, type FormEvent } from 'react'
import {
  Edit3,
  FileImage,
  Film,
  Plus,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { RichTextEditor } from '@/components/admin/RichTextEditor'
import { useAdminArticles, useAdminCategories } from '@/hooks/useEducationData'
import { MEDIA_BUCKET, supabase } from '@/lib/supabase'
import {
  compressImageToWebP,
  inspectVideoFile,
  type CompressedWebPResult,
  type VideoInspectionResult,
} from '@/utils/mediaCompressor'
import {
  AGE_GROUPS,
  type AgeGroup,
  type ArticleStatus,
  type EducationArticle,
  type MediaMetadata,
  type MediaType,
} from '@/types/database'
import { estimateReadingTime, formatBytes, formatDateID, slugify } from '@/lib/utils'

interface ArticleFormState {
  title: string
  slug: string
  summary: string
  content: string
  category_id: string
  age_group: AgeGroup
  media_type: MediaType
  media_url: string
  poster_url: string
  media_metadata: MediaMetadata
  reading_time_minutes: number
  is_featured: boolean
  status: ArticleStatus
}

const INITIAL_FORM: ArticleFormState = {
  title: '',
  slug: '',
  summary: '',
  content: '',
  category_id: '',
  age_group: 'Semua Usia',
  media_type: 'none',
  media_url: '',
  poster_url: '',
  media_metadata: {},
  reading_time_minutes: 3,
  is_featured: false,
  status: 'draft',
}

export function AdminArticlesPage() {
  const { articles, loading, refetch } = useAdminArticles()
  const { categories } = useAdminCategories()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingArticle, setEditingArticle] = useState<EducationArticle | null>(null)
  const [form, setForm] = useState<ArticleFormState>(INITIAL_FORM)
  const [saving, setSaving] = useState(false)

  const [pendingImage, setPendingImage] = useState<CompressedWebPResult | null>(null)
  const [pendingVideo, setPendingVideo] = useState<VideoInspectionResult | null>(null)
  const [pendingPoster, setPendingPoster] = useState<CompressedWebPResult | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<EducationArticle | null>(null)

  const openCreate = () => {
    setEditingArticle(null)
    setForm(INITIAL_FORM)
    setPendingImage(null)
    setPendingVideo(null)
    setPendingPoster(null)
    setDialogOpen(true)
  }

  const openEdit = (article: EducationArticle) => {
    setEditingArticle(article)
    setForm({
      title: article.title,
      slug: article.slug,
      summary: article.summary,
      content: article.content,
      category_id: article.category_id ?? '',
      age_group: article.age_group,
      media_type: article.media_type,
      media_url: article.media_url ?? '',
      poster_url: article.poster_url ?? '',
      media_metadata: article.media_metadata ?? {},
      reading_time_minutes: article.reading_time_minutes,
      is_featured: article.is_featured,
      status: article.status,
    })
    setPendingImage(null)
    setPendingVideo(null)
    setPendingPoster(null)
    setDialogOpen(true)
  }

  const handleTitleChange = (title: string) => {
    setForm((prev) => ({
      ...prev,
      title,
      slug: editingArticle ? prev.slug : slugify(title),
    }))
  }

  const handleImageSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const compressed = await compressImageToWebP(file, 'article', 0.8)
      setPendingImage(compressed)
      toast.success(`Gambar berhasil dioptimalkan: ${compressed.summaryText}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memproses gambar.')
    }
  }

  const handleVideoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const inspected = await inspectVideoFile(file)
      setPendingVideo(inspected)
      toast.success(
        `Video siap diunggah (${formatBytes(inspected.size)}, ${inspected.durationSeconds} dtk)`,
      )
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal membaca video.')
    }
  }

  const handlePosterSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const compressed = await compressImageToWebP(file, 'poster', 0.8)
      setPendingPoster(compressed)
      toast.success(`Sampul video berhasil dioptimalkan: ${compressed.summaryText}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memproses poster.')
    }
  }

  const uploadToBucket = async (folder: string, file: File) => {
    const fileName = `${Date.now()}-${file.name}`
    const path = `${folder}/${fileName}`
    const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
      contentType: file.type,
      upsert: false,
    })
    if (error) throw error
    const {
      data: { publicUrl },
    } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path)
    return { path, publicUrl }
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.title.trim() || !form.summary.trim() || !form.content.trim()) {
      toast.error('Judul, ringkasan, dan isi artikel wajib diisi.')
      return
    }

    setSaving(true)
    try {
      let finalMediaUrl = form.media_url || null
      let finalPosterUrl = form.poster_url || null
      let finalMeta: MediaMetadata = { ...form.media_metadata }

      if (form.media_type === 'none') {
        finalMediaUrl = null
        finalPosterUrl = null
        finalMeta = {}
      } else if (form.media_type === 'image') {
        if (pendingImage) {
          const uploaded = await uploadToBucket('articles/webp', pendingImage.file)
          finalMediaUrl = uploaded.publicUrl
          finalPosterUrl = null
          finalMeta = {
            original_size: pendingImage.originalSize,
            compressed_size: pendingImage.compressedSize,
            savings_percent: pendingImage.savingsPercent,
            width: pendingImage.width,
            height: pendingImage.height,
            mime_type: 'image/webp',
            storage_path: uploaded.path,
          }
        }
      } else if (form.media_type === 'video') {
        if (pendingVideo) {
          const uploadedVideo = await uploadToBucket('articles/videos', pendingVideo.file)
          finalMediaUrl = uploadedVideo.publicUrl
          finalMeta = {
            ...finalMeta,
            original_size: pendingVideo.size,
            duration_seconds: pendingVideo.durationSeconds,
            width: pendingVideo.width,
            height: pendingVideo.height,
            mime_type: pendingVideo.mimeType,
            storage_path: uploadedVideo.path,
          }
        }
        if (pendingPoster) {
          const uploadedPoster = await uploadToBucket('posters/webp', pendingPoster.file)
          finalPosterUrl = uploadedPoster.publicUrl
          finalMeta = {
            ...finalMeta,
            poster_storage_path: uploadedPoster.path,
          }
        }
        if (!finalMediaUrl) {
          toast.error('Pilih file video MP4/WebM terlebih dahulu.')
          setSaving(false)
          return
        }
        if (!finalPosterUrl) {
          toast.error('Wajib menyertakan gambar sampul video.')
          setSaving(false)
          return
        }
      }

      const payload = {
        title: form.title.trim(),
        slug: (form.slug || slugify(form.title)).trim(),
        summary: form.summary.trim(),
        content: form.content.trim(),
        category_id: form.category_id || null,
        age_group: form.age_group,
        media_type: form.media_type,
        media_url: finalMediaUrl,
        poster_url: finalPosterUrl,
        media_metadata: finalMeta,
        reading_time_minutes:
          form.reading_time_minutes || estimateReadingTime(form.content),
        is_featured: form.is_featured,
        status: form.status,
        published_at:
          form.status === 'published'
            ? editingArticle?.published_at ?? new Date().toISOString()
            : null,
      }

      if (editingArticle) {
        const { error } = await supabase
          .from('education_articles')
          .update(payload)
          .eq('id', editingArticle.id)
        if (error) throw error
        toast.success('Artikel berhasil diperbarui.')
      } else {
        const { error } = await supabase.from('education_articles').insert(payload)
        if (error) throw error
        toast.success('Artikel baru berhasil disimpan.')
      }

      setDialogOpen(false)
      await refetch()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan artikel.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      const { error } = await supabase
        .from('education_articles')
        .delete()
        .eq('id', deleteTarget.id)
      if (error) throw error
      toast.success('Artikel berhasil dihapus.')
      setDeleteTarget(null)
      await refetch()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menghapus artikel.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#1F2933]">
            Artikel Edukasi Orang Tua
          </h1>
          <p className="text-sm text-[#52606D]">
            Kelola artikel edukasi beserta gambar atau video pendukung.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Tulis Artikel
        </Button>
      </div>

      {/* Mobile Modern Card List */}
      <div className="space-y-3 md:hidden">
        {loading ? (
          <div className="rounded-3xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B]">
            Memuat daftar artikel...
          </div>
        ) : articles.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center text-sm text-[#64748B]">
            Belum ada artikel. Klik &ldquo;Tulis Artikel&rdquo; untuk memulai.
          </div>
        ) : (
          articles.map((article) => {
            const thumbUrl = article.poster_url || article.media_url
            return (
              <div
                key={article.id}
                className="rounded-3xl border border-[#E2E8F0]/90 bg-white p-4 shadow-[0_6px_24px_-10px_rgba(11,30,56,0.08)] space-y-3.5"
              >
                <div className="flex gap-3.5">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-[#EAF1FA] flex items-center justify-center">
                    {thumbUrl ? (
                      <img
                        src={thumbUrl}
                        alt={article.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : article.media_type === 'video' ? (
                      <Film className="h-6 w-6 text-[#0B1E38]/50" />
                    ) : (
                      <FileImage className="h-6 w-6 text-[#0B1E38]/40" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant={article.status === 'published' ? 'default' : 'warning'}
                        className="text-[10px] px-2 py-0.5"
                      >
                        {article.status === 'published' ? 'Tayang' : 'Draft'}
                      </Badge>
                      <Badge variant="outline" className="text-[10px] px-2 py-0.5">
                        {article.age_group}
                      </Badge>
                      {article.is_featured && (
                        <Badge variant="dark" className="text-[10px] px-2 py-0.5">
                          <Sparkles className="h-2.5 w-2.5" /> Utama
                        </Badge>
                      )}
                    </div>
                    <h3 className="text-sm font-bold leading-snug text-[#0B1E38] line-clamp-2">
                      {article.title}
                    </h3>
                    <p className="text-[11px] text-[#64748B] truncate">
                      {article.reading_time_minutes} mnt baca &middot;{' '}
                      {formatDateID(article.updated_at)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 border-t border-[#E2E8F0]/70 pt-3">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="flex-1"
                    onClick={() => openEdit(article)}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit Artikel
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 text-red-600 hover:bg-red-50"
                    onClick={() => setDeleteTarget(article)}
                    aria-label="Hapus artikel"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block">
        <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Judul Artikel</TableHead>
            <TableHead>Usia &amp; Topik</TableHead>
            <TableHead>Media</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center text-[#52606D] py-8">
                Memuat daftar artikel...
              </TableCell>
            </TableRow>
          ) : articles.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center text-[#52606D] py-8">
                Belum ada artikel. Klik &ldquo;Tulis Artikel&rdquo; untuk memulai.
              </TableCell>
            </TableRow>
          ) : (
            articles.map((article) => (
              <TableRow key={article.id}>
                <TableCell className="max-w-xs">
                  <div className="font-medium text-[#1F2933]">{article.title}</div>
                  <div className="text-xs text-[#52606D] mt-0.5">
                    /{article.slug} &middot; {article.reading_time_minutes} mnt baca
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge>{article.age_group}</Badge>
                    {article.category && (
                      <Badge variant="outline">{article.category.name}</Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  {article.media_type === 'image' && (
                    <Badge variant="outline">
                      <FileImage className="h-3 w-3" /> Gambar
                    </Badge>
                  )}
                  {article.media_type === 'video' && (
                    <Badge variant="outline">
                      <Film className="h-3 w-3" /> Video
                    </Badge>
                  )}
                  {article.media_type === 'none' && (
                    <span className="text-xs text-[#7B8794]">Teks saja</span>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={article.status === 'published' ? 'default' : 'warning'}>
                      {article.status === 'published' ? 'Tayang' : 'Draft'}
                    </Badge>
                    {article.is_featured && (
                      <Badge variant="terracotta">
                        <Sparkles className="h-3 w-3" /> Utama
                      </Badge>
                    )}
                  </div>
                  <div className="text-[11px] text-[#7B8794] mt-1">
                    {formatDateID(article.updated_at)}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <Button variant="outline" size="sm" onClick={() => openEdit(article)}>
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteTarget(article)}
                      aria-label="Hapus artikel"
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
        </Table>
      </div>

      {/* Article Create/Edit Sheet */}
      <Sheet open={dialogOpen} onOpenChange={setDialogOpen}>
        <SheetContent side="right" className="w-full sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>
              {editingArticle ? 'Edit Artikel Edukasi' : 'Tulis Artikel Edukasi Baru'}
            </SheetTitle>
            <SheetDescription>
              Lengkapi materi edukasi untuk orang tua. Media gambar akan dioptimalkan otomatis agar ringan dibuka.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="art-title">Judul Artikel</Label>
                <Input
                  id="art-title"
                  value={form.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Contoh: Panduan Tekstur MPASI Bertahap"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="art-slug">Slug URL</Label>
                <Input
                  id="art-slug"
                  value={form.slug}
                  onChange={(e) => setForm((p) => ({ ...p, slug: slugify(e.target.value) }))}
                  placeholder="panduan-tekstur-mpasi"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>Kelompok Usia</Label>
                <Select
                  value={form.age_group}
                  onValueChange={(val) => setForm((p) => ({ ...p, age_group: val as AgeGroup }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {AGE_GROUPS.map((age) => (
                      <SelectItem key={age} value={age}>
                        {age}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Topik / Kategori</Label>
                <Select
                  value={form.category_id || 'none'}
                  onValueChange={(val) =>
                    setForm((p) => ({ ...p, category_id: val === 'none' ? '' : val }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Tanpa Kategori</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="art-readtime">Estimasi Baca (Menit)</Label>
                <Input
                  id="art-readtime"
                  type="number"
                  min={1}
                  max={60}
                  value={form.reading_time_minutes}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      reading_time_minutes: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="art-summary">Ringkasan Singkat</Label>
              <Textarea
                id="art-summary"
                rows={2}
                value={form.summary}
                onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
                placeholder="Ringkasan 1-2 kalimat yang tampil di kartu artikel..."
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Isi Artikel</Label>
              <RichTextEditor
                value={form.content}
                onChange={(html) =>
                  setForm((p) => ({
                    ...p,
                    content: html,
                    reading_time_minutes: estimateReadingTime(html),
                  }))
                }
                placeholder="Tulis isi edukasi untuk orang tua di sini..."
              />
            </div>

            {/* Media Type & WebP / Video Compressor */}
            <div className="rounded-2xl border border-[#E6E0D6] bg-[#FAF8F5] p-4 space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <Label>Media Artikel</Label>
                <Select
                  value={form.media_type}
                  onValueChange={(val) =>
                    setForm((p) => ({ ...p, media_type: val as MediaType }))
                  }
                >
                  <SelectTrigger className="sm:w-52">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Tanpa Media</SelectItem>
                    <SelectItem value="image">Gambar Ilustrasi</SelectItem>
                    <SelectItem value="video">Video + Sampul</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {form.media_type === 'image' && (
                <div className="space-y-3">
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#4A6B5D]/50 bg-white px-4 py-4 text-sm font-medium text-[#4A6B5D] hover:bg-[#E8F0EC]/40 transition-colors">
                    <UploadCloud className="h-4 w-4" />
                    <span>Pilih Gambar Ilustrasi (JPG / PNG)</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => void handleImageSelect(e)}
                    />
                  </label>

                  {pendingImage && (
                    <div className="flex items-center gap-4 rounded-xl border border-[#4A6B5D]/30 bg-[#E8F0EC]/60 p-3">
                      <img
                        src={pendingImage.previewUrl}
                        alt="Preview WebP"
                        className="h-16 w-24 rounded-lg object-cover"
                      />
                      <div className="text-xs space-y-1">
                        <p className="font-semibold text-[#385347]">
                          Gambar siap diunggah ({pendingImage.width}x{pendingImage.height}px)
                        </p>
                        <p className="text-[#1F2933] font-mono">{pendingImage.summaryText}</p>
                      </div>
                    </div>
                  )}

                  {!pendingImage && form.media_url && (
                    <div className="flex items-center gap-3 text-xs text-[#52606D]">
                      <img
                        src={form.media_url}
                        alt="Media saat ini"
                        className="h-14 w-20 rounded-lg object-cover border border-[#E6E0D6]"
                      />
                      <span>Gambar tersimpan saat ini</span>
                    </div>
                  )}
                </div>
              )}

              {form.media_type === 'video' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label className="text-xs">1. File Video (MP4 / WebM, maks 50 MB)</Label>
                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#4A6B5D]/50 bg-white px-3 py-3 text-xs font-medium text-[#4A6B5D] hover:bg-[#E8F0EC]/40">
                      <Film className="h-4 w-4" />
                      <span>{pendingVideo ? pendingVideo.file.name : 'Pilih Video MP4/WebM'}</span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm"
                        className="hidden"
                        onChange={(e) => void handleVideoSelect(e)}
                      />
                    </label>
                    {pendingVideo && (
                      <p className="text-[11px] text-[#385347]">
                        Ukuran: {formatBytes(pendingVideo.size)} &middot; Durasi:{' '}
                        {pendingVideo.durationSeconds} detik
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs">2. Sampul Video (Wajib)</Label>
                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#C96A4B]/50 bg-white px-3 py-3 text-xs font-medium text-[#C96A4B] hover:bg-[#FBF0EC]/60">
                      <FileImage className="h-4 w-4" />
                      <span>{pendingPoster ? pendingPoster.file.name : 'Pilih Gambar Sampul'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => void handlePosterSelect(e)}
                      />
                    </label>
                    {pendingPoster && (
                      <p className="text-[11px] text-[#385347] font-mono">
                        {pendingPoster.summaryText}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <Switch
                    checked={form.is_featured}
                    onCheckedChange={(checked) =>
                      setForm((p) => ({ ...p, is_featured: checked }))
                    }
                  />
                  <span>Jadikan Artikel Utama</span>
                </label>

                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <Switch
                    checked={form.status === 'published'}
                    onCheckedChange={(checked) =>
                      setForm((p) => ({ ...p, status: checked ? 'published' : 'draft' }))
                    }
                  />
                  <span>Langsung Tayangkan</span>
                </label>
              </div>
            </div>

            <SheetFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Menyimpan...' : editingArticle ? 'Simpan Perubahan' : 'Simpan Artikel'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Artikel?</AlertDialogTitle>
            <AlertDialogDescription>
              Artikel &ldquo;{deleteTarget?.title}&rdquo; akan dihapus permanen dari database.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleDelete()}>Hapus</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
