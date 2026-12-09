'use client'

import { EditorExtension } from './Editor-extension'
import { EditorContent, Editor } from '@tiptap/react'

interface EditorExtensionProps {
    editor: Editor | null
    onSave: () => Promise<void>
}

export const TextEditor = ({editor, onSave}: EditorExtensionProps) => {
    if (!editor) {
        return null
    }

    return (
        <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl bg-white">
            {/* Toolbar */}
            <div className="sticky top-0 z-10 shrink-0 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
                <EditorExtension editor={editor} onSave={onSave} />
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
