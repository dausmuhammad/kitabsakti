export function notify(message) {
  window.dispatchEvent(new CustomEvent("kitabsakti:notice", { detail: message }))
}
