import { createContext, useContext } from "react"

export const DocumentationBlockContext = createContext({ editable: false, theme: "light" })

export function useDocumentationBlock(editor) {
  const { editable, theme } = useContext(DocumentationBlockContext)
  return { editable: editable && editor.isEditable, theme }
}
