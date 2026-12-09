'use client'

import { EditorExtension } from './Editor-extension'
import { EditorContent, Editor } from '@tiptap/react'
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { useParams } from 'next/navigation'
import { useEffect } from 'react'

interface EditorExtensionProps {
    editor: Editor | null
}

export const TextEditor = ({editor}: EditorExtensionProps) => {

    const { fileId } = useParams();
    const getNotes = useQuery(api.notes.getNotes, fileId ? { fileId: fileId as string } : "skip");

    useEffect(() => {
        // Only load saved content once the query has resolved AND a note exists.
        // Calling setContent(undefined) wipes the document — e.g. while an
        // AI answer is still streaming.
        if (getNotes && editor && getNotes.length > 0 && getNotes[0]?.note) {
            editor.commands.setContent(getNotes[0].note);
        }
    }, [getNotes, editor])

    if (!editor) {
        return null
    }

    return (
        <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl bg-white">
            {/* Toolbar */}
            <div className="sticky top-0 z-10 shrink-0 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
                <EditorExtension editor={editor} />
            </div>

            {/* Editor Area */}
            <div className="min-h-0 flex-1 overflow-y-auto">
                <div className="mx-auto min-h-full w-full max-w-3xl px-5 py-8 sm:px-8 sm:py-12 lg:px-12 lg:py-14">
                    <EditorContent editor={editor} />
                </div>
            </div>
        </div>
    )
}
