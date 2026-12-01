import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PageView } from '../../p/[slug]/PageView'
import { VERTICALS, getVertical } from '@/lib/verticals'

const R = '#E8150A'
const INK = '#111314'
const BODY = '#3F4346'
const MUTED = '#5B6064'
const PAPER = '#FAFAF8'
const LINE = 'rgba(17,19,20,0.10)'

interface Props {
  params: Promise<{ slug: string }>
}

export function generateStaticParams() {
  return VERTICALS.map(v => ({ slug: v.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const v = getVertical(slug)
  if (!v) return { title: 'Página no encontrada' }
  return {
    title: v.metaTitle,
    description: v.metaDescription,
    alternates: { canonical: `/para/${v.slug}` },
    openGraph: { title: v.metaTitle, description: v.metaDescription, type: 'website' },
    robots: { index: true, follow: true },
  }
}

export default async function VerticalPage({ params }: Props) {
  const { slug } = await params
  const v = getVertical(slug)
  if (!v) notFound()

  const demoPage = v.demoPage()
  const others = VERTICALS.filter(x => x.slug !== v.slug)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: v.title,
    description: v.metaDescription,
  }

  return (
    <div style={{ minHeight: '100vh', background: PAPER, color: INK }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <header className="mx-auto max-w-[1160px] px-5 sm:px-8 flex items-center justify-between" style={{ minHeight: 72 }}>
        <Link href="/" className="inline-flex items-center no-underline text-[21px] font-bold" style={{ color: INK, minHeight: 44 }}>
          Link<span style={{ color: R }}>Hub</span>
        </Link>
        <Link href="/auth" className="inline-flex items-center rounded-full px-5 text-[14px] font-semibold text-white no-underline" style={{ background: INK, minHeight: 44 }}>
          Empezar gratis
        </Link>
      </header>

      <main>
        <section aria-labelledby="v-h" style={{ borderBottom: `1px solid ${LINE}` }}>
          <div className="mx-auto max-w-[1160px] px-5 sm:px-8 pt-10 pb-14 lg:pt-14 lg:pb-20 grid gap-12 lg:grid-cols-[1.15fr_0.85fr] items-center">
            <div className="text-center lg:text-left">
              <h1 id="v-h" className="font-bold" style={{ fontSize: 'clamp(36px, 5vw, 62px)', lineHeight: 1.04, letterSpacing: '-0.035em', textWrap: 'balance' }}>{v.title}</h1>
              <p className="mx-auto lg:mx-0 mt-6 max-w-[540px]" style={{ fontSize: 'clamp(18px, 1.6vw, 20px)', lineHeight: 1.55, color: BODY }}>{v.intro}</p>
              <div className="mt-9 flex flex-wrap gap-3 justify-center lg:justify-start">
                <Link href="/auth" className="inline-flex items-center gap-2.5 rounded-full px-9 text-[18px] font-semibold text-white no-underline transition-all hover:brightness-95 hover:-translate-y-0.5" style={{ background: R, height: 60, boxShadow: '0 14px 30px -12px rgba(232,21,10,.55)' }}>
                  Crear mi página gratis <ArrowRight size={19} aria-hidden />
                </Link>
                <Link href="/ejemplos" className="inline-flex items-center rounded-full px-7 text-[17px] font-semibold no-underline transition-colors hover:bg-white" style={{ height: 60, color: INK, border: `1.5px solid ${LINE}` }}>
                  Ver ejemplos
                </Link>
              </div>
              <p className="mt-6 text-[15px]" style={{ color: BODY }}>Gratis para empezar, sin tarjeta de crédito.</p>
            </div>

            <div className="flex justify-center">
              <div style={{ width: 'min(100%, 320px)', borderRadius: 40, border: `10px solid ${INK}`, background: '#fff', overflow: 'hidden', boxShadow: '0 1px 2px rgba(17,19,20,.06), 0 40px 80px -30px rgba(17,19,20,.35)', maxHeight: 590, position: 'relative' }}>
                <div style={{ maxHeight: 570, overflow: 'hidden' }}>
                  <PageView page={demoPage} />
                </div>
                <div aria-hidden style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 80, pointerEvents: 'none', background: 'linear-gradient(to bottom, rgba(255,255,255,0), #fff)' }} />
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="v-sirve" className="mx-auto max-w-[1160px] px-5 sm:px-8 py-16 lg:py-24">
          <h2 id="v-sirve" className="font-bold max-w-[720px]" style={{ fontSize: 'clamp(28px, 4vw, 46px)', lineHeight: 1.08, letterSpacing: '-0.035em' }}>
            Lo que le sirve a {v.label.toLowerCase()}
          </h2>
          <ul className="mt-10" style={{ listStyle: 'none', padding: 0, borderTop: `1px solid ${LINE}` }}>
            {v.highlights.map(h => (
              <li key={h} className="py-5 text-[18px] leading-relaxed max-w-[820px]" style={{ color: BODY, borderBottom: `1px solid ${LINE}` }}>{h}</li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="v-cta" style={{ background: R, color: '#fff' }}>
          <div className="mx-auto max-w-[1160px] px-5 sm:px-8 py-16 lg:py-24 text-center">
            <h2 id="v-cta" className="font-bold mx-auto max-w-[760px]" style={{ fontSize: 'clamp(32px, 5vw, 56px)', lineHeight: 1.04, letterSpacing: '-0.04em' }}>Crea tu página y compártela hoy</h2>
            <p className="mt-5 mx-auto max-w-[520px] text-[18px]" style={{ color: 'rgba(255,255,255,.9)' }}>Gratis para empezar, sin tarjeta. Elige un nombre, arma tus bloques, publica y comparte el enlace o el QR.</p>
            <Link href="/auth" className="mt-9 inline-flex items-center gap-2.5 rounded-full px-10 text-[18px] font-semibold no-underline transition-transform hover:-translate-y-0.5" style={{ background: '#fff', color: INK, height: 60 }}>
              Crear mi página gratis <ArrowRight size={19} aria-hidden />
            </Link>
          </div>
        </section>

        <section aria-labelledby="v-otros" className="mx-auto max-w-[1160px] px-5 sm:px-8 py-14">
          <h2 id="v-otros" className="text-[22px] font-semibold">LinkHub para otros negocios</h2>
          <ul className="mt-5 grid gap-x-12 sm:grid-cols-2" style={{ listStyle: 'none', padding: 0, borderTop: `1px solid ${LINE}` }}>
            {others.map(o => (
              <li key={o.slug} style={{ borderBottom: `1px solid ${LINE}` }}>
                <Link href={`/para/${o.slug}`} className="group flex items-center justify-between gap-3 py-4 text-[16px] font-semibold no-underline" style={{ color: INK, minHeight: 44 }}>
                  {o.label}<ArrowRight size={15} aria-hidden className="transition-transform group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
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
