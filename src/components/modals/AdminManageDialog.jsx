"use client"

import { useId, useState } from "react"
import { useRouter } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowDown01Icon, ArrowUp01Icon } from "@hugeicons/core-free-icons"
import { ValidatedForm } from "@/components/ui/validated-form"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Field, FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { editorRequest } from "@/lib/editor-request"
import { notify } from "@/lib/notify"

function ConfirmChange({ label, title, description, onConfirm, disabled }) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  async function confirm() {
    setBusy(true)
    setError("")
    try {
      await onConfirm()
      setOpen(false)
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={value => {
      if (busy) return
      setError("")
      setOpen(value)
    }}>
      <AlertDialogTrigger asChild><Button size="sm" variant="outline" disabled={disabled}>{label}</Button></AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Batal</AlertDialogCancel>
          <Button variant="destructive" disabled={busy} onClick={confirm}>{label}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function SpaceForm({ space, busy, onSave, onCancel }) {
  const id = useId()
  const [error, setError] = useState("")

  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form))
    setError("")
    try {
      await onSave(space ? "PATCH" : "POST", space ? { ...data, id: space.id } : data)
      form.reset()
      onCancel()
    } catch (error) {
      setError(error.message)
    }
  }

  return (
    <ValidatedForm onSubmit={submit}>
      <FieldGroup>
        <Field>
          <Label required htmlFor={id + "-name"}>Nama ruang</Label>
          <Input id={id + "-name"} name="name" defaultValue={space?.name} required maxLength={80} />
        </Field>
        {!space && <Field>
          <Label required htmlFor={id + "-slug"}>Slug</Label>
          <Input id={id + "-slug"} name="slug" placeholder="dokumentasi-api" required maxLength={80} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" data-pattern-message="Gunakan huruf kecil, angka, dan tanda hubung, misalnya dokumentasi-api." />
        </Field>}
        <Field>
          <Label htmlFor={id + "-icon"}>Ikon (opsional)</Label>
          <Input id={id + "-icon"} name="icon" defaultValue={space?.icon ?? ""} maxLength={16} />
        </Field>
        <Field>
          <Label htmlFor={id + "-description"}>Deskripsi (opsional)</Label>
          <Textarea id={id + "-description"} name="description" defaultValue={space?.description ?? ""} maxLength={500} />
        </Field>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex gap-2">
          <Button type="submit" disabled={busy}>{space ? "Simpan ruang" : "Tambah ruang"}</Button>
          <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>Batal</Button>
        </div>
      </FieldGroup>
    </ValidatedForm>
  )
}

