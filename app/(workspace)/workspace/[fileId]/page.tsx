'use client'

import { useParams, useRouter } from 'next/navigation'
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import TextAlign from '@tiptap/extension-text-align'
import Underline from '@tiptap/extension-underline'
import Image from '@tiptap/extension-image'
import Highlight from '@tiptap/extension-highlight'
import { useEditor } from '@tiptap/react'
import { WorkspaceHeader } from '../../components/workspace-header'
import { PdfPanel, type PdfMode } from '../../components/PdfPanel'
import { TextEditor } from '../../components/textEditor'
import { WorkspaceState } from '../../components/WorkspaceState'
import { WorkspaceErrorBoundary } from '../../components/WorkspaceErrorBoundary'
import { EditorLink } from '../../components/editor/EditorLink'
import { useEditorAutosave } from '../../components/editor/useEditorAutosave'
import { WorkspaceSkeleton } from '@/app/skeleton/workspace-skeleton'
import {
  useEffect,
  useRef,
  useSyncExternalStore,
  type SetStateAction,
} from 'react'

import {
  Group as PanelGroup,
  Panel,
  Separator as PanelResizeHandle,
  type PanelImperativeHandle,
} from 'react-resizable-panels'

const PDF_MODE_STORAGE_KEY = 'kagaz:pdf-mode'
const PDF_WIDTH_STORAGE_KEY = 'kagaz:pdf-width'
const PDF_DEFAULT_WIDTH = 30
const PDF_MIN_WIDTH = 20
const PDF_MAX_WIDTH = 50
const EDITOR_MIN_WIDTH = 30
const SMALL_SCREEN_QUERY = '(max-width: 1023px)'

function clampPdfWidth(width: number): number {
  if (!Number.isFinite(width)) return PDF_DEFAULT_WIDTH
  const clamped = Math.min(PDF_MAX_WIDTH, Math.max(PDF_MIN_WIDTH, width))
  return Math.round(clamped * 10) / 10
}

function readStoredPdfMode(): PdfMode {
  try {
    const stored = window.localStorage.getItem(PDF_MODE_STORAGE_KEY)
    return stored === 'split' || stored === 'focus' || stored === 'editor'
      ? stored
      : 'editor'
  } catch {
    return 'editor'
  }
}

function readStoredPdfWidth(): number {
  try {
    const stored = window.localStorage.getItem(PDF_WIDTH_STORAGE_KEY)
    return clampPdfWidth(stored ? Number(stored) : PDF_DEFAULT_WIDTH)
  } catch {
    return PDF_DEFAULT_WIDTH
  }
}

function writeStoredValue(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Layout preferences are optional; unavailable storage must not block editing.
  }
}

const PDF_PREFERENCE_EVENT = 'kagaz:pdf-preferences'

function emitPdfPreferenceChange() {
  window.dispatchEvent(new Event(PDF_PREFERENCE_EVENT))
}

function subscribePdfPreferences(onChange: () => void) {
  window.addEventListener('storage', onChange)
  window.addEventListener(PDF_PREFERENCE_EVENT, onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(PDF_PREFERENCE_EVENT, onChange)
  }
}

function setStoredPdfMode(value: SetStateAction<PdfMode>) {
  const current = readStoredPdfMode()
  const next = typeof value === 'function' ? value(current) : value
  if (next === current) return
  writeStoredValue(PDF_MODE_STORAGE_KEY, next)
  emitPdfPreferenceChange()
}

function setStoredPdfWidth(value: SetStateAction<number>) {
  const current = readStoredPdfWidth()
  const resolved = typeof value === 'function' ? value(current) : value
  const next = clampPdfWidth(resolved)
  if (next === current) return
  writeStoredValue(PDF_WIDTH_STORAGE_KEY, String(next))
  emitPdfPreferenceChange()
}

function subscribeSmallScreen(onChange: () => void) {
  const mediaQuery = window.matchMedia(SMALL_SCREEN_QUERY)
  mediaQuery.addEventListener('change', onChange)
  return () => mediaQuery.removeEventListener('change', onChange)
}

function getSmallScreenSnapshot(): boolean {
  return window.matchMedia(SMALL_SCREEN_QUERY).matches
}

