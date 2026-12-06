import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Baby,
  Backpack,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Footprints,
  HelpCircle,
  Home,
  Play,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Stethoscope,
  Utensils,
  X,
} from 'lucide-react'
import { PublicHeader } from '@/components/public/PublicHeader'
import { PublicFooter } from '@/components/public/PublicFooter'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { usePublicEducationData } from '@/hooks/useEducationData'
import { AGE_GROUPS, type EducationArticle } from '@/types/database'
import { cn, formatDateID } from '@/lib/utils'

const AGE_ICON_MAP = {
  Semua: Sparkles,
  '0-6 Bulan': Baby,
  '6-12 Bulan': Utensils,
  '1-3 Tahun': Footprints,
  '3-5 Tahun': Backpack,
  'Semua Usia': Stethoscope,
} as const

function BentoArticleCard({
  article,
  featured = false,
  className,
}: {
  article: EducationArticle
  featured?: boolean
  className?: string
}) {
  const hasImage = article.media_type === 'image' && article.media_url
  const hasVideoPoster = article.media_type === 'video' && article.poster_url
  const imageSrc = hasImage ? article.media_url : hasVideoPoster ? article.poster_url : null

  return (
    <Link
      to={`/artikel/${article.slug}`}
      className={cn(
        'group relative flex flex-col justify-between gap-6 overflow-hidden rounded-3xl p-6 sm:p-7 shadow-[0_10px_30px_-10px_rgba(11,30,56,0.18)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl',
        featured ? 'min-h-[270px] sm:min-h-[300px]' : 'min-h-[260px] sm:min-h-[290px]',
        !imageSrc && 'bg-gradient-to-br from-[#0B1E38] via-[#15345E] to-[#234E86]',
        className,
      )}
    >
      {imageSrc ? (
        <>
          <img
            src={imageSrc}
            alt={article.title}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1E38]/95 via-[#0B1E38]/55 to-[#0B1E38]/10" />
        </>
      ) : (
        <div className="pointer-events-none absolute right-6 top-6 opacity-15">
          <Stethoscope className="h-24 w-24 text-white" />
        </div>
      )}

      {/* Top badges */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-[#0B1E38] shadow-xs">
            {article.age_group}
          </span>
          {article.category && (
            <span className="rounded-full bg-[#0B1E38]/65 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-xs border border-white/15">
              {article.category.name}
            </span>
          )}
        </div>

        {article.media_type === 'video' && (
          <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#0B1E38]">
            <Play className="h-3 w-3 fill-current" /> Video
          </span>
        )}
      </div>

      {/* Bottom content + circular arrow button matching reference */}
      <div className="relative z-10 flex items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-xl">
          <h3
            className={cn(
              'font-bold leading-snug text-white',
              featured ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg',
            )}
          >
            {article.title}
          </h3>
          <p className="text-xs sm:text-sm text-[#CBD5E1] line-clamp-2">{article.summary}</p>
          <div className="flex items-center gap-2 pt-1 text-[11px] font-medium text-[#93C5FD]">
            <Clock className="h-3.5 w-3.5" />
            <span>{article.reading_time_minutes} menit baca</span>
            <span>&middot;</span>
            <span>{formatDateID(article.published_at ?? article.created_at)}</span>
          </div>
        </div>

        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#0B1E38] shadow-md transition-transform duration-200 group-hover:scale-110">
          <ArrowRight className="h-4 w-4" />
        </span>
      </div>
    </Link>
  )
}

export function LandingPage() {
  const { articles, categories, faqs, loading, error } = usePublicEducationData()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedAge, setSelectedAge] = useState<string>('Semua')
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('Semua')
  const [showTopicFilters, setShowTopicFilters] = useState(false)
  const [activeSection, setActiveSection] = useState<'home' | 'artikel' | 'faq'>('home')
  const carouselRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const updateActiveSection = () => {
      if (window.scrollY < 140) {
        setActiveSection('home')
        return
      }

      const faqEl = document.getElementById('faq')
      const artikelEl = document.getElementById('artikel')
      const nearBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 80

      if (nearBottom || (faqEl && faqEl.getBoundingClientRect().top <= window.innerHeight * 0.45)) {
        setActiveSection('faq')
      } else if (
        artikelEl &&
        artikelEl.getBoundingClientRect().top <= window.innerHeight * 0.5
      ) {
        setActiveSection('artikel')
      } else {
        setActiveSection('home')
      }
    }

    updateActiveSection()
    window.addEventListener('scroll', updateActiveSection, { passive: true })
    return () => window.removeEventListener('scroll', updateActiveSection)
  }, [])
  const isMouseDownRef = useRef(false)
  const hasDraggedRef = useRef(false)
  const dragStartXRef = useRef(0)
  const dragStartScrollRef = useRef(0)
  const [isDragging, setIsDragging] = useState(false)

  const scrollCarousel = (direction: 'left' | 'right') => {
    const el = carouselRef.current
    if (!el) return
    const offset = direction === 'left' ? -360 : 360
    el.scrollBy({ left: offset, behavior: 'smooth' })
  }

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = carouselRef.current
    if (!el) return
    isMouseDownRef.current = true
    hasDraggedRef.current = false
    dragStartXRef.current = e.pageX - el.offsetLeft
    dragStartScrollRef.current = el.scrollLeft
    setIsDragging(true)
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isMouseDownRef.current) return
    const el = carouselRef.current
    if (!el) return
    const x = e.pageX - el.offsetLeft
    const walk = x - dragStartXRef.current
    if (Math.abs(walk) > 6) {
      hasDraggedRef.current = true
    }
    el.scrollLeft = dragStartScrollRef.current - walk
  }

  const stopDragging = () => {
    if (!isMouseDownRef.current) return
    isMouseDownRef.current = false
    setIsDragging(false)
  }

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (hasDraggedRef.current) {
      e.preventDefault()
      e.stopPropagation()
      hasDraggedRef.current = false
    }
  }

  const normalizedQuery = searchQuery.trim().toLowerCase()

  const filteredArticles = useMemo(() => {
    return articles.filter((item) => {
      const matchAge = selectedAge === 'Semua' || item.age_group === selectedAge
      const matchCat =
        selectedCategoryId === 'Semua' || item.category_id === selectedCategoryId
      const matchQuery =
        !normalizedQuery ||
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.summary.toLowerCase().includes(normalizedQuery) ||
        (item.category?.name.toLowerCase().includes(normalizedQuery) ?? false)
      return matchAge && matchCat && matchQuery
    })
  }, [articles, selectedAge, selectedCategoryId, normalizedQuery])

  const filteredFaqs = useMemo(() => {
    return faqs.filter((item) => {
      const matchAge = selectedAge === 'Semua' || item.age_group === selectedAge
      const matchCat =
        selectedCategoryId === 'Semua' || item.category_id === selectedCategoryId
      const matchQuery =
        !normalizedQuery ||
        item.question.toLowerCase().includes(normalizedQuery) ||
        item.answer.toLowerCase().includes(normalizedQuery)
      return matchAge && matchCat && matchQuery
    })
  }, [faqs, selectedAge, selectedCategoryId, normalizedQuery])

  const featuredArticle = useMemo(() => {
    return filteredArticles.find((a) => a.is_featured) ?? filteredArticles[0] ?? null
  }, [filteredArticles])

  const secondaryArticles = useMemo(() => {
    if (!featuredArticle) return []
    return filteredArticles.filter((a) => a.id !== featuredArticle.id)
  }, [filteredArticles, featuredArticle])

  const resetFilters = () => {
    setSearchQuery('')
    setSelectedAge('Semua')
    setSelectedCategoryId('Semua')
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB]">
      <PublicHeader variant="navy" />

      <main className="flex-1">
        {/* Deep Navy Hero Header matching reference Screen 2 */}
        <section className="bg-[#0B1E38] text-white pb-14 pt-4 sm:pt-8">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-6">
            <div className="max-w-2xl space-y-2">
              <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
                Temukan Panduan
                <span className="block text-[#7EB2FF]">Tumbuh Kembang Anak</span>
              </h1>
              <p className="text-sm sm:text-base text-[#CBD5E1] pt-1">
                Bacaan medis tepercaya untuk mendampingi Ayah &amp; Bunda dari bayi baru lahir hingga
                usia prasekolah.
              </p>
            </div>

            {/* Pill Search Bar + Circular Filter Toggle Button */}
            <div className="flex items-center gap-3 max-w-2xl">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari artikel MPASI, demam, imunisasi, atau pertanyaan..."
                  className="h-12 w-full rounded-full bg-white pl-11 pr-10 text-sm text-[#0F172A] placeholder:text-[#94A3B8] shadow-lg focus:outline-none focus:ring-2 focus:ring-[#7EB2FF]"
                  aria-label="Cari artikel atau pertanyaan"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#64748B] hover:bg-[#F4F7FB] cursor-pointer"
                    aria-label="Hapus pencarian"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowTopicFilters((prev) => !prev)}
                className={cn(
                  'flex h-12 w-12 shrink-0 items-center justify-center rounded-full shadow-lg transition-colors cursor-pointer',
                  showTopicFilters || selectedCategoryId !== 'Semua'
                    ? 'bg-[#7EB2FF] text-[#0B1E38]'
                    : 'bg-white text-[#0B1E38] hover:bg-[#EAF1FA]',
                )}
                title="Filter topik edukasi"
                aria-label="Toggle filter topik"
              >
                <SlidersHorizontal className="h-5 w-5" />
              </button>
            </div>
          </div>
        </section>

        {/* Overlapping Curved Light Sheet */}
        <div className="relative -mt-6 rounded-t-[32px] bg-[#F4F7FB] pt-8">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
            {/* Optional Expandable Topic Filter */}
            {(showTopicFilters || selectedCategoryId !== 'Semua') && categories.length > 0 && (
              <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#0B1E38]">
                    Filter Topik Edukasi
                  </span>
                  {selectedCategoryId !== 'Semua' && (
                    <button
                      type="button"
                      onClick={() => setSelectedCategoryId('Semua')}
                      className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
                    >
                      Reset topik
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCategoryId('Semua')}
                    className={cn(
                      'rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                      selectedCategoryId === 'Semua'
                        ? 'bg-[#0B1E38] text-white'
                        : 'bg-[#EAF1FA] text-[#0B1E38] hover:bg-[#DCE7F7]',
                    )}
                  >
                    Semua Topik
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className={cn(
                        'rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                        selectedCategoryId === cat.id
                          ? 'bg-[#0B1E38] text-white'
                          : 'bg-[#EAF1FA] text-[#0B1E38] hover:bg-[#DCE7F7]',
                      )}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Error banner if needed */}
            {error && (
              <div className="rounded-3xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                Gagal memuat konten: {error}
              </div>
            )}

            {/* Top Grid: Overview + Quick Access Age Circles (mirrors Screen 1) */}
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Soft Ice-Blue Overview Card */}
              <div className="lg:col-span-5 rounded-3xl bg-[#EAF1FA] p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#0B1E38]">Ringkasan Pustaka</h2>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#0B1E38]">
                    Terbaru
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-white p-3.5 shadow-xs">
                    <p className="text-[11px] font-medium text-[#64748B]">Artikel</p>
                    <p className="mt-1 text-2xl font-bold text-[#0B1E38]">{articles.length}</p>
                    <p className="mt-1 text-[10px] font-semibold text-[#3B82F6]">Terverifikasi</p>
                  </div>
                  <div className="rounded-2xl bg-white p-3.5 shadow-xs">
                    <p className="text-[11px] font-medium text-[#64748B]">FAQ</p>
                    <p className="mt-1 text-2xl font-bold text-[#0B1E38]">{faqs.length}</p>
                    <p className="mt-1 text-[10px] font-semibold text-[#3B82F6]">Tanya Jawab</p>
                  </div>
                  <div className="rounded-2xl bg-white p-3.5 shadow-xs">
                    <p className="text-[11px] font-medium text-[#64748B]">Topik</p>
                    <p className="mt-1 text-2xl font-bold text-[#0B1E38]">{categories.length}</p>
                    <p className="mt-1 text-[10px] font-semibold text-[#3B82F6]">Tahap Usia</p>
                  </div>
                </div>
              </div>

              {/* Quick Access Age Filter Circles */}
              <div className="lg:col-span-7 rounded-3xl bg-white p-5 sm:p-6 shadow-[0_8px_28px_-10px_rgba(11,30,56,0.06)] border border-[#E2E8F0]/70 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#0B1E38]">
                    Akses Cepat Usia Buah Hati
                  </h2>
                  {(selectedAge !== 'Semua' ||
                    selectedCategoryId !== 'Semua' ||
                    normalizedQuery !== '') && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
                    >
                      Reset Filter
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                  {(['Semua', ...AGE_GROUPS] as const).map((age) => {
                    const active = selectedAge === age
                    const Icon = AGE_ICON_MAP[age]
                    return (
                      <button
                        key={age}
                        type="button"
                        onClick={() => setSelectedAge(age)}
                        className="group flex flex-col items-center gap-2 text-center cursor-pointer"
                      >
                        <span
                          className={cn(
                            'flex h-13 w-13 items-center justify-center rounded-full transition-all',
                            active
                              ? 'bg-[#0B1E38] text-white shadow-md scale-105'
                              : 'bg-[#EAF1FA] text-[#0B1E38] group-hover:bg-[#DCE7F7]',
                          )}
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        <span
                          className={cn(
                            'text-[11px] font-semibold leading-tight',
                            active ? 'text-[#0B1E38]' : 'text-[#64748B]',
                          )}
                        >
                          {age === 'Semua' ? 'Semua' : age}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Horizontal Slide Articles Section */}
            <section id="artikel" className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-[#0B1E38] sm:text-2xl">
                    Artikel Edukasi Pilihan
                  </h2>
                  <p className="text-xs sm:text-sm text-[#64748B]">
                    Geser ke samping untuk melihat {filteredArticles.length} bacaan
                  </p>
                </div>

                {filteredArticles.length > 1 && (
                  <div className="hidden sm:flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => scrollCarousel('left')}
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#0B1E38] hover:bg-[#EAF1FA] transition-colors cursor-pointer"
                      aria-label="Geser artikel ke kiri"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollCarousel('right')}
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#0B1E38] hover:bg-[#EAF1FA] transition-colors cursor-pointer"
                      aria-label="Geser artikel ke kanan"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {loading ? (
                <div className="flex gap-4 overflow-hidden">
                  <Skeleton className="h-64 w-[82vw] sm:w-[380px] shrink-0 rounded-3xl" />
                  <Skeleton className="h-64 w-[82vw] sm:w-[380px] shrink-0 rounded-3xl" />
                </div>
              ) : filteredArticles.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center">
                  <BookOpen className="mx-auto mb-3 h-8 w-8 text-[#94A3B8]" />
                  <h3 className="text-lg font-bold text-[#0B1E38] mb-1">
                    Belum ada artikel yang cocok
                  </h3>
                  <p className="text-sm text-[#64748B] mb-4">
                    Coba kata kunci lain atau tampilkan semua tahap usia.
                  </p>
                  <Button variant="outline" size="sm" onClick={resetFilters}>
                    Tampilkan Semua
                  </Button>
                </div>
              ) : (
                <div
                  ref={carouselRef}
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={stopDragging}
                  onMouseLeave={stopDragging}
                  onClickCapture={handleClickCapture}
                  className={cn(
                    'flex gap-4 overflow-x-auto px-0.5 py-2 select-none touch-pan-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
                    isDragging
                      ? 'cursor-grabbing scroll-auto'
                      : 'cursor-grab snap-x snap-mandatory scroll-smooth',
                  )}
                >
                  {featuredArticle && (
                    <BentoArticleCard
                      article={featuredArticle}
                      featured
                      className="w-[82vw] max-w-[400px] sm:w-[400px] shrink-0 snap-start"
                    />
                  )}
                  {secondaryArticles.map((article) => (
                    <BentoArticleCard
                      key={article.id}
                      article={article}
                      className="w-[78vw] max-w-[350px] sm:w-[350px] shrink-0 snap-start"
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Talk to a Specialist / FAQ Promo Strip matching Screen 2 */}
            <a
              href="#faq"
              className="flex items-center justify-between gap-4 rounded-3xl bg-[#EAF1FA] p-5 sm:p-6 transition-colors hover:bg-[#DFEAF8]"
            >
              <div className="space-y-1">
                <p className="text-base font-bold text-[#0B1E38]">
                  Masih Ragu? Cek Tanya Jawab Dokter
                </p>
                <p className="text-xs sm:text-sm text-[#475569]">
                  Kumpulan jawaban cepat untuk pertanyaan yang paling sering diajukan orang tua.
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="hidden sm:flex -space-x-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#0B1E38] text-white">
                    <Stethoscope className="h-4 w-4" />
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#3B82F6] text-white">
                    <Baby className="h-4 w-4" />
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-white text-[#0B1E38]">
                    <HelpCircle className="h-4 w-4" />
                  </span>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0B1E38] shadow-xs">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </a>

            {/* FAQ Section */}
            <section id="faq" className="pt-4 space-y-5">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <Badge className="mb-2">Tanya Jawab Orang Tua</Badge>
                  <h2 className="text-xl font-bold text-[#0B1E38] sm:text-2xl">
                    Pertanyaan yang Sering Ditanyakan
                  </h2>
                </div>
                <span className="text-xs font-medium text-[#64748B]">
                  {filteredFaqs.length} pertanyaan tersedia
                </span>
              </div>

              {loading ? (
                <div className="space-y-3">
                  <Skeleton className="h-16 rounded-3xl" />
                  <Skeleton className="h-16 rounded-3xl" />
                </div>
              ) : filteredFaqs.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center text-sm text-[#64748B]">
                  Belum ada pertanyaan yang sesuai dengan filter saat ini.
                </div>
              ) : (
                <Accordion type="single" collapsible className="space-y-3">
                  {filteredFaqs.map((faq) => (
                    <AccordionItem key={faq.id} value={faq.id}>
                      <AccordionTrigger>
                        <div className="space-y-1.5 pr-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge className="text-[11px]">{faq.age_group}</Badge>
                            {faq.category && (
                              <Badge variant="outline" className="text-[11px]">
                                {faq.category.name}
                              </Badge>
                            )}
                          </div>
                          <span className="block text-sm sm:text-base font-semibold text-[#0B1E38]">
                            {faq.question}
                          </span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <p className="text-sm leading-relaxed text-[#475569] whitespace-pre-line">
                          {faq.answer}
                        </p>
                        {faq.related_article && (
                          <div className="mt-4 pt-3 border-t border-[#E2E8F0]">
                            <Link
                              to={`/artikel/${faq.related_article.slug}`}
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B1E38] hover:text-[#2563EB]"
                            >
                              Baca artikel terkait: {faq.related_article.title}
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        )}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              )}
            </section>
          </div>
        </div>
      </main>

      {/* Mobile Floating Pill Bottom Nav with active section indicator */}
      <div className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2 md:hidden">
        <div className="flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-white/95 p-1.5 shadow-xl backdrop-blur-md">
          <a
            href="#"
            onClick={() => setActiveSection('home')}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-all duration-200',
              activeSection === 'home'
                ? 'bg-[#0B1E38] px-4 py-2 text-white shadow-xs'
                : 'p-2.5 text-[#64748B] hover:text-[#0B1E38]',
            )}
            aria-label="Beranda"
          >
            <Home className="h-4 w-4 shrink-0" />
            {activeSection === 'home' && <span>Beranda</span>}
          </a>
          <a
            href="#artikel"
            onClick={() => setActiveSection('artikel')}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-all duration-200',
              activeSection === 'artikel'
                ? 'bg-[#0B1E38] px-4 py-2 text-white shadow-xs'
                : 'p-2.5 text-[#64748B] hover:text-[#0B1E38]',
            )}
            aria-label="Artikel"
          >
            <BookOpen className="h-4 w-4 shrink-0" />
            {activeSection === 'artikel' && <span>Artikel</span>}
          </a>
          <a
            href="#faq"
            onClick={() => setActiveSection('faq')}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-all duration-200',
              activeSection === 'faq'
                ? 'bg-[#0B1E38] px-4 py-2 text-white shadow-xs'
                : 'p-2.5 text-[#64748B] hover:text-[#0B1E38]',
            )}
            aria-label="FAQ"
          >
            <HelpCircle className="h-4 w-4 shrink-0" />
            {activeSection === 'faq' && <span>FAQ</span>}
          </a>
          <Link
            to="/admin"
            className="inline-flex items-center justify-center rounded-full p-2.5 text-[#64748B] hover:text-[#0B1E38] transition-colors"
            aria-label="Portal Staff"
          >
            <ShieldCheck className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <PublicFooter />
    </div>
  )
}
