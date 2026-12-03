"use client"

import { createContext, useContext, useState } from "react"
import { fieldError } from "@/lib/form-validation"

const ValidationContext = createContext({})
export function useFieldError(id) { return useContext(ValidationContext)[id] }
export function FieldError({ id }) {
  const error = useFieldError(id)
  return error ? <p id={`${id}-error`} className="text-sm text-destructive">{error}</p> : null
}

function errorsFor(form) {
  const errors = {}
  for (const input of form.querySelectorAll("input[id], textarea[id], [role=combobox][id]")) {
    if (input.disabled || input.type === "hidden" || input.type === "checkbox") continue
    const match = input.dataset.matches ? form.elements.namedItem(input.dataset.matches)?.value : undefined
    const labelElement = [...form.querySelectorAll("label")].find(label => label.htmlFor === input.id)
    const label = labelElement ? [...labelElement.childNodes].filter(node => node.nodeType === 3).map(node => node.textContent).join("").trim() : input.getAttribute("aria-label")
    const error = fieldError({value: input.dataset.value ?? input.value, required: input.required || input.getAttribute("aria-required") === "true", label, type:input.type, minLength:input.minLength, maxLength:input.maxLength, pattern:input.pattern, patternMessage:input.dataset.patternMessage, json:input.dataset.json, matches:match})
    if (error) errors[input.id] = error
  }
  return errors
}

export function ValidatedForm({ children, onSubmitCapture, onChangeCapture, onBlurCapture, ...props }) {
  const [errors, setErrors] = useState({})
  const [submitted, setSubmitted] = useState(false)
  return <ValidationContext.Provider value={errors}><form {...props} noValidate
    onSubmitCapture={event => {
      const next = errorsFor(event.currentTarget)
      setErrors(next); setSubmitted(true)
      if (Object.keys(next).length) {
        event.preventDefault(); event.stopPropagation()
        event.currentTarget.querySelectorAll("[id]").forEach(input => { if (input.id === Object.keys(next)[0]) input.focus() })
        return
      }
      onSubmitCapture?.(event)
    }}
    onChangeCapture={event => { if (submitted) setErrors(errorsFor(event.currentTarget)); onChangeCapture?.(event) }}
    onBlurCapture={event => { const next = errorsFor(event.currentTarget); const id = event.target.id; if (id) setErrors(previous => ({...previous,[id]:next[id]})); onBlurCapture?.(event) }}>
    {children}
    {Object.values(errors).some(Boolean) && <p role="alert" className="text-sm text-destructive sm:col-span-full">Periksa isian yang ditandai sebelum menyimpan.</p>}
  </form></ValidationContext.Provider>
}
