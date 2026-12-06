import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  CircleDashed,
  ExternalLink,
  FileText,
  FolderTree,
  HelpCircle,
  Image as ImageIcon,
  PenLine,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/contexts/AuthContext'
import { useAdminArticles, useAdminCategories, useAdminFaqs } from '@/hooks/useEducationData'
import { useMediaLibrary } from '@/hooks/useMediaLibrary'
import { AGE_GROUPS } from '@/types/database'
import { formatBytes, formatDateID } from '@/lib/utils'

const DONUT_COLORS = ['#0B1E38', '#3B82F6', '#60A5FA', '#93C5FD', '#CBD5E1']

export function AdminDashboardPage() {
  const { profile, user } = useAuth()
  const { articles } = useAdminArticles()
  const { faqs } = useAdminFaqs()
  const { categories } = useAdminCategories()
  const { items: mediaItems } = useMediaLibrary()

  const publishedArticles = articles.filter((a) => a.status === 'published').length
  const draftArticles = articles.length - publishedArticles
  const articlePublishPct =
    articles.length > 0 ? Math.round((publishedArticles / articles.length) * 100) : 0

  const publishedFaqs = faqs.filter((f) => f.is_published).length
  const faqPublishPct = faqs.length > 0 ? Math.round((publishedFaqs / faqs.length) * 100) : 0

  const totalMediaBytes = mediaItems.reduce((sum, item) => sum + item.size, 0)

  const ageDistribution = useMemo(() => {
    const total = articles.length || 1
    return AGE_GROUPS.map((age, index) => {
      const count = articles.filter((a) => a.age_group === age).length
      const pct = Math.round((count / total) * 100)
      return {
        age,
        count,
        pct,
        color: DONUT_COLORS[index % DONUT_COLORS.length],
      }
    })
  }, [articles])

  // Build SVG donut segments
  const donutSegments = useMemo(() => {
    const radius = 44
    const circumference = 2 * Math.PI * radius
    let cumulativePct = 0

    return ageDistribution
      .filter((d) => d.count > 0)
      .map((item) => {
        const dashLength = (item.pct / 100) * circumference
        const dashOffset = -((cumulativePct / 100) * circumference)
        cumulativePct += item.pct
        return {
          ...item,
          radius,
          circumference,
          dashLength,
          dashOffset,
        }
      })
  }, [ageDistribution])

  const journeyItems = [
    {
      title: 'Artikel Edukasi',
      subtitle: `${publishedArticles} tayang, ${draftArticles} draft`,
      to: '/admin/articles',
      icon: FileText,
      ready: publishedArticles > 0,
    },
    {
      title: 'FAQ Orang Tua',
      subtitle: `${publishedFaqs} dari ${faqs.length} pertanyaan aktif`,
      to: '/admin/faqs',
      icon: HelpCircle,
      ready: publishedFaqs > 0,
    },
    {
      title: 'Topik & Kategori Usia',
      subtitle: `${categories.length} topik terpetakan`,
      to: '/admin/categories',
      icon: FolderTree,
      ready: categories.length > 0,
    },
    {
      title: 'Galeri Media',
      subtitle: `${mediaItems.length} file (${formatBytes(totalMediaBytes)})`,
      to: '/admin/media',
      icon: ImageIcon,
      ready: mediaItems.length > 0,
    },
  ]

  return (
    <div className="space-y-6">
      {/* Mobile-first Greeting Header (mirrors Screen 2 "Your Wedding Plan") */}
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-[#0B1E38] sm:text-3xl">
          Ringkasan Pustaka Edukasi
        </h1>
        <p className="text-xs sm:text-sm text-[#64748B]">
          {formatDateID(new Date().toISOString())} &middot;{' '}
          {profile?.full_name || user?.email || 'Tim Dokter Anak'}
        </p>
      </div>

      {/* Top 2 Progress Cards (mirrors "Total Budget" & "Planning Progress") */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-3 flex-row items-center justify-between space-y-0">
            <span className="text-xs font-semibold text-[#64748B]">Publikasi Artikel</span>
            <Link
              to="/admin/articles"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EAF1FA] text-[#0B1E38] hover:bg-[#DCE7F7] transition-colors"
              aria-label="Kelola artikel"
            >
              <PenLine className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-2xl sm:text-3xl font-bold text-[#0B1E38]">
              {publishedArticles}{' '}
              <span className="text-base font-medium text-[#64748B]">
                / {articles.length} Artikel
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EAF1FA]">
              <div
                className="h-full rounded-full bg-[#0B1E38] transition-all duration-500"
                style={{ width: `${articlePublishPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-[#64748B]">
              <span>{publishedArticles} sudah tayang</span>
              <span>{draftArticles} masih draft</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3 flex-row items-center justify-between space-y-0">
            <span className="text-xs font-semibold text-[#64748B]">
              Kelengkapan Tanya Jawab (FAQ)
            </span>
            <Badge>{faqPublishPct}%</Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-2xl sm:text-3xl font-bold text-[#0B1E38]">
              {publishedFaqs}{' '}
              <span className="text-base font-medium text-[#64748B]">
                / {faqs.length} FAQ Aktif
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EAF1FA]">
              <div
                className="h-full rounded-full bg-[#3B82F6] transition-all duration-500"
                style={{ width: `${faqPublishPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-[#64748B]">
              <span>Terhubung ke halaman orang tua</span>
              <span>{categories.length} topik</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Dark Primary Action Banner (mirrors "Continue Planning →") */}
      <Link
        to="/admin/articles"
        className="flex items-center justify-between gap-4 rounded-2xl bg-[#0B1E38] p-4 sm:p-5 text-white shadow-md transition-transform hover:-translate-y-0.5"
      >
        <div className="space-y-0.5">
          <p className="text-sm sm:text-base font-bold">Tulis atau Perbarui Artikel Edukasi</p>
          <p className="text-xs text-[#93C5FD]">
            Siapkan materi edukasi baru dengan gambar atau video yang ringan dimuat
          </p>
        </div>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white">
          <ArrowRight className="h-4 w-4" />
        </span>
      </Link>

      {/* Bottom 2-Column Grid: Checklist Journey + Donut Chart Breakdown */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Journey / Checklist List (mirrors "Your Wedding Journey") */}
        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Alur Pengelolaan Konten</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-[#E2E8F0]">
            {journeyItems.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-center justify-between gap-3 py-3.5 first:pt-2 last:pb-1 group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.ready ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0B1E38]" />
                    ) : (
                      <CircleDashed className="h-5 w-5 shrink-0 text-[#94A3B8]" />
                    )}
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EAF1FA] text-[#0B1E38]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0B1E38] group-hover:text-[#2563EB] truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-[#64748B] truncate">{item.subtitle}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#94A3B8] group-hover:translate-x-0.5 transition-transform" />
                </Link>
              )
            })}

            <Link
              to="/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-3 py-3.5 last:pb-1 group"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                  <ExternalLink className="h-4 w-4 text-[#3B82F6]" />
                </span>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EAF1FA] text-[#0B1E38]">
                  <ExternalLink className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#0B1E38] group-hover:text-[#2563EB]">
                    Pratinjau Halaman Orang Tua
                  </p>
                  <p className="text-xs text-[#64748B]">Buka tampilan publik di tab baru</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#94A3B8]" />
            </Link>
          </CardContent>
        </Card>

        {/* Donut Chart Breakdown (mirrors "Budget Breakdown") */}
        <Card className="lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Distribusi Artikel per Usia</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="relative mx-auto flex h-36 w-36 items-center justify-center">
              <svg viewBox="0 0 110 110" className="h-full w-full -rotate-90">
                <circle
                  cx="55"
                  cy="55"
                  r="44"
                  fill="none"
                  stroke="#EAF1FA"
                  strokeWidth="14"
                />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.age}
                    cx="55"
                    cy="55"
                    r={seg.radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="14"
                    strokeDasharray={`${seg.dashLength} ${seg.circumference}`}
                    strokeDashoffset={seg.dashOffset}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xl font-bold text-[#0B1E38]">{articles.length}</span>
                <span className="text-[10px] font-medium text-[#64748B]">Total Artikel</span>
              </div>
            </div>

            <div className="space-y-2.5">
              {ageDistribution.map((item) => (
                <div key={item.age} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="font-medium text-[#334155]">{item.age}</span>
                  </div>
                  <div className="flex items-center gap-3 font-semibold text-[#0B1E38]">
                    <span>{item.count} artikel</span>
                    <span className="w-8 text-right text-[#64748B]">{item.pct}%</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
