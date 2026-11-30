export const themeKey = "kitabsakti:theme"

export const themeBootstrap = `(() => {
  let preference
  try { preference = localStorage.getItem("${themeKey}") } catch {}
  const dark = preference === "dark" || (preference !== "light" && matchMedia("(prefers-color-scheme: dark)").matches)
  document.documentElement.classList.toggle("dark", dark)
})()`
