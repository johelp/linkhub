import Link from 'next/link'
import type { Metadata } from 'next'
import { ArrowRight } from 'lucide-react'
import { VERTICALS } from '@/lib/verticals'

const R = '#E8150A'
const INK = '#111314'
const BODY = '#3F4346'
const MUTED = '#5B6064'
const PAPER = '#FAFAF8'
const LINE = 'rgba(17,19,20,0.10)'

export const metadata: Metadata = {
  title: 'LinkHub para cada tipo de negocio',
  description: 'La página de enlaces armada para tu rubro: peluquerías, bares, restaurantes, eventos y negocios de temporada.',
  alternates: { canonical: '/para' },
  robots: { index: true, follow: true },
}

export default function VerticalsIndexPage() {
  return (
    <div style={{ minHeight: '100vh', background: PAPER, color: INK }}>
      <header className="mx-auto max-w-[1160px] px-5 sm:px-8 flex items-center justify-between" style={{ minHeight: 72 }}>
        <Link href="/" className="inline-flex items-center no-underline text-[21px] font-bold" style={{ color: INK, minHeight: 44 }}>
          Link<span style={{ color: R }}>Hub</span>
        </Link>
        <Link href="/auth" className="inline-flex items-center rounded-full px-5 text-[14px] font-semibold text-white no-underline" style={{ background: INK, minHeight: 44 }}>
          Empezar gratis
        </Link>
      </header>

      <main className="mx-auto max-w-[1160px] px-5 sm:px-8 pt-10 pb-20">
        <h1 className="font-bold max-w-[760px]" style={{ fontSize: 'clamp(36px, 5vw, 62px)', lineHeight: 1.04, letterSpacing: '-0.035em' }}>LinkHub para cada tipo de negocio</h1>
        <p className="mt-5 max-w-[560px] text-[19px] leading-relaxed" style={{ color: BODY }}>Elige tu rubro para ver qué bloques te sirven y cómo queda tu página.</p>
        <ul className="mt-12" style={{ listStyle: 'none', padding: 0, borderTop: `1px solid ${LINE}` }}>
          {VERTICALS.map(v => (
            <li key={v.slug} style={{ borderBottom: `1px solid ${LINE}` }}>
              <Link href={`/para/${v.slug}`} className="group grid gap-1 py-6 no-underline sm:grid-cols-[260px_1fr_auto] sm:items-baseline sm:gap-8">
                <h2 className="text-[20px] font-semibold" style={{ color: INK }}>{v.label}</h2>
                <p className="text-[16px] leading-relaxed" style={{ color: BODY }}>{v.intro}</p>
                <span className="inline-flex items-center gap-1 text-[14px] font-semibold" style={{ color: INK }}>Ver página <ArrowRight size={14} aria-hidden className="transition-transform group-hover:translate-x-1" /></span>
              </Link>
            </li>
          ))}
        </ul>
      </main>

      <footer style={{ borderTop: `1px solid ${LINE}`, background: '#fff' }}>
        <p className="mx-auto max-w-[1160px] px-5 sm:px-8 py-8 text-[13px] flex flex-wrap gap-x-5 gap-y-2" style={{ color: MUTED }}>
          <span>© {new Date().getFullYear()} LinkHub</span>
          <Link href="/legal/privacidad" className="underline">Privacidad</Link>
          <Link href="/legal/terminos" className="underline">Términos</Link>
          <Link href="/legal/cookies" className="underline">Cookies</Link>
        </p>
      </footer>
    </div>
  )
}
