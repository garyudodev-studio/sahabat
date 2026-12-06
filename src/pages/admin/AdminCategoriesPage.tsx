import { useState, type FormEvent } from 'react'
import { Edit3, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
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
import { useAdminCategories } from '@/hooks/useEducationData'
import { supabase } from '@/lib/supabase'
import { AGE_GROUPS, type AgeGroup, type EducationCategory } from '@/types/database'
import { slugify } from '@/lib/utils'

interface CategoryFormState {
  name: string
  slug: string
  age_group: AgeGroup
  description: string
  sort_order: number
}

const INITIAL_CAT: CategoryFormState = {
  name: '',
  slug: '',
  age_group: 'Semua Usia',
  description: '',
  sort_order: 1,
}

export function AdminCategoriesPage() {
  const { categories, loading, refetch } = useAdminCategories()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingCat, setEditingCat] = useState<EducationCategory | null>(null)
  const [form, setForm] = useState<CategoryFormState>(INITIAL_CAT)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<EducationCategory | null>(null)

  const openCreate = () => {
    setEditingCat(null)
    setForm({ ...INITIAL_CAT, sort_order: categories.length + 1 })
    setDialogOpen(true)
  }

  const openEdit = (cat: EducationCategory) => {
    setEditingCat(cat)
    setForm({
      name: cat.name,
      slug: cat.slug,
      age_group: cat.age_group,
      description: cat.description ?? '',
      sort_order: cat.sort_order,
    })
    setDialogOpen(true)
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) {
      toast.error('Nama topik wajib diisi.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        slug: (form.slug || slugify(form.name)).trim(),
        age_group: form.age_group,
        description: form.description.trim() || null,
        sort_order: Number(form.sort_order) || 0,
      }

      if (editingCat) {
        const { error } = await supabase
          .from('education_categories')
          .update(payload)
          .eq('id', editingCat.id)
        if (error) throw error
        toast.success('Kategori berhasil diperbarui.')
      } else {
        const { error } = await supabase.from('education_categories').insert(payload)
        if (error) throw error
        toast.success('Kategori baru berhasil ditambahkan.')
      }
      setDialogOpen(false)
      await refetch()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan kategori.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    const { error } = await supabase
      .from('education_categories')
      .delete()
      .eq('id', deleteTarget.id)
    if (error) {
      toast.error(error.message)
      return
    }
    toast.success('Kategori berhasil dihapus.')
    setDeleteTarget(null)
    await refetch()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#1F2933]">
            Topik &amp; Kategori Edukasi
          </h1>
          <p className="text-sm text-[#52606D]">
            Kelompokkan artikel dan FAQ berdasarkan topik medis serta rentang usia anak.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Tambah Topik
        </Button>
      </div>

      {/* Mobile Modern Card List */}
      <div className="space-y-3 md:hidden">
        {loading ? (
          <div className="rounded-3xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B]">
            Memuat daftar topik...
          </div>
        ) : categories.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center text-sm text-[#64748B]">
            Belum ada kategori.
          </div>
        ) : (
          categories.map((cat) => (
            <div
              key={cat.id}
              className="rounded-3xl border border-[#E2E8F0]/90 bg-white p-4 shadow-[0_6px_24px_-10px_rgba(11,30,56,0.08)] space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#0B1E38] px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                    #{cat.sort_order}
                  </span>
                  <Badge className="text-[10px] px-2 py-0.5">{cat.age_group}</Badge>
                </div>
                <span className="text-[11px] font-mono text-[#94A3B8]">/{cat.slug}</span>
              </div>

              <div className="space-y-1">
                <h3 className="text-sm font-bold text-[#0B1E38]">{cat.name}</h3>
                <p className="text-xs leading-relaxed text-[#64748B]">
                  {cat.description || 'Tidak ada deskripsi singkat.'}
                </p>
              </div>

              <div className="flex items-center gap-2 border-t border-[#E2E8F0]/70 pt-3">
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => openEdit(cat)}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Topik
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 text-red-600 hover:bg-red-50"
                  onClick={() => setDeleteTarget(cat)}
                  aria-label="Hapus kategori"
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
            <TableHead>Nama Topik</TableHead>
            <TableHead>Usia Utama</TableHead>
            <TableHead>Deskripsi</TableHead>
            <TableHead className="text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center text-[#52606D] py-8">
                Memuat daftar topik...
              </TableCell>
            </TableRow>
          ) : categories.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center text-[#52606D] py-8">
                Belum ada kategori.
              </TableCell>
            </TableRow>
          ) : (
            categories.map((cat) => (
              <TableRow key={cat.id}>
                <TableCell className="font-mono text-xs font-semibold text-[#52606D]">
                  #{cat.sort_order}
                </TableCell>
                <TableCell>
                  <div className="font-medium text-[#1F2933]">{cat.name}</div>
                  <div className="text-xs text-[#7B8794]">/{cat.slug}</div>
                </TableCell>
                <TableCell>
                  <Badge>{cat.age_group}</Badge>
                </TableCell>
                <TableCell className="max-w-sm text-xs text-[#52606D]">
                  {cat.description || '-'}
                </TableCell>
                <TableCell className="text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <Button variant="outline" size="sm" onClick={() => openEdit(cat)}>
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteTarget(cat)}
                      aria-label="Hapus kategori"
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
        <SheetContent side="right" className="w-full sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>{editingCat ? 'Edit Topik Edukasi' : 'Tambah Topik Baru'}</SheetTitle>
            <SheetDescription>
              Topik ini digunakan untuk filter cepat di Landing Page orang tua.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="cat-name">Nama Topik</Label>
              <Input
                id="cat-name"
                value={form.name}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    name: e.target.value,
                    slug: editingCat ? p.slug : slugify(e.target.value),
                  }))
                }
                placeholder="Contoh: MPASI & Gizi"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cat-slug">Slug</Label>
                <Input
                  id="cat-slug"
                  value={form.slug}
                  onChange={(e) => setForm((p) => ({ ...p, slug: slugify(e.target.value) }))}
                  required
                />
              </div>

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
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-desc">Deskripsi Singkat</Label>
              <Textarea
                id="cat-desc"
                rows={3}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Penjelasan singkat cakupan topik ini..."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-order">Urutan Tampil</Label>
              <Input
                id="cat-order"
                type="number"
                min={0}
                value={form.sort_order}
                onChange={(e) =>
                  setForm((p) => ({ ...p, sort_order: Number(e.target.value) || 0 }))
                }
              />
            </div>

            <SheetFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Menyimpan...' : 'Simpan Topik'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Topik?</AlertDialogTitle>
            <AlertDialogDescription>
              Topik &ldquo;{deleteTarget?.name}&rdquo; akan dihapus. Artikel terkait tetap aman.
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