const Workspace = () => {
  const { fileId } = useParams()
  const router = useRouter()
  const pdfMode = useSyncExternalStore<PdfMode>(
    subscribePdfPreferences,
    readStoredPdfMode,
    () => 'editor'
  )
  const pdfWidth = useSyncExternalStore(
    subscribePdfPreferences,
    readStoredPdfWidth,
    () => PDF_DEFAULT_WIDTH
  )
  const isSmallScreen = useSyncExternalStore(
    subscribeSmallScreen,
    getSmallScreenSnapshot,
    () => false
  )
  const setPdfMode = setStoredPdfMode
  const setPdfWidth = setStoredPdfWidth
  const pdfPanelRef = useRef<PanelImperativeHandle | null>(null)

  const getFileRecord = useQuery(
    api.fileStorage.getFileData,
    fileId ? { fileId: fileId as string } : "skip"
  )

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        underline: false,
        link: false,
      }),
      Placeholder.configure({
        placeholder: 'Start writing your amazing document...',
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Underline,
      EditorLink.configure({
        openOnClick: false,
      }),
      Image,
      Highlight,
    ],
    editorProps: {
      attributes: {
        class: 'prose max-w-none focus:outline-none min-h-[55vh]',
      },
    },
    content: '',
    immediatelyRender: false,
  })

  const autosave = useEditorAutosave(
    editor,
    fileId ? String(fileId) : null,
  )

  // The PDF itself remains mounted in all modes; only its panel size changes.
  const pdfVisible = pdfMode !== 'editor'
  const editorMinSize =
    pdfMode === 'split' && !isSmallScreen ? `${EDITOR_MIN_WIDTH}%` : '0%'
  const pdfMinSize = !pdfVisible
    ? '0%'
    : isSmallScreen
      ? '0%'
      : `${PDF_MIN_WIDTH}%`
  const pdfMaxSize =
    pdfMode === 'focus' || isSmallScreen ? '100%' : `${PDF_MAX_WIDTH}%`

  // react-resizable-panels uses percentage strings; numeric values mean pixels.
  useEffect(() => {
    const panel = pdfPanelRef.current
    if (!panel) return

    const frame = window.requestAnimationFrame(() => {
      if (pdfMode === 'editor') {
        panel.resize('0%')
      } else if (isSmallScreen) {
        panel.resize('0%')
      } else if (pdfMode === 'focus') {
        panel.resize('100%')
      } else {
        panel.resize(`${pdfWidth}%`)
      }
    })

    return () => window.cancelAnimationFrame(frame)
  }, [pdfMode, pdfWidth, isSmallScreen, getFileRecord])

  if (!fileId) {
    return (
      <WorkspaceState
        role="alert"
        title="File not found"
        description="This document link is incomplete. Return to your dashboard and open a PDF."
        actionLabel="Back to dashboard"
        onAction={() => router.push("/dashboard")}
      />
    )
  }

  if (getFileRecord === undefined) {
    return <WorkspaceSkeleton />
  }

  if (getFileRecord.length === 0) {
    return (
      <WorkspaceState
        role="alert"
        title="Document not found"
        description="This PDF may have been deleted, or the link may be incorrect."
        actionLabel="Back to dashboard"
        onAction={() => router.push("/dashboard")}
      />
    )
  }

  const file = getFileRecord[0]

  return (
    <div className="flex h-dvh flex-col bg-[var(--bg)] text-[var(--ink)]">
      <WorkspaceHeader
        editor={editor}
        fileName={file.fileName}
        saveState={autosave.saveState}
        errorMessage={autosave.errorMessage}
        lastSavedAt={autosave.lastSavedAt}
        onSave={autosave.saveNow}
        pdfVisible={pdfVisible}
        onTogglePdf={() =>
          setPdfMode((current) => (current === 'editor' ? 'split' : 'editor'))
        }
        onOpenAi={() => {
          editor?.commands.focus()
          document.getElementById("kagaz-ai-trigger")?.focus()
        }}
      />

      <main className="min-h-0 flex-1 overflow-hidden p-3 sm:p-4">
        <PanelGroup
          id="workspace-panels"
          orientation="horizontal"
          className="h-full min-h-0"
        >
          <Panel
            id="editor"
            defaultSize={
              pdfMode === 'focus'
                ? '0%'
                : pdfMode === 'split'
                  ? `${100 - pdfWidth}%`
                  : '100%'
            }
            minSize={editorMinSize}
            className="min-w-0"
          >
            <TextEditor editor={editor} onSave={autosave.saveNow} />
          </Panel>

          <PanelResizeHandle
            id="editor-pdf-resize"
            className={`mx-1.5 w-1.5 cursor-col-resize rounded-full bg-[var(--hairline)] transition-colors hover:bg-[var(--brand)]/50 ${
              pdfMode === 'split' && !isSmallScreen ? '' : 'hidden'
            }`}
          />

          {/* Keep one stable PDF iframe mounted so mode changes preserve its position. */}
          <Panel
            id="pdf"
            collapsible
            collapsedSize="0%"
            defaultSize={
              pdfMode === 'focus'
                ? '100%'
                : pdfMode === 'split'
                  ? `${pdfWidth}%`
                  : '0%'
            }
            minSize={pdfMinSize}
            maxSize={pdfMaxSize}
            panelRef={pdfPanelRef}
            className="min-w-0"
            onResize={(panelSize) => {
              if (
                pdfMode !== 'split' ||
                isSmallScreen ||
                !Number.isFinite(panelSize.asPercentage)
              ) {
                return
              }

              setPdfWidth(clampPdfWidth(panelSize.asPercentage))
            }}
          >
            <div
              id="pdf-panel"
              inert={!pdfVisible}
              aria-hidden={!pdfVisible}
              className={
                isSmallScreen && pdfVisible
                  ? 'fixed inset-0 z-50 h-dvh w-screen bg-[var(--surface)]'
                  : 'h-full'
              }
            >
              <PdfPanel
                fileUrl={file.fileUrl}
                mode={pdfMode}
                onModeChange={setPdfMode}
              />
            </div>
          </Panel>
        </PanelGroup>
      </main>
    </div>
  )
}

export default function WorkspacePage() {
  return (
    <WorkspaceErrorBoundary>
      <Workspace />
    </WorkspaceErrorBoundary>
  )
}
