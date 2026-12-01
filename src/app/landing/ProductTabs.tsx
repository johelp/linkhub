'use client'
import { useEffect, useState, useSyncExternalStore } from 'react'
import Image from 'next/image'
import { Pause, Play } from 'lucide-react'

const INK = '#111314'
const BODY = '#3F4346'
const LINE = 'rgba(17,19,20,0.10)'
const DURATION = 7000

const REDUCED = '(prefers-reduced-motion: reduce)'
function subscribeReduced(cb: () => void) {
  const m = window.matchMedia(REDUCED)
  m.addEventListener('change', cb)
  return () => m.removeEventListener('change', cb)
}

export interface ProductTab {
  id: string
  title: string
  text: string
  points: string[]
  src: string
  w: number
  h: number
  alt: string
}

// Interactive product viewer: pick a feature and its screenshot swaps in. It also
// advances on its own, one tab after another, with a progress line on the active
// tab; hover, focus, a click or the pause button stop it (and reduced motion never
// starts it). The screenshots are all in the DOM, so nothing depends on JS for SEO.
export function ProductTabs({ tabs }: { tabs: ProductTab[] }) {
  const [active, setActive] = useState(0)
  const [running, setRunning] = useState(true)
  const [hover, setHover] = useState(false)
  const reduced = useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCED).matches, () => true)

  const auto = running && !hover && !reduced
  useEffect(() => {
    if (!auto) return
    const id = setTimeout(() => setActive(i => (i + 1) % tabs.length), DURATION)
    return () => clearTimeout(id)
  }, [auto, active, tabs.length])

  const pick = (i: number) => { setActive(i); setRunning(false) }

  return (
    <div className="grid gap-10 lg:gap-14 lg:grid-cols-[0.9fr_1.1fr] items-start" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <div>
        <div role="tablist" aria-label="Funciones del producto" aria-orientation="vertical">
          {tabs.map((t, i) => {
            const on = i === active
            return (
              <div key={t.id} style={{ borderTop: `1px solid ${LINE}`, position: 'relative' }}>
                {on && auto && <span aria-hidden className="tab-progress" style={{ animationDuration: `${DURATION}ms` }} />}
                <button role="tab" id={`tab-${t.id}`} aria-selected={on} aria-controls={`panel-${t.id}`} tabIndex={on ? 0 : -1}
                  onClick={() => pick(i)}
                  onKeyDown={e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pick((i + (e.key === 'ArrowDown' ? 1 : tabs.length - 1)) % tabs.length) } }}
                  className="w-full text-left py-5 transition-colors" style={{ minHeight: 44, cursor: 'pointer' }}>
                  <span className="block font-bold" style={{ fontSize: 'clamp(20px, 2.2vw, 26px)', letterSpacing: '-0.02em', color: on ? INK : '#6B6F73' }}>{t.title}</span>
                  <span className="tab-body" data-open={on}>
                    <span className="block overflow-hidden">
                      <span className="block pt-3 text-[16.5px] leading-relaxed" style={{ color: BODY }}>{t.text}</span>
                      <span className="block pt-3 text-[14.5px]" style={{ color: '#5B6064' }}>{t.points.join(' · ')}</span>
                    </span>
                  </span>
                </button>
              </div>
            )
          })}
          <div style={{ borderTop: `1px solid ${LINE}` }} />
        </div>
        {!reduced && (
          <button type="button" onClick={() => setRunning(r => !r)} aria-pressed={!running}
            className="mt-4 inline-flex items-center gap-2 rounded-full px-4 text-[14px] font-semibold" style={{ minHeight: 44, border: `1.5px solid ${LINE}`, color: INK, background: '#fff' }}>
            {running ? <><Pause size={15} aria-hidden /> Pausar</> : <><Play size={15} aria-hidden /> Reanudar</>}
          </button>
        )}
      </div>

      <div className="relative" style={{ aspectRatio: '1600 / 1000' }}>
        {tabs.map((t, i) => (
          <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={false} aria-hidden={i !== active}
            className="tab-shot absolute inset-0 overflow-hidden rounded-2xl" data-open={i === active}
            style={{ border: `1px solid ${LINE}`, boxShadow: '0 1px 2px rgba(17,19,20,.04), 0 24px 60px -24px rgba(17,19,20,.28)', background: '#fff' }}>
            <Image src={t.src} width={t.w} height={t.h} alt={t.alt} sizes="(min-width: 1024px) 620px, 92vw" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top left' }} />
          </div>
        ))}
      </div>
    </div>
  )
}
