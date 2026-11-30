"use client"

import { useActionState } from "react"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { signIn } from "./actions"

export function LoginForm() {
  const [error, action, pending] = useActionState(signIn, null)

  return (
    <form action={action}>
      <FieldGroup>
        <Field>
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="username" maxLength={254} required />
        </Field>
        <Field>
          <Label htmlFor="password">Kata sandi</Label>
          <Input id="password" name="password" type="password" autoComplete="current-password" maxLength={256} required />
        </Field>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={pending}>Masuk</Button>
      </FieldGroup>
    </form>
  )
}
