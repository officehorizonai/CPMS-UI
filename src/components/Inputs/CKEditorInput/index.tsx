import React, { useEffect, useRef, useCallback } from 'react'
import { CKEditor } from '@ckeditor/ckeditor5-react'
import { ClassicEditor } from 'ckeditor5'
import 'ckeditor5/ckeditor5.css'
import { ckeditorToolbar } from '@lib/appconst'

interface CKEditorInputProps {
  value?: string
  onChange?: (value: string) => void
  disabled?: boolean
}

const CKEditorInput: React.FC<CKEditorInputProps> = ({ value, onChange }) => {
  const editorRef = useRef<any>(null)
  const prevValuePropRef = useRef<string | undefined>(value)

  const onChangeRef = useRef(onChange)
  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  // Sync external value changes (e.g. form reset or API load) to the editor
  useEffect(() => {
    if (value !== prevValuePropRef.current) {
      prevValuePropRef.current = value
      const newValue = value || ''
      if (editorRef.current && editorRef.current.data) {
        try {
          if (editorRef.current.getData() !== newValue) {
            editorRef.current.setData(newValue)
          }
        } catch (e) {
          // ignore if editor is destroyed
        }
      }
    }
  }, [value])

  const handleEditorChange = useCallback((event: any, editor: any) => {
    if (!editor || !editor.data) return
    try {
      const data = editor.getData()
      if (onChangeRef.current) {
        onChangeRef.current(data)
      }
    } catch (e) {
      // Ignore if editor.data is null/destroyed
    }
  }, [])

  const handleBlur = useCallback(() => {
    if (editorRef.current && editorRef.current.data) {
      try {
        const data = editorRef.current.getData()
        if (onChangeRef.current) {
          onChangeRef.current(data)
        }
      } catch (e) {
        // Ignore if editor.data is null/destroyed
      }
    }
  }, [])

  const editorConfig = {
    ...ckeditorToolbar,
    language: abp.localization?.currentLanguage?.name || 'en'
  }

  return (
    <CKEditor
      editor={ClassicEditor as any}
      config={editorConfig as any}
      onReady={(editor) => {
        editorRef.current = editor
        try {
          // Ensure editor is fully editable
          if (editor.isReadOnly) {
            editor.isReadOnly = false
          }
          if (value) {
            editor.setData(value)
          }
        } catch (e) {
          // ignore
        }
      }}
      onAfterDestroy={() => {
        editorRef.current = null
      }}
      onChange={handleEditorChange}
      onBlur={handleBlur}
    />
  )
}

export default CKEditorInput
