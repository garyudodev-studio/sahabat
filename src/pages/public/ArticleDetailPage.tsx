import { useEffect, useMemo, useRef } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Baby,
  BookOpenCheck,
  Calendar,
  Clock,
  Share2,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react'
import { toast } from 'sonner'
import { PublicHeader } from '@/components/public/PublicHeader'
import { PublicFooter } from '@/components/public/PublicFooter'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useArticleBySlug } from '@/hooks/useEducationData'
import { sanitizeHtml } from '@/lib/security'
import { formatDateID } from '@/lib/utils'

export function ArticleDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const topRef = useRef<HTMLElement | null>(null)
  const { article, relatedArticles, loading, error } = useArticleBySlug(slug)

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    topRef.current?.focus({ preventScroll: true })
  }, [slug])

  const sanitizedContent = useMemo(() => {
    if (!article?.content) return ''
    return sanitizeHtml(article.content)
  }, [article?.content])

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast.success('Tautan artikel disalin ke clipboard.')
    } catch {
      toast.error('Gagal menyalin tautan.')
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB]">
      <PublicHeader variant="light" />

      <main
        ref={topRef}
        tabIndex={-1}
        className="flex-1 mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-10 focus:outline-none"
      >
        {loading ? (
          <div className="space-y-6">
            <Skeleton className="h-72 w-full rounded-3xl" />
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-44 w-full rounded-3xl" />
          </div>
        ) : error || !article ? (
          <div className="rounded-3xl border border-[#E2E8F0] bg-white p-12 text-center shadow-xs">
            <h1 className="text-2xl font-bold text-[#0B1E38] mb-2">
              Artikel Tidak Ditemukan
            </h1>
            <p className="text-sm text-[#64748B] mb-6">
              {error ?? 'Artikel mungkin sudah dipindahkan atau belum dipublikasikan.'}
            </p>
            <Button asChild>
              <Link to="/">Kembali ke Beranda</Link>
            </Button>
          </div>
        ) : (
          <article className="space-y-7">
            {/* Hero Media Card with Floating Circular Back & Share Buttons (Screen 3) */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B1E38] via-[#15345E] to-[#234E86] shadow-[0_14px_34px_-12px_rgba(11,30,56,0.25)]">
              <div className="absolute left-4 top-4 right-4 z-20 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#0B1E38] shadow-md backdrop-blur-xs hover:bg-white transition-colors cursor-pointer"
                  aria-label="Kembali"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleShare()}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#0B1E38] shadow-md backdrop-blur-xs hover:bg-white transition-colors cursor-pointer"
                  aria-label="Bagikan artikel"
                >
                  <Share2 className="h-4 w-4" />
                </button>
              </div>

              {article.media_type === 'image' && article.media_url ? (
                <img
                  src={article.media_url}
                  alt={article.title}
                  className="h-64 sm:h-96 w-full object-cover"
                />
              ) : article.media_type === 'video' && article.media_url ? (
                <video
                  src={article.media_url}
                  poster={article.poster_url ?? undefined}
                  controls
                  preload="metadata"
                  playsInline
                  className="h-64 sm:h-96 w-full bg-[#0B1E38]"
                />
              ) : (
                <div className="flex h-48 sm:h-64 w-full items-center justify-center">
                  <Stethoscope className="h-20 w-20 text-white/20" />
                </div>
              )}
            </div>

            {/* Title + 4-Icon Feature Strip matching Screen 3 */}
            <div className="rounded-3xl bg-white p-6 sm:p-8 shadow-[0_8px_28px_-10px_rgba(11,30,56,0.08)] border border-[#E2E8F0]/70 space-y-6">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>{article.age_group}</Badge>
                  {article.category && (
                    <Badge variant="outline">{article.category.name}</Badge>
                  )}
                </div>

                <h1 className="text-2xl font-bold leading-snug text-[#0B1E38] sm:text-4xl">
                  {article.title}
                </h1>
                <p className="text-sm sm:text-base leading-relaxed text-[#64748B]">
                  {article.summary}
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-medium text-[#64748B]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#0B1E38]" />
                    {formatDateID(article.published_at ?? article.created_at)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-[#0B1E38]" />
                    {article.reading_time_minutes} menit baca
                  </span>
                </div>
              </div>

              {/* 4-column Icon Feature Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-y border-[#E2E8F0] py-5">
                <div className="flex flex-col items-center text-center gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF1FA] text-[#0B1E38]">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  <span className="text-[11px] font-semibold text-[#334155]">
                    Rujukan Dokter
                  </span>
                </div>
                <div className="flex flex-col items-center text-center gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF1FA] text-[#0B1E38]">
                    <Baby className="h-4 w-4" />
                  </span>
                  <span className="text-[11px] font-semibold text-[#334155]">
                    Usia {article.age_group}
                  </span>
                </div>
                <div className="flex flex-col items-center text-center gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF1FA] text-[#0B1E38]">
                    <Clock className="h-4 w-4" />
                  </span>
                  <span className="text-[11px] font-semibold text-[#334155]">
                    {article.reading_time_minutes} Menit Baca
                  </span>
                </div>
                <div className="flex flex-col items-center text-center gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF1FA] text-[#0B1E38]">
                    <BookOpenCheck className="h-4 w-4" />
                  </span>
                  <span className="text-[11px] font-semibold text-[#334155]">
                    Panduan Praktis
                  </span>
                </div>
              </div>

              {/* Sanitized Content */}
              <div
                className="article-prose"
                dangerouslySetInnerHTML={{ __html: sanitizedContent }}
              />
            </div>

            {/* Deep Navy Bottom CTA Card matching Screen 3 */}
            <Link
              to="/#faq"
              className="flex items-center justify-between gap-4 rounded-3xl bg-[#0B1E38] p-5 sm:p-6 text-white shadow-lg transition-transform hover:-translate-y-0.5"
            >
              <div>
                <p className="text-base sm:text-lg font-bold">Punya Pertanyaan Lain?</p>
                <p className="text-xs sm:text-sm text-[#93C5FD]">
                  Lihat kumpulan tanya jawab orang tua bersama dokter anak
                </p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#0B1E38]">
                <ArrowRight className="h-5 w-5" />
              </span>
            </Link>

            {/* Related Articles */}
            {relatedArticles.length > 0 && (
              <section className="pt-4 space-y-4">
                <h2 className="text-xl font-bold text-[#0B1E38]">Bacaan Berikutnya</h2>
                <div className="grid gap-4 sm:grid-cols-3">
                  {relatedArticles.map((rel) => (
                    <Link
                      key={rel.id}
                      to={`/artikel/${rel.slug}`}
                      className="group flex flex-col justify-between rounded-3xl border border-[#E2E8F0] bg-white p-5 transition-all hover:border-[#0B1E38]/40 hover:shadow-md"
                    >
                      <div className="space-y-2">
                        <Badge className="text-[11px]">{rel.age_group}</Badge>
                        <h3 className="text-base font-bold leading-snug text-[#0B1E38] group-hover:text-[#2563EB]">
                          {rel.title}
                        </h3>
                      </div>
                      <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#0B1E38]">
                        Baca artikel <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </article>
        )}
      </main>

      <PublicFooter />
    </div>
  )
}
