import Image from "next/image"

export function BrandLogo() {
  return (
    <span className="inline-flex items-center gap-2 font-semibold tracking-tight">
      <Image src="/logo.svg" alt="" width={32} height={32} />
      kitabsakti
    </span>
  )
}
