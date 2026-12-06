import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type {
  EducationArticle,
  EducationCategory,
  ParentFaq,
} from '@/types/database'

export function usePublicEducationData() {
  const [articles, setArticles] = useState<EducationArticle[]>([])
  const [categories, setCategories] = useState<EducationCategory[]>([])
  const [faqs, setFaqs] = useState<ParentFaq[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAll = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [catRes, artRes, faqRes] = await Promise.all([
        supabase
          .from('education_categories')
          .select('*')
          .order('sort_order', { ascending: true })
          .order('name', { ascending: true }),
        supabase
          .from('education_articles')
          .select('*, category:education_categories(*)')
          .eq('status', 'published')
          .order('is_featured', { ascending: false })
          .order('published_at', { ascending: false }),
        supabase
          .from('parent_faqs')
          .select(
            '*, category:education_categories(*), related_article:education_articles(id, title, slug)',
          )
          .eq('is_published', true)
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: false }),
      ])

      if (catRes.error) throw catRes.error
      if (artRes.error) throw artRes.error
      if (faqRes.error) throw faqRes.error

      setCategories((catRes.data ?? []) as EducationCategory[])
      setArticles((artRes.data ?? []) as EducationArticle[])
      setFaqs((faqRes.data ?? []) as ParentFaq[])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data edukasi.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchAll()
  }, [fetchAll])

  return { articles, categories, faqs, loading, error, refetch: fetchAll }
}

export function useArticleBySlug(slug: string | undefined) {
  const [article, setArticle] = useState<EducationArticle | null>(null)
  const [relatedArticles, setRelatedArticles] = useState<EducationArticle[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!slug) {
      setLoading(false)
      return
    }

    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const { data, error: artError } = await supabase
          .from('education_articles')
          .select('*, category:education_categories(*)')
          .eq('slug', slug)
          .eq('status', 'published')
          .maybeSingle()

        if (artError) throw artError
        if (cancelled) return

        const found = (data as EducationArticle | null) ?? null
        setArticle(found)

        if (found) {
          const { data: relatedData } = await supabase
            .from('education_articles')
            .select('*, category:education_categories(*)')
            .eq('status', 'published')
            .neq('id', found.id)
            .order('published_at', { ascending: false })
            .limit(3)

          if (!cancelled) {
            setRelatedArticles((relatedData ?? []) as EducationArticle[])
          }
        } else {
          setRelatedArticles([])
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Gagal memuat artikel.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [slug])

  return { article, relatedArticles, loading, error }
}

export function useAdminCategories() {
  const [categories, setCategories] = useState<EducationCategory[]>([])
  const [loading, setLoading] = useState(true)

  const fetchCategories = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('education_categories')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true })
    setCategories((data ?? []) as EducationCategory[])
    setLoading(false)
  }, [])

  useEffect(() => {
    void fetchCategories()
  }, [fetchCategories])

  return { categories, loading, refetch: fetchCategories }
}

export function useAdminArticles() {
  const [articles, setArticles] = useState<EducationArticle[]>([])
  const [loading, setLoading] = useState(true)

  const fetchArticles = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('education_articles')
      .select('*, category:education_categories(*)')
      .order('updated_at', { ascending: false })
    setArticles((data ?? []) as EducationArticle[])
    setLoading(false)
  }, [])

  useEffect(() => {
    void fetchArticles()
  }, [fetchArticles])

  return { articles, loading, refetch: fetchArticles }
}

export function useAdminFaqs() {
  const [faqs, setFaqs] = useState<ParentFaq[]>([])
  const [loading, setLoading] = useState(true)

  const fetchFaqs = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('parent_faqs')
      .select(
        '*, category:education_categories(*), related_article:education_articles(id, title, slug)',
      )
      .order('sort_order', { ascending: true })
      .order('updated_at', { ascending: false })
    setFaqs((data ?? []) as ParentFaq[])
    setLoading(false)
  }, [])

  useEffect(() => {
    void fetchFaqs()
  }, [fetchFaqs])

  return { faqs, loading, refetch: fetchFaqs }
}
