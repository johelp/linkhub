// Where this deployment lives. NEXT_PUBLIC_APP_URL is inlined at build time, so
// these work in server and client code. Never hardcode a domain in the UI: the
// product name and domain are going to change.
export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || '').replace(/\/$/, '')
export const SITE_HOST = SITE_URL.replace(/^https?:\/\//, '')
/** "midominio.com/p/slug" for display (falls back to a relative path). */
export const displayPageUrl = (slug: string) => `${SITE_HOST}/p/${slug}`
