import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import {
  Bold,
  Check,
  Heading2,
  Heading3,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Pilcrow,
  Quote,
  Underline,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { sanitizeHtml } from '@/lib/security'
import { cn } from '@/lib/utils'

interface RichTextEditorProps {
  value: string
  onChange: (html: string) => void
  placeholder?: string
  className?: string
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Mulai menulis isi artikel edukasi di sini...',
  className,
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null)
  const isInternalUpdate = useRef(false)
  const savedRangeRef = useRef<Range | null>(null)

  const [linkBarOpen, setLinkBarOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')

  // Sync external value (e.g. when opening Edit Sheet) without resetting cursor during typing
  useEffect(() => {
    const el = editorRef.current
    if (!el) return
    if (isInternalUpdate.current) {
      isInternalUpdate.current = false
      return
    }
    const clean = sanitizeHtml(value || '')
    if (el.innerHTML !== clean) {
      el.innerHTML = clean
    }
  }, [value])

  const emitChange = () => {
    const el = editorRef.current
    if (!el) return
    isInternalUpdate.current = true
    const html = el.innerHTML === '<br>' ? '' : el.innerHTML
    onChange(sanitizeHtml(html))
  }

  const exec = (command: string, commandValue?: string) => {
    editorRef.current?.focus()
    document.execCommand(command, false, commandValue)
    emitChange()
  }

  const openLinkBar = () => {
    const selection = window.getSelection()
    if (selection && selection.rangeCount > 0) {
      savedRangeRef.current = selection.getRangeAt(0).cloneRange()
    } else {
      savedRangeRef.current = null
    }
    setLinkUrl('')
    setLinkBarOpen((prev) => !prev)
  }

  const applyLink = () => {
    const trimmed = linkUrl.trim()
    if (!/^https?:\/\//i.test(trimmed)) {
      toast.error('URL tautan harus diawali dengan https:// atau http://')
      return
    }

    editorRef.current?.focus()
    const selection = window.getSelection()
    if (selection && savedRangeRef.current) {
      selection.removeAllRanges()
      selection.addRange(savedRangeRef.current)
    }

    if (selection && selection.isCollapsed) {
      document.execCommand(
        'insertHTML',
        false,
        `<a href="${trimmed}" target="_blank" rel="noopener noreferrer">${trimmed}</a>`,
      )
    } else {
      document.execCommand('createLink', false, trimmed)
    }

    emitChange()
    setLinkBarOpen(false)
    setLinkUrl('')
    savedRangeRef.current = null
  }

  // Automatic markdown-style keyboard shortcuts while typing
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== ' ') return

    const selection = window.getSelection()
    if (!selection || !selection.isCollapsed || selection.rangeCount === 0) return

    const range = selection.getRangeAt(0)
    const node = range.startContainer
    if (node.nodeType !== Node.TEXT_NODE) return

    const textBeforeCursor = (node.textContent ?? '').slice(0, range.startOffset)

    const applyShortcut = (action: () => void) => {
      e.preventDefault()
      const clearRange = document.createRange()
      clearRange.setStart(node, 0)
      clearRange.setEnd(node, range.startOffset)
      selection.removeAllRanges()
      selection.addRange(clearRange)
      document.execCommand('delete', false)
      action()
      emitChange()
    }

    if (textBeforeCursor === '##') {
      applyShortcut(() => document.execCommand('formatBlock', false, '<h2>'))
    } else if (textBeforeCursor === '###') {
      applyShortcut(() => document.execCommand('formatBlock', false, '<h3>'))
    } else if (textBeforeCursor === '-' || textBeforeCursor === '*') {
      applyShortcut(() => document.execCommand('insertUnorderedList', false))
    } else if (textBeforeCursor === '1.') {
      applyShortcut(() => document.execCommand('insertOrderedList', false))
    } else if (textBeforeCursor === '>') {
      applyShortcut(() => document.execCommand('formatBlock', false, '<blockquote>'))
    }
  }

  const toolbarButtons = [
    {
      label: 'Judul Bagian (H2)',
      icon: Heading2,
      onClick: () => exec('formatBlock', '<h2>'),
    },
    {
      label: 'Subjudul (H3)',
      icon: Heading3,
      onClick: () => exec('formatBlock', '<h3>'),
    },
    {
      label: 'Paragraf Normal',
      icon: Pilcrow,
      onClick: () => exec('formatBlock', '<p>'),
    },
    {
      label: 'Tebal (Ctrl+B)',
      icon: Bold,
      onClick: () => exec('bold'),
    },
    {
      label: 'Miring (Ctrl+I)',
      icon: Italic,
      onClick: () => exec('italic'),
    },
    {
      label: 'Garis Bawah (Ctrl+U)',
      icon: Underline,
      onClick: () => exec('underline'),
    },
    {
      label: 'Daftar Poin',
      icon: List,
      onClick: () => exec('insertUnorderedList'),
    },
    {
      label: 'Daftar Nomor',
      icon: ListOrdered,
      onClick: () => exec('insertOrderedList'),
    },
    {
      label: 'Kutipan Medis',
      icon: Quote,
      onClick: () => exec('formatBlock', '<blockquote>'),
    },
    {
      label: 'Sisipkan Tautan',
      icon: LinkIcon,
      onClick: openLinkBar,
    },
  ]

  const isEmpty = !value || value.replace(/<[^>]+>/g, '').trim() === ''

  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white focus-within:border-[#0B1E38] focus-within:ring-2 focus-within:ring-[#0B1E38]/20 transition-all',
        className,
      )}
    >
      {/* Formatting Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-[#E2E8F0] bg-[#F4F7FB] p-2">
        {toolbarButtons.map((btn) => {
          const Icon = btn.icon
          return (
            <button
              key={btn.label}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault()
                btn.onClick()
              }}
              title={btn.label}
              aria-label={btn.label}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#334155] hover:bg-white hover:text-[#0B1E38] hover:shadow-xs transition-colors cursor-pointer"
            >
              <Icon className="h-4 w-4" />
            </button>
          )
        })}
      </div>

      {/* In-app Inline Link Input Bar (replaces browser prompt) */}
      {linkBarOpen && (
        <div className="flex items-center gap-2 border-b border-[#E2E8F0] bg-[#EAF1FA]/60 px-3 py-2">
          <Input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                applyLink()
              } else if (e.key === 'Escape') {
                setLinkBarOpen(false)
              }
            }}
            placeholder="https://contoh-sumber-medis.id"
            className="h-9 flex-1 text-xs"
            autoFocus
          />
          <Button type="button" size="sm" onClick={applyLink} className="h-9 px-3">
            <Check className="h-3.5 w-3.5" />
            Pasang
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9"
            onClick={() => setLinkBarOpen(false)}
            aria-label="Batal pasang tautan"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Visual Editable Area */}
      <div className="relative">
        {isEmpty && (
          <span className="pointer-events-none absolute left-4 top-3.5 text-sm text-[#94A3B8]">
            {placeholder}
          </span>
        )}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={emitChange}
          onKeyDown={handleKeyDown}
          onBlur={emitChange}
          className="article-prose min-h-[220px] max-h-[380px] overflow-y-auto px-4 py-3.5 text-sm focus:outline-none"
        />
      </div>

      {/* Helpful Keyboard Shortcut Hint */}
      <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-[11px] text-[#64748B]">
        Tips ketik cepat: <code className="font-semibold text-[#0B1E38]">## </code> untuk Judul,{' '}
        <code className="font-semibold text-[#0B1E38]">- </code> untuk poin,{' '}
        <code className="font-semibold text-[#0B1E38]">1. </code> untuk nomor,{' '}
        <code className="font-semibold text-[#0B1E38]">&gt; </code> untuk kutipan.
      </div>
    </div>
  )
}
