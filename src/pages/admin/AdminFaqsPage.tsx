import { useState, type FormEvent } from 'react'
import { Edit3, Plus, Trash2 } from 'lucide-react'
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
import { useAdminArticles, useAdminCategories, useAdminFaqs } from '@/hooks/useEducationData'
import { supabase } from '@/lib/supabase'
import { AGE_GROUPS, type AgeGroup, type ParentFaq } from '@/types/database'

interface FaqFormState {
  question: string
  answer: string
  category_id: string
  age_group: AgeGroup
  related_article_id: string
  sort_order: number
  is_published: boolean
}

const INITIAL_FAQ: FaqFormState = {
  question: '',
  answer: '',
  category_id: '',
  age_group: 'Semua Usia',
  related_article_id: '',
  sort_order: 1,
  is_published: true,
}

export function AdminFaqsPage() {
  const { faqs, loading, refetch } = useAdminFaqs()
  const { categories } = useAdminCategories()
  const { articles } = useAdminArticles()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingFaq, setEditingFaq] = useState<ParentFaq | null>(null)
  const [form, setForm] = useState<FaqFormState>(INITIAL_FAQ)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<ParentFaq | null>(null)

  const openCreate = () => {
    setEditingFaq(null)
    setForm({ ...INITIAL_FAQ, sort_order: faqs.length + 1 })
    setDialogOpen(true)
  }

  const openEdit = (faq: ParentFaq) => {
    setEditingFaq(faq)
    setForm({
      question: faq.question,
      answer: faq.answer,
      category_id: faq.category_id ?? '',
      age_group: faq.age_group,
      related_article_id: faq.related_article_id ?? '',
      sort_order: faq.sort_order,
      is_published: faq.is_published,
    })
    setDialogOpen(true)
  }

  const handleTogglePublished = async (faq: ParentFaq, checked: boolean) => {
    const { error } = await supabase
      .from('parent_faqs')
      .update({ is_published: checked })
      .eq('id', faq.id)
    if (error) {
      toast.error(error.message)
      return
    }
    toast.success(checked ? 'FAQ ditayangkan.' : 'FAQ disembunyikan.')
    await refetch()
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.question.trim() || !form.answer.trim()) {
      toast.error('Pertanyaan dan jawaban wajib diisi.')
      return
    }

    setSaving(true)
    try {
      const payload = {
        question: form.question.trim(),
        answer: form.answer.trim(),
        category_id: form.category_id || null,
        age_group: form.age_group,
        related_article_id: form.related_article_id || null,
        sort_order: Number(form.sort_order) || 0,
        is_published: form.is_published,
      }

      if (editingFaq) {
        const { error } = await supabase
          .from('parent_faqs')
          .update(payload)
          .eq('id', editingFaq.id)
        if (error) throw error
        toast.success('FAQ berhasil diperbarui.')
      } else {
        const { error } = await supabase.from('parent_faqs').insert(payload)
        if (error) throw error
        toast.success('FAQ baru berhasil ditambahkan.')
      }

      setDialogOpen(false)
      await refetch()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan FAQ.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    const { error } = await supabase.from('parent_faqs').delete().eq('id', deleteTarget.id)
    if (error) {
      toast.error(error.message)
      return
    }
    toast.success('FAQ berhasil dihapus.')
    setDeleteTarget(null)
    await refetch()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#1F2933]">
            FAQ Pertanyaan Orang Tua
          </h1>
          <p className="text-sm text-[#52606D]">
            Atur urutan tampil pertanyaan, tautan ke artikel terkait, dan status tayang.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Tambah FAQ
        </Button>
      </div>

      {/* Mobile Modern Card List */}
      <div className="space-y-3 md:hidden">
        {loading ? (
          <div className="rounded-3xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B]">
            Memuat daftar FAQ...
          </div>
        ) : faqs.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center text-sm text-[#64748B]">
            Belum ada FAQ. Klik &ldquo;Tambah FAQ&rdquo; untuk menambahkan.
          </div>
        ) : (
          faqs.map((faq) => (
            <div
              key={faq.id}
              className="rounded-3xl border border-[#E2E8F0]/90 bg-white p-4 shadow-[0_6px_24px_-10px_rgba(11,30,56,0.08)] space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-[#0B1E38] px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                    #{faq.sort_order}
                  </span>
                  <Badge className="text-[10px] px-2 py-0.5">{faq.age_group}</Badge>
                  {faq.category && (
                    <Badge variant="outline" className="text-[10px] px-2 py-0.5">
                      {faq.category.name}
                    </Badge>
                  )}
                </div>

                <Switch
                  checked={faq.is_published}
                  onCheckedChange={(checked) => void handleTogglePublished(faq, checked)}
                  aria-label="Toggle status tayang FAQ"
                />
              </div>

              <div className="space-y-1">
                <h3 className="text-sm font-bold leading-snug text-[#0B1E38]">{faq.question}</h3>
                <p className="text-xs leading-relaxed text-[#64748B] line-clamp-2">{faq.answer}</p>
                {faq.related_article && (
                  <p className="pt-1 text-[11px] font-semibold text-[#3B82F6] truncate">
                    Artikel: {faq.related_article.title}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 border-t border-[#E2E8F0]/70 pt-3">
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => openEdit(faq)}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit FAQ
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 text-red-600 hover:bg-red-50"
                  onClick={() => setDeleteTarget(faq)}
                  aria-label="Hapus FAQ"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block">
        <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-16">Urutan</TableHead>
            <TableHead>Pertanyaan &amp; Jawaban</TableHead>
            <TableHead>Usia &amp; Topik</TableHead>
            <TableHead>Tayang</TableHead>
            <TableHead className="text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center text-[#52606D] py-8">
                Memuat daftar FAQ...
              </TableCell>
            </TableRow>
          ) : faqs.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center text-[#52606D] py-8">
                Belum ada FAQ. Klik &ldquo;Tambah FAQ&rdquo; untuk menambahkan.
              </TableCell>
            </TableRow>
          ) : (
            faqs.map((faq) => (
              <TableRow key={faq.id}>
                <TableCell className="font-mono text-xs font-semibold text-[#52606D]">
                  #{faq.sort_order}
                </TableCell>
                <TableCell className="max-w-md">
                  <div className="font-medium text-[#1F2933]">{faq.question}</div>
                  <p className="text-xs text-[#52606D] line-clamp-2 mt-1">{faq.answer}</p>
                  {faq.related_article && (
                    <span className="mt-1 inline-block text-[11px] font-medium text-[#4A6B5D]">
                      Artikel terkait: {faq.related_article.title}
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge>{faq.age_group}</Badge>
                    {faq.category && <Badge variant="outline">{faq.category.name}</Badge>}
                  </div>
                </TableCell>
                <TableCell>
                  <Switch
                    checked={faq.is_published}
                    onCheckedChange={(checked) => void handleTogglePublished(faq, checked)}
                    aria-label="Toggle status tayang FAQ"
                  />
                </TableCell>
                <TableCell className="text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <Button variant="outline" size="sm" onClick={() => openEdit(faq)}>
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteTarget(faq)}
                      aria-label="Hapus FAQ"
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

      <Sheet open={dialogOpen} onOpenChange={setDialogOpen}>
        <SheetContent side="right" className="w-full sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>{editingFaq ? 'Edit FAQ Orang Tua' : 'Tambah FAQ Baru'}</SheetTitle>
            <SheetDescription>
              Berikan jawaban ringkas, empatik, dan mudah dipahami orang tua.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="faq-q">Pertanyaan Orang Tua</Label>
              <Input
                id="faq-q"
                value={form.question}
                onChange={(e) => setForm((p) => ({ ...p, question: e.target.value }))}
                placeholder="Contoh: Kapan bayi boleh mulai minum air putih?"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="faq-a">Jawaban Medis Ringkas</Label>
              <Textarea
                id="faq-a"
                rows={4}
                value={form.answer}
                onChange={(e) => setForm((p) => ({ ...p, answer: e.target.value }))}
                placeholder="Jelaskan jawaban dengan bahasa yang tenang dan jelas..."
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Tahap Usia</Label>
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
                <Label>Topik Edukasi</Label>
                <Select
                  value={form.category_id || 'none'}
                  onValueChange={(val) =>
                    setForm((p) => ({ ...p, category_id: val === 'none' ? '' : val }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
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
                <Label>Tautkan Artikel Terkait (Opsional)</Label>
                <Select
                  value={form.related_article_id || 'none'}
                  onValueChange={(val) =>
                    setForm((p) => ({ ...p, related_article_id: val === 'none' ? '' : val }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Tidak ada tautan</SelectItem>
                    {articles.map((art) => (
                      <SelectItem key={art.id} value={art.id}>
                        {art.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="faq-order">Urutan Tampil</Label>
                <Input
                  id="faq-order"
                  type="number"
                  min={0}
                  value={form.sort_order}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, sort_order: Number(e.target.value) || 0 }))
                  }
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm cursor-pointer pt-1">
              <Switch
                checked={form.is_published}
                onCheckedChange={(checked) => setForm((p) => ({ ...p, is_published: checked }))}
              />
              <span>Tampilkan di halaman publik</span>
            </label>

            <SheetFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Menyimpan...' : 'Simpan FAQ'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus FAQ?</AlertDialogTitle>
            <AlertDialogDescription>
              Pertanyaan &ldquo;{deleteTarget?.question}&rdquo; akan dihapus permanen.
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
