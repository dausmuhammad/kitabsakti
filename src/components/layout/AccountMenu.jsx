"use client"

import { useId, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { signOut } from "@/app/login/actions"
import { ValidatedForm } from "@/components/ui/validated-form"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { editorRequest } from "@/lib/editor-request"
import { notify } from "@/lib/notify"

function AccountSettings({ account, onPending }) {
  const router = useRouter()
  const id = useId()
  const [result, setResult] = useState(null)
  const [pending, setPending] = useState(false)

  async function save(event, action) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    if (action === "password" && data.newPassword !== data.confirmPassword) {
      setResult({ action, error: "Konfirmasi kata sandi tidak sama dengan kata sandi baru." })
      return
    }
    setPending(true)
    onPending(true)
    setResult(null)
    try {
      const body = action === "name" ? { action, name: data.name } :
        { action, currentPassword: data.currentPassword, newPassword: data.newPassword }
      await editorRequest("/api/account", { method: "PATCH", body })
      if (action === "password") {
        router.replace("/login")
        router.refresh()
        return
      }
      notify("Nama akun diperbarui.")
      router.refresh()
    } catch (error) {
      setResult({ action, error: error.message })
    } finally {
      setPending(false)
      onPending(false)
    }
  }

  function feedback(action) {
    if (result?.action !== action) return null
    return result.error ? <p role="alert" className="text-sm text-destructive">{result.error}</p> :
      <p role="status" className="text-sm text-muted-foreground">{result.message}</p>
  }

  return (
    <div className="flex flex-col gap-5">
      <ValidatedForm onSubmit={event => save(event, "name")}>
        <FieldGroup>
          <Field>
            <Label required htmlFor={id + "-name"}>Nama</Label>
            <Input id={id + "-name"} name="name" defaultValue={account.name} maxLength={80} autoComplete="name" required />
          </Field>
          {feedback("name")}
          <Button className="self-start" type="submit" disabled={pending}>Simpan nama</Button>
        </FieldGroup>
      </ValidatedForm>
      <ValidatedForm className="border-t pt-5" onSubmit={event => save(event, "password")}>
        <FieldGroup>
          <Field>
            <Label required htmlFor={id + "-current"}>Kata sandi saat ini</Label>
            <Input id={id + "-current"} name="currentPassword" type="password" autoComplete="current-password" maxLength={256} required />
          </Field>
          <Field>
            <Label required htmlFor={id + "-new"}>Kata sandi baru</Label>
            <Input id={id + "-new"} name="newPassword" type="password" autoComplete="new-password" minLength={12} maxLength={256} required />
          </Field>
          <Field>
            <Label required htmlFor={id + "-confirm"}>Ulangi kata sandi baru</Label>
            <Input id={id + "-confirm"} name="confirmPassword" data-matches="newPassword" type="password" autoComplete="new-password" minLength={12} maxLength={256} required />
          </Field>
          <p className="text-sm text-muted-foreground">Gunakan minimal 12 karakter. Setelah mengganti kata sandi, silakan masuk kembali.</p>
          {feedback("password")}
          <Button className="self-start" variant="outline" type="submit" disabled={pending}>Ganti kata sandi</Button>
        </FieldGroup>
      </ValidatedForm>
    </div>
  )
}

export function AccountMenu({ account }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [view, setView] = useState(null)
  const [pending, setPending] = useState(false)
  const trigger = useRef(null)
  const names = account.name.trim().split(/\s+/).filter(Boolean)
  const initials = [names[0], names.length > 1 ? names.at(-1) : ""]
    .map(name => Array.from(name ?? "")[0] ?? "")
    .join("")
    .toLocaleUpperCase() || "?"

  function openView(value) {
    setView(value)
    setMenuOpen(false)
  }

  return (
    <>
      <Popover open={menuOpen} onOpenChange={setMenuOpen}>
        <PopoverTrigger asChild>
          <Button ref={trigger} size="icon" className="cursor-pointer rounded-full" aria-label="Menu akun" title={account.name}>
            <span aria-hidden="true" className="text-xs font-semibold">{initials}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="flex w-48 flex-col gap-1 p-1.5"
          onCloseAutoFocus={event => { if (view) event.preventDefault() }}>
          <Button variant="ghost" className="justify-start" onClick={() => openView("profile")}>Profil</Button>
          <Button variant="ghost" className="justify-start" onClick={() => openView("settings")}>Pengaturan</Button>
          <ValidatedForm action={signOut} className="mt-1 border-t pt-1">
            <Button type="submit" variant="ghost" className="w-full justify-start">Keluar</Button>
          </ValidatedForm>
        </PopoverContent>
      </Popover>
      <Dialog open={Boolean(view)} onOpenChange={open => { if (!open && !pending) setView(null) }}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto" onCloseAutoFocus={event => {
          event.preventDefault()
          trigger.current?.focus()
        }}>
          <DialogHeader>
            <DialogTitle>{view === "profile" ? "Profil" : "Pengaturan akun"}</DialogTitle>
            <DialogDescription>{view === "profile" ? "Informasi akun Anda." : "Kelola nama dan kata sandi akun Anda."}</DialogDescription>
          </DialogHeader>
          {view === "profile" ? (
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
              <dt className="text-muted-foreground">Nama</dt><dd className="break-words">{account.name}</dd>
              <dt className="text-muted-foreground">Email</dt><dd className="break-all">{account.email}</dd>
              <dt className="text-muted-foreground">Peran</dt><dd>{account.role === "admin" ? "Admin" : "Editor"}</dd>
            </dl>
          ) : <AccountSettings account={account} onPending={setPending} />}
        </DialogContent>
      </Dialog>
    </>
  )
}
