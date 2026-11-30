import { redirect } from "next/navigation"
import { BrandLogo } from "@/components/common/BrandLogo"
import { ThemeToggle } from "@/components/common/ThemeToggle"
import { getSession } from "@/lib/session"
import { LoginForm } from "./LoginForm"

export default async function LoginPage() {
  if (await getSession()) redirect("/")

  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-6 py-12">
      <div className="flex items-center justify-between gap-3">
        <BrandLogo />
        <ThemeToggle />
      </div>
      <h1 className="text-2xl font-semibold">Masuk</h1>
      <LoginForm />
    </main>
  )
}
