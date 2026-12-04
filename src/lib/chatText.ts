export function sanitizeChatText(text: string): string {
  return text.replace(/\*\*|__|#/g, '').trim()
}
