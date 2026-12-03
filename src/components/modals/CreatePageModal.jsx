"use client"

import { useId, useState } from "react"
import { useRouter } from "next/navigation"
import { ValidatedForm } from "@/components/ui/validated-form"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Field, FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { docTemplates } from "@/lib/doc-templates"
import { editorRequest } from "@/lib/editor-request"
import { notify } from "@/lib/notify"

export function CreatePageModal({ spaceId, parentId, onNavigate, onClose }) {
  const router = useRouter()
  const id = useId()
  const [open, setOpen] = useState(Boolean(onClose))
  const [template, setTemplate] = useState("blank")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const label = parentId ? "Tambah subhalaman" : "Halaman baru"

  async function create(event) {
    event.preventDefault()
    const title = new FormData(event.currentTarget).get("title")
    setPending(true)
    setError("")
    try {
      const { href } = await editorRequest("/api/pages", { method: "POST", body: { title, spaceId, parentId, template } })
      notify("Halaman dibuat sebagai draf.")
      setOpen(false)
      onClose?.()
      onNavigate?.()
      router.push(href)
    } catch (error) {
      setError(error.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={value => {
      if (pending) return
      setOpen(value)
      if (!value) onClose?.()
      if (value) {
        setTemplate("blank")
        setError("")
      }
    }}>
      {!onClose && <DialogTrigger asChild><Button variant="outline">{label}</Button></DialogTrigger>}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{label}</DialogTitle>
          <DialogDescription>Halaman dibuat sebagai draf.</DialogDescription>
        </DialogHeader>
        <ValidatedForm onSubmit={create}>
          <FieldGroup>
            <Field>
              <Label required htmlFor={id + "-title"}>Judul</Label>
              <Input id={id + "-title"} name="title" maxLength={200} required autoFocus />
            </Field>
            <Field>
              <Label required htmlFor={id + "-template"}>Template</Label>
              <Select value={template} onValueChange={setTemplate}>
                <SelectTrigger aria-required="true" data-value={template} id={id + "-template"} className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>
                  {Object.entries(docTemplates).map(([key, item]) => <SelectItem key={key} value={key}>{item.name}</SelectItem>)}
                </SelectGroup></SelectContent>
              </Select>
            </Field>
            {error && <p role="alert" className="text-destructive">{error}</p>}
            <DialogFooter><Button type="submit" disabled={pending}>Buat halaman</Button></DialogFooter>
          </FieldGroup>
        </ValidatedForm>
      </DialogContent>
    </Dialog>
  )
}
