'use client'

import { useParams } from 'next/navigation'
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import TextAlign from '@tiptap/extension-text-align'
import Underline from '@tiptap/extension-underline'
import Link from '@tiptap/extension-link'
import Image from '@tiptap/extension-image'
import Highlight from '@tiptap/extension-highlight'
import { useEditor } from '@tiptap/react'
import { WorkspaceHeader } from '../../components/workspace-header'
import { PdfViewer } from '../../components/PdfViewer'
import { TextEditor } from '../../components/textEditor'
import { WorkspaceSkeleton } from '@/app/skeleton/workspace-skeleton'
import { useState } from 'react'

import {
  Group as PanelGroup,
  Panel,
  Separator as PanelResizeHandle
} from 'react-resizable-panels'

const Workspace = () => {
  const { fileId } = useParams()
  const [pdfVisible, setPdfVisible] = useState(false)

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
      Link.configure({
        openOnClick: false,
      }),
      Image,
      Highlight,
    ],
    editorProps: {
      attributes: {
        class: 'prose prose-slate max-w-none focus:outline-none min-h-[55vh]',
      },
    },
    content: '',
    immediatelyRender: false,
  })

  if (!fileId) {
    return <div className="p-8 text-sm text-slate-500">File not found</div>
  }

  if (getFileRecord === undefined) {
    return <WorkspaceSkeleton />
  }

  if (getFileRecord.length === 0) {
    return <div className="p-8 text-sm text-slate-500">File not found</div>
  }

  const file = getFileRecord[0]

  return (
    <div className="flex h-dvh flex-col bg-slate-50/70">
      <WorkspaceHeader
        editor={editor}
        fileName={file.fileName}
        pdfVisible={pdfVisible}
        onTogglePdf={() => setPdfVisible((current) => !current)}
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
          <Panel id="editor" minSize={30} className="min-w-0">
            <TextEditor editor={editor} />
          </Panel>

          {pdfVisible && (
            <>
              <PanelResizeHandle
                id="editor-pdf-resize"
                className="mx-1 w-1.5 cursor-col-resize rounded-full bg-slate-200/70 transition-colors hover:bg-slate-400"
              />
              <Panel
                id="pdf"
                defaultSize={30}
                minSize={20}
                maxSize={50}
                className="min-w-0"
              >
                <div id="pdf-panel" className="h-full">
                  <PdfViewer fileUrl={file.fileUrl} />
                </div>
              </Panel>
            </>
          )}
        </PanelGroup>
      </main>
    </div>
  )
}

export default Workspace