function SpacesPanel({ spaces, busy, mutate }) {
  const [form, setForm] = useState(null)
  const [error, setError] = useState("")

  async function move(id, direction) {
    setError("")
    try {
      await mutate("spaces", "PATCH", { id, move: direction })
    } catch (error) {
      setError(error.message)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {form ? <SpaceForm key={form.id ?? "new"} space={form.id ? form : null} busy={busy}
        onSave={(method, data) => mutate("spaces", method, data)} onCancel={() => setForm(null)} /> :
        <Button className="self-start" onClick={() => setForm({})} disabled={busy}>Tambah ruang</Button>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!spaces.length && <p className="text-sm text-muted-foreground">Belum ada ruang dokumentasi. Pilih Tambah ruang untuk memulai.</p>}
      <ul className="divide-y">
        {spaces.map((space, index) => (
          <li key={space.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <div className="min-w-0">
              <p className="break-words text-sm font-medium">{space.icon && <span aria-hidden="true">{space.icon} </span>}{space.name}</p>
              <p className="break-all text-xs text-muted-foreground">{space.slug}</p>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <Button size="icon-sm" variant="ghost" aria-label={"Naikkan " + space.name} disabled={busy || index === 0}
                onClick={() => move(space.id, "up")}><HugeiconsIcon icon={ArrowUp01Icon} /></Button>
              <Button size="icon-sm" variant="ghost" aria-label={"Turunkan " + space.name} disabled={busy || index === spaces.length - 1}
                onClick={() => move(space.id, "down")}><HugeiconsIcon icon={ArrowDown01Icon} /></Button>
              <Button size="sm" variant="outline" disabled={busy} onClick={() => setForm(space)}>Edit</Button>
              <ConfirmChange label="Hapus ruang" title={"Hapus " + space.name + "?"}
                description="Hapus seluruh halaman di dalam ruang ini sebelum menghapus ruang."
                disabled={busy} onConfirm={() => mutate("spaces", "DELETE", { id: space.id })} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function RolePicker({ id, value, onChange, disabled, label }) {
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger id={id} aria-label={label} aria-required="true" data-value={value}><SelectValue /></SelectTrigger>
      <SelectContent><SelectGroup>
        <SelectItem value="editor">Editor</SelectItem>
        <SelectItem value="admin">Admin</SelectItem>
      </SelectGroup></SelectContent>
    </Select>
  )
}

function UsersPanel({ users, busy, mutate }) {
  const id = useId()
  const [showForm, setShowForm] = useState(false)
  const [role, setRole] = useState("editor")
  const [error, setError] = useState("")

  async function create(event) {
    event.preventDefault()
    const form = event.currentTarget
    setError("")
    try {
      await mutate("users", "POST", { ...Object.fromEntries(new FormData(form)), role })
      form.reset()
      setShowForm(false)
    } catch (error) {
      setError(error.message)
    }
  }

  async function updateRole(id, role) {
    setError("")
    try {
      await mutate("users", "PATCH", { id, role })
    } catch (error) {
      setError(error.message)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {showForm ? (
        <ValidatedForm onSubmit={create}>
          <FieldGroup>
            <Field><Label required htmlFor={id + "-name"}>Nama</Label><Input id={id + "-name"} name="name" required maxLength={80} /></Field>
            <Field><Label required htmlFor={id + "-email"}>Email</Label><Input id={id + "-email"} name="email" type="email" required maxLength={254} /></Field>
            <Field><Label required htmlFor={id + "-password"}>Kata sandi</Label>
              <Input id={id + "-password"} name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={256} />
            </Field>
            <Field><Label required htmlFor={id + "-role"}>Peran</Label><RolePicker id={id + "-role"} value={role} onChange={setRole} disabled={busy} /></Field>
            <div className="flex gap-2">
              <Button type="submit" disabled={busy}>Tambah pengguna</Button>
              <Button type="button" variant="outline" disabled={busy} onClick={() => setShowForm(false)}>Batal</Button>
            </div>
          </FieldGroup>
        </ValidatedForm>
      ) : <Button className="self-start" disabled={busy} onClick={() => {
        setError("")
        setRole("editor")
        setShowForm(true)
      }}>Tambah pengguna</Button>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <ul className="divide-y">
        {users.map(user => (
          <li key={user.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <div className="min-w-0">
              <p className="break-words text-sm font-medium">{user.name}</p>
              <p className="break-all text-xs text-muted-foreground">{user.email}</p>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <RolePicker label={"Peran " + user.email} value={user.role} disabled={busy || Boolean(user.deactivated_at)}
                onChange={role => updateRole(user.id, role)} />
              {user.deactivated_at ? <Badge variant="secondary">Nonaktif</Badge> :
                <ConfirmChange label="Nonaktifkan" title={"Nonaktifkan " + user.name + "?"}
                  description="Pengguna akan dikeluarkan dari aplikasi dan tidak dapat masuk kembali selama akunnya nonaktif."
                  disabled={busy} onConfirm={() => mutate("users", "PATCH", { id: user.id, deactivate: true })} />}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function AdminManageDialog({ currentSpaceId }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [data, setData] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function load() {
    setError("")
    setData(null)
    try {
      const [spaces, users] = await Promise.all([editorRequest("/api/spaces"), editorRequest("/api/users")])
      setData({ spaces, users })
    } catch (error) {
      setError(error.message)
    }
  }

  async function mutate(resource, method, body) {
    setBusy(true)
    try {
      const endpoint = "/api/" + resource
      await editorRequest(endpoint, { method, body })
      const items = await editorRequest(endpoint)
      setData(current => ({ ...current, [resource]: items }))
      notify(resource === "spaces" ? (method === "DELETE" ? "Ruang dokumentasi dihapus." : "Ruang dokumentasi tersimpan.") : "Data pengguna tersimpan.")
      if (resource === "spaces" && method === "DELETE" && body.id === currentSpaceId) router.push("/")
    } finally {
      router.refresh()
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={value => {
      if (busy) return
      setOpen(value)
      if (value) void load()
    }}>
      <DialogTrigger asChild><Button variant="outline" className="w-full justify-start">Kelola ruang dan pengguna</Button></DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Kelola ruang dan pengguna</DialogTitle>
          <DialogDescription>Atur ruang dokumentasi dan akun editor atau admin.</DialogDescription>
        </DialogHeader>
        {error ? <div className="flex items-center gap-2">
          <p role="alert" className="text-destructive">{error}</p>
          <Button variant="outline" onClick={load}>Coba lagi</Button>
        </div> : !data ? <p role="status" className="text-muted-foreground">Memuat…</p> :
          <Tabs defaultValue="spaces">
            <TabsList>
              <TabsTrigger value="spaces">Ruang</TabsTrigger>
              <TabsTrigger value="users">Pengguna</TabsTrigger>
            </TabsList>
            <TabsContent value="spaces"><SpacesPanel spaces={data.spaces} busy={busy} mutate={mutate} /></TabsContent>
            <TabsContent value="users"><UsersPanel users={data.users} busy={busy} mutate={mutate} /></TabsContent>
          </Tabs>}
      </DialogContent>
    </Dialog>
  )
}
