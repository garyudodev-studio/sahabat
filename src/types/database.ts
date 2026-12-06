export const AGE_GROUPS = [
  '0-6 Bulan',
  '6-12 Bulan',
  '1-3 Tahun',
  '3-5 Tahun',
  'Semua Usia',
] as const

export type AgeGroup = (typeof AGE_GROUPS)[number]

export type StaffRole = 'admin' | 'editor'
export type MediaType = 'none' | 'image' | 'video'
export type ArticleStatus = 'draft' | 'published'

export interface Profile {
  id: string
  email: string | null
  full_name: string | null
  role: string
  created_at: string
}

export interface EducationCategory {
  id: string
  name: string
  slug: string
  age_group: AgeGroup
  description: string | null
  sort_order: number
  created_at: string
}

export interface MediaMetadata {
  original_size?: number
  compressed_size?: number
  savings_percent?: number
  width?: number
  height?: number
  duration_seconds?: number
  mime_type?: string
  storage_path?: string
  poster_storage_path?: string
}

export interface EducationArticle {
  id: string
  title: string
  slug: string
  summary: string
  content: string
  category_id: string | null
  age_group: AgeGroup
  media_type: MediaType
  media_url: string | null
  poster_url: string | null
  media_metadata: MediaMetadata
  reading_time_minutes: number
  is_featured: boolean
  status: ArticleStatus
  published_at: string | null
  created_at: string
  updated_at: string
  category?: EducationCategory | null
}

export interface ParentFaq {
  id: string
  question: string
  answer: string
  category_id: string | null
  age_group: AgeGroup
  related_article_id: string | null
  sort_order: number
  is_published: boolean
  created_at: string
  updated_at: string
  category?: EducationCategory | null
  related_article?: Pick<EducationArticle, 'id' | 'title' | 'slug'> | null
}
