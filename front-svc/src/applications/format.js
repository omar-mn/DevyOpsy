/** "github.com/owner/repo" from a repository URL (falls back to the raw value). */
export function shortRepository(url) {
  try {
    const { host, pathname } = new URL(url)
    return `${host}${pathname}`.replace(/\/+$/, '').replace(/\.git$/, '')
  } catch {
    return url || ''
  }
}
