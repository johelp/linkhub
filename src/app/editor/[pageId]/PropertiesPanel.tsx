'use client'
import { displayPageUrl } from '@/lib/site'
import { Children, cloneElement, isValidElement, useId, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { useEditorStore } from '@/hooks/useEditorStore'
import type { Plan, Lang, SeasonMode, Block, LinkBlock, FeaturedBlock, ExpandableBlock, SectionLabelBlock, TextBlock, ContactCardBlock, SocialGridBlock, DividerBlock, ImageBannerBlock, VideoEmbedBlock, EmailCaptureBlock, PaymentButtonBlock, EventTicketsBlock, BusinessHoursBlock, DaySchedule, GoogleReviewsBlock, LoyaltyCardBlock, MenuBlock, OrderMenuBlock, AppointmentRequestBlock, VCardBlock, MapEmbedBlock, FaqBlock, PageSettings } from '@/types'
import { PLAN_LIMITS } from '@/types'
import { COLOR_SCHEMES, ICON_BG_PRESETS, BLOCK_BY_TYPE } from '@/lib/blocks/registry'
import { PROVIDER_BY_ID } from '@/lib/payments/meta'
import { SCHEMA_OPTIONS, inferSchemaType } from '@/lib/seo'
import { mapEmbedUrl } from '@/lib/maps'
import { generateId } from '@/lib/utils'
import { uploadPageImage } from '@/lib/imageUpload'
import { Settings, Globe, Upload, Loader2, Plus, X, ChevronLeft, Trash2, Copy as CopyIcon } from 'lucide-react'

const ALL_LANGS: { code: Lang; label: string }[] = [
  { code: 'es', label: 'Español' },
  { code: 'en', label: 'English' },
  { code: 'pt', label: 'Português' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'it', label: 'Italiano' },
]

interface Props { plan: Plan }

type PageTab = 'design' | 'seo'

// The inspector is contextual: with a block selected it edits that block;
// otherwise it edits the page itself (design / languages / SEO). No empty
// "select something" state, no tab to hunt for.
export function PropertiesPanel({ plan }: Props) {
  const { page, selectedBlockId, updateBlock, updateBlockSeasonFilter, updateBlockCondition, updateSettings, updateSeo, previewLang, selectBlock, duplicateBlock, removeBlock } = useEditorStore()
  const [tab, setTab] = useState<PageTab>('design')
  const limits = PLAN_LIMITS[plan]

  if (!page) return null

  const selectedBlock = selectedBlockId ? page.blocks.find(b => b.id === selectedBlockId) : null
  const def = selectedBlock ? BLOCK_BY_TYPE[selectedBlock.type] : null

  return (
    <div className="flex flex-col h-full bg-white border-l overflow-hidden w-full"
      style={{ borderColor: 'rgba(26,27,28,0.09)' }}>

      {selectedBlock ? (
        <div className="flex items-center gap-2 px-4 h-14 border-b flex-shrink-0" style={{ borderColor: 'rgba(26,27,28,0.09)' }}>
          <button onClick={() => selectBlock(null)} title="Volver a ajustes de la página" aria-label="Volver a ajustes de la página"
            className="p-1.5 -ml-1.5 rounded-lg hover:bg-[#F2F3F4]" style={{ color: '#5A5D60' }}>
            <ChevronLeft size={18} />
          </button>
          <span className="text-lg" aria-hidden>{def?.icon}</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold truncate" style={{ color: '#1A1B1C' }}>{def?.label ?? selectedBlock.type}</p>
            {limits.multiLanguage && page.settings.enabledLangs.length > 1 && (
              <p className="text-[11px]" style={{ color: '#6B6E71' }}>Editando en {previewLang.toUpperCase()}</p>
            )}
          </div>
          <button onClick={() => duplicateBlock(selectedBlock.id)} title="Duplicar bloque" aria-label="Duplicar bloque"
            className="p-1.5 rounded-lg hover:bg-[#F2F3F4]" style={{ color: '#5A5D60' }}><CopyIcon size={16} /></button>
          <button onClick={() => removeBlock(selectedBlock.id)} title="Eliminar bloque" aria-label="Eliminar bloque"
            className="p-1.5 rounded-lg hover:bg-[#FEF0EF]" style={{ color: '#C8110A' }}><Trash2 size={16} /></button>
        </div>
      ) : (
        <div className="flex border-b flex-shrink-0" style={{ borderColor: 'rgba(26,27,28,0.09)' }}>
          {([
            { id: 'design', icon: <Settings size={14} />, label: 'Diseño y ajustes' },
            { id: 'seo', icon: <Globe size={14} />, label: 'SEO' },
          ] as { id: PageTab; icon: React.ReactNode; label: string }[]).map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className="flex-1 flex items-center justify-center gap-1.5 h-14 text-[13px] font-semibold transition-colors"
              style={{
                borderBottom: tab === t.id ? '2px solid #E8150A' : '2px solid transparent',
                color: tab === t.id ? '#E8150A' : '#6B6E71',
              }}>
              {t.icon}{t.label}
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-5" key={selectedBlock?.id ?? tab}>
        {selectedBlock
          ? <BlockEditor block={selectedBlock} lang={previewLang} plan={plan} allBlocks={page.blocks}
              onUpdate={updateBlock} onUpdateSeason={updateBlockSeasonFilter} onUpdateCondition={updateBlockCondition} />
          : tab === 'design'
            ? <PageSettingsEditor settings={page.settings} limits={limits} onUpdate={updateSettings} />
            : <SeoEditor seo={page.settings.seo} slug={page.slug} suggested={inferSchemaType(page)} onUpdate={updateSeo} />}
      </div>
    </div>
  )
}

// ─── Block Editor ────────────────────────────────────────────────
function BlockEditor({ block, lang, plan, allBlocks, onUpdate, onUpdateSeason, onUpdateCondition }: {
  block: Block; lang: Lang; plan: Plan; allBlocks: Block[]
  onUpdate: (id: string, data: Partial<Block['data']>) => void
  onUpdateSeason: (id: string, seasonFilter: SeasonMode) => void
  onUpdateCondition: (id: string, condition: import('@/types').BlockCondition | undefined) => void
}) {
  const limits = PLAN_LIMITS[plan]

  let editor: React.ReactNode
  switch (block.type) {
    case 'link': editor = <LinkEditor block={block} lang={lang} limits={limits} onUpdate={onUpdate} onUpdateSeason={onUpdateSeason} />; break
    case 'featured': editor = <FeaturedEditor block={block} lang={lang} onUpdate={onUpdate} onUpdateSeason={onUpdateSeason} />; break
    case 'expandable': editor = <ExpandableEditor block={block} lang={lang} onUpdate={onUpdate} onUpdateSeason={onUpdateSeason} />; break
    case 'section_label': editor = <SectionLabelEditor block={block} lang={lang} onUpdate={onUpdate} onUpdateSeason={onUpdateSeason} />; break
    case 'text': editor = <TextEditor block={block} lang={lang} onUpdate={onUpdate} />; break
    case 'contact_card': editor = <ContactCardEditor block={block} onUpdate={onUpdate} />; break
    case 'social_grid': editor = <SocialGridEditor block={block} onUpdate={onUpdate} />; break
    case 'divider': editor = <DividerEditor block={block} onUpdate={onUpdate} />; break
    case 'image_banner': editor = <ImageBannerEditor block={block} onUpdate={onUpdate} />; break
    case 'video_embed': editor = <VideoEmbedEditor block={block} onUpdate={onUpdate} />; break
    case 'email_capture': editor = <EmailCaptureEditor block={block} lang={lang} onUpdate={onUpdate} />; break
    case 'payment_button': editor = <PaymentButtonEditor block={block} lang={lang} onUpdate={onUpdate} />; break
    case 'event_tickets': editor = <EventTicketsEditor block={block} lang={lang} onUpdate={onUpdate} />; break
    case 'business_hours': editor = <BusinessHoursEditor block={block} lang={lang} onUpdate={onUpdate} />; break
    case 'google_reviews': editor = <GoogleReviewsEditor block={block} lang={lang} onUpdate={onUpdate} />; break
    case 'loyalty_card': editor = <LoyaltyCardEditor block={block} lang={lang} onUpdate={onUpdate} />; break
    case 'vcard': editor = <VCardEditor block={block} lang={lang} onUpdate={onUpdate} />; break
    case 'map_embed': editor = <MapEditor block={block} onUpdate={onUpdate} />; break
    case 'faq': editor = <FaqEditor block={block} lang={lang} onUpdate={onUpdate} />; break
    case 'appointment_request': editor = <AppointmentEditor block={block} lang={lang} onUpdate={onUpdate} />; break
    case 'order_menu': editor = <OrderMenuEditor block={block} lang={lang} onUpdate={onUpdate} />; break
    case 'menu': editor = <MenuEditor block={block} lang={lang} onUpdate={onUpdate} />; break
    default: editor = <p className="text-xs" style={{ color: '#6B6E71' }}>Sin opciones para este bloque.</p>
  }

  // "business_hours" itself is the only source type today, so it can't condition on another one.
  const sources = block.type === 'business_hours'
    ? []
    : (allBlocks.filter(b => b.type === 'business_hours') as BusinessHoursBlock[])

  return (
    <div className="space-y-5">
      {(block.type === 'payment_button' || block.type === 'event_tickets') && <GatewayField block={block} onUpdate={onUpdate} />}
      {editor}
      {limits.advancedBlocks && sources.length > 0 && (
        <ConditionField block={block} sources={sources} onUpdate={onUpdateCondition} />
      )}
    </div>
  )
}

// ─── Which gateway charges this block (payment blocks only) ──────
function GatewayField({ block, onUpdate }: { block: PaymentButtonBlock | EventTicketsBlock; onUpdate: (id: string, d: Partial<Block['data']>) => void }) {
  const connected = useEditorStore(s => s.connectedProviders)
  if (connected.length === 0) {
    return (
      <div className="rounded-2xl p-4" style={{ background: '#FFF7ED', border: '1px solid #FED7AA' }} role="note">
        <p className="text-[13.5px] font-bold" style={{ color: '#9A3412' }}>Todavía no conectaste una pasarela de cobro</p>
        <p className="text-xs mt-1" style={{ color: '#9A3412' }}>Sin eso, el botón no puede cobrar. Son 3 pasos guiados.</p>
        <a href="/dashboard/payments" className="inline-block mt-2.5 text-[13px] font-semibold px-3.5 py-2 rounded-lg text-white" style={{ background: '#9A3412' }}>Configurar cobros →</a>
      </div>
    )
  }
  if (connected.length === 1) return null
  const value = block.data.provider ?? 'auto'
  return (
    <Section label="Cobrar con">
      <Field label="Pasarela">
        <select value={value} onChange={e => onUpdate(block.id, { provider: e.target.value } as Partial<Block['data']>)}
          className="w-full px-3 py-2 rounded-xl text-sm outline-none" style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.12)', color: '#1A1B1C', fontFamily: 'inherit' }}>
          <option value="auto">Automática (la mejor para la moneda)</option>
          {connected.map(id => <option key={id} value={id}>{PROVIDER_BY_ID[id].name}</option>)}
        </select>
      </Field>
    </Section>
  )
}

// ─── Conditional visibility (based on a business_hours block elsewhere on the page) ──
function ConditionField({ block, sources, onUpdate }: {
  block: Block
  sources: BusinessHoursBlock[]
  onUpdate: (id: string, condition: import('@/types').BlockCondition | undefined) => void
}) {
  const c = block.condition
  const value = c?.type === 'business_hours' ? `${c.sourceBlockId}:${c.when}` : 'always'

  return (
    <Section label="Visibilidad condicional">
      <Field label="Mostrar este bloque...">
        <select value={value}
          onChange={e => {
            if (e.target.value === 'always') { onUpdate(block.id, undefined); return }
            const [sourceBlockId, when] = e.target.value.split(':') as [string, 'open' | 'closed']
            onUpdate(block.id, { type: 'business_hours', sourceBlockId, when })
          }}
          className="w-full px-3 py-2 rounded-xl text-sm outline-none"
          style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.12)', color: '#1A1B1C', fontFamily: 'inherit' }}>
          <option value="always">Siempre</option>
          {sources.flatMap(s => {
            const title = s.data.translations.es?.title || 'Horario de atención'
            return [
              <option key={`${s.id}:open`} value={`${s.id}:open`}>Cuando &quot;{title}&quot; esté abierto</option>,
              <option key={`${s.id}:closed`} value={`${s.id}:closed`}>Cuando &quot;{title}&quot; esté cerrado</option>,
            ]
          })}
        </select>
      </Field>
      <p className="text-xs" style={{ color: '#8B8D8F' }}>
        Por ejemplo: mostrá &quot;Dejanos tu mensaje&quot; solo cuando estás cerrado, u ocultá la promo del día solo mientras estás abierto.
      </p>
    </Section>
  )
}

// ─── Link Editor ─────────────────────────────────────────────────
function LinkEditor({ block, lang, limits, onUpdate, onUpdateSeason }: {
  block: LinkBlock; lang: Lang; limits: import('@/types').PlanLimits
  onUpdate: (id: string, d: Partial<LinkBlock['data']>) => void
  onUpdateSeason: (id: string, s: SeasonMode) => void
}) {
  const t = block.data.translations[lang] || block.data.translations['es'] || { title: '', description: '' }
  const setT = (key: string, val: string) => onUpdate(block.id, {
    translations: { ...block.data.translations, [lang]: { ...t, [key]: val } }
  })
  return (
    <div className="space-y-5">
      <Section label="Textos">
        <Field label="Título">
          <Input value={t.title} onChange={v => setT('title', v)} />
        </Field>
        <Field label="Descripción">
          <Input value={t.description} onChange={v => setT('description', v)} placeholder="Opcional" />
        </Field>
      </Section>
      <Section label="Enlace">
        <Field label="URL">
          <Input value={block.data.url} onChange={v => onUpdate(block.id, { url: v })} placeholder="https://" />
        </Field>
        <Toggle label="Abrir en nueva pestaña" value={block.data.openInNewTab}
          onChange={v => onUpdate(block.id, { openInNewTab: v })} />
      </Section>
      <Section label="Icono">
        <Field label="Emoji / icono">
          <Input value={block.data.icon} onChange={v => onUpdate(block.id, { icon: v })} placeholder="🔗" />
        </Field>
        <Field label="Color de fondo">
          <div className="flex flex-wrap gap-2">
            {Object.entries(ICON_BG_PRESETS).map(([key, color]) => (
              <button key={key} onClick={() => onUpdate(block.id, { iconBg: key })} aria-label={`Fondo ${key}`} aria-pressed={block.data.iconBg === key}
                className="w-7 h-7 rounded-lg border-2 transition-all"
                style={{ background: color, borderColor: block.data.iconBg === key ? '#E8150A' : 'transparent' }} />
            ))}
          </div>
        </Field>
      </Section>
      {limits.seasonFilter && <SeasonField value={block.seasonFilter} onChange={v => onUpdateSeason(block.id, v)} />}
    </div>
  )
}

// ─── Featured Editor ─────────────────────────────────────────────
function FeaturedEditor({ block, lang, onUpdate, onUpdateSeason }: {
  block: FeaturedBlock; lang: Lang
  onUpdate: (id: string, d: Partial<FeaturedBlock['data']>) => void
  onUpdateSeason: (id: string, s: SeasonMode) => void
}) {
  const t = block.data.translations[lang] || block.data.translations['es'] || { title: '', description: '' }
  const setT = (key: string, val: string) => onUpdate(block.id, {
    translations: { ...block.data.translations, [lang]: { ...t, [key]: val } }
  })
  const badge = block.data.badge[lang] || ''
  return (
    <div className="space-y-5">
      <Section label="Textos">
        <Field label="Badge">
          <Input value={badge} onChange={v => onUpdate(block.id, { badge: { ...block.data.badge, [lang]: v } })} placeholder="Novedad" />
        </Field>
        <Field label="Título">
          <Input value={t.title} onChange={v => setT('title', v)} />
        </Field>
        <Field label="Descripción">
          <Input value={t.description} onChange={v => setT('description', v)} />
        </Field>
      </Section>
      <Section label="Enlace">
        <Field label="URL"><Input value={block.data.url} onChange={v => onUpdate(block.id, { url: v })} placeholder="https://" /></Field>
      </Section>
      <Section label="Diseño">
        <Field label="Icono"><Input value={block.data.icon} onChange={v => onUpdate(block.id, { icon: v })} placeholder="☀️" /></Field>
        <Field label="Color">
          <div className="flex flex-wrap gap-2">
            {Object.entries(COLOR_SCHEMES).map(([key, scheme]) => (
              <button key={key} onClick={() => onUpdate(block.id, { colorScheme: key })} aria-label={`Color ${key}`} aria-pressed={block.data.colorScheme === key}
                className="w-7 h-7 rounded-lg border-2 transition-all"
                style={{ background: scheme.bg, borderColor: block.data.colorScheme === key ? '#1A1B1C' : 'transparent' }} />
            ))}
          </div>
        </Field>
      </Section>
      <SeasonField value={block.seasonFilter} onChange={v => onUpdateSeason(block.id, v)} />
    </div>
  )
}

// ─── Expandable Editor ───────────────────────────────────────────
function ExpandableEditor({ block, lang, onUpdate, onUpdateSeason }: {
  block: ExpandableBlock; lang: Lang
  onUpdate: (id: string, d: Partial<ExpandableBlock['data']>) => void
  onUpdateSeason: (id: string, s: SeasonMode) => void
}) {
  const t = block.data.translations[lang] || block.data.translations['es'] || { title: '', subtitle: '' }
  const setT = (key: string, val: string) => onUpdate(block.id, {
    translations: { ...block.data.translations, [lang]: { ...t, [key]: val } }
  })
  const children = block.data.children

  function updateChild(childId: string, key: string, val: string) {
    const updated = children.map(c => {
      if (c.id !== childId) return c
      const ct = c.translations[lang] || c.translations['es'] || {}
      return { ...c, translations: { ...c.translations, [lang]: { ...ct, [key]: val } } }
    })
    onUpdate(block.id, { children: updated })
  }
  function updateChildUrl(childId: string, url: string) {
    onUpdate(block.id, { children: children.map(c => c.id === childId ? { ...c, url } : c) })
  }
  function addChild() {
    const translations = Object.fromEntries(
      ALL_LANGS.map(l => [l.code, { label: 'Opción', price: '' }])
    ) as Record<Lang, { label: string; price?: string }>
    onUpdate(block.id, { children: [...children, { id: generateId(), icon: '▸', translations, url: '' }] })
  }
  function removeChild(id: string) {
    onUpdate(block.id, { children: children.filter(c => c.id !== id) })
  }

  return (
    <div className="space-y-5">
      <Section label="Cabecera">
        <Field label="Icono"><Input value={block.data.icon} onChange={v => onUpdate(block.id, { icon: v })} /></Field>
        <Field label="Título"><Input value={t.title} onChange={v => setT('title', v)} /></Field>
        <Field label="Subtítulo"><Input value={t.subtitle} onChange={v => setT('subtitle', v)} /></Field>
      </Section>
      <Section label={`Sub-opciones (${children.length})`}>
        {children.map((child, i) => {
          const ct = child.translations[lang] || child.translations['es'] || { label: '', price: '' }
          return (
            <div key={child.id} className="rounded-xl p-3 mb-2" style={{ background: '#fff', border: '1px solid rgba(26,27,28,0.08)', boxShadow: '0 1px 2px rgba(26,27,28,0.03)' }}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold" style={{ color: '#5A5D60' }}>Opción {i + 1}</span>
                <RemoveButton onClick={() => removeChild(child.id)} />
              </div>
              <Field label="Etiqueta"><Input value={ct.label || ''} onChange={v => updateChild(child.id, 'label', v)} /></Field>
              <Field label="Precio"><Input value={ct.price || ''} onChange={v => updateChild(child.id, 'price', v)} placeholder="desde 50 €" /></Field>
              <Field label="URL"><Input value={child.url} onChange={v => updateChildUrl(child.id, v)} placeholder="https://" /></Field>
            </div>
          )
        })}
        <AddButton onClick={addChild} label="Añadir opción" />
      </Section>
      <SeasonField value={block.seasonFilter} onChange={v => onUpdateSeason(block.id, v)} />
    </div>
  )
}

// ─── Section Label Editor ────────────────────────────────────────
function SectionLabelEditor({ block, lang, onUpdate, onUpdateSeason }: {
  block: SectionLabelBlock; lang: Lang
  onUpdate: (id: string, d: Partial<SectionLabelBlock['data']>) => void
  onUpdateSeason: (id: string, s: SeasonMode) => void
}) {
  const t = block.data.translations[lang] || block.data.translations['es'] || { text: '' }
  return (
    <div className="space-y-5">
      <Section label="Texto">
        <Field label="Etiqueta">
          <Input value={t.text} onChange={v => onUpdate(block.id, {
            translations: { ...block.data.translations, [lang]: { text: v } }
          })} placeholder="SECCIÓN" />
        </Field>
      </Section>
      <SeasonField value={block.seasonFilter} onChange={v => onUpdateSeason(block.id, v)} />
    </div>
  )
}

// ─── Text Editor ─────────────────────────────────────────────────
function TextEditor({ block, lang, onUpdate }: { block: TextBlock; lang: Lang; onUpdate: (id: string, d: Partial<TextBlock['data']>) => void }) {
  const t = block.data.translations[lang] || block.data.translations['es'] || { content: '' }
  return (
    <div className="space-y-5">
      <Section label="Contenido">
        <Field label="Texto">
          <textarea value={t.content} rows={5}
            onChange={e => onUpdate(block.id, { translations: { ...block.data.translations, [lang]: { content: e.target.value } } })}
            className="w-full px-3 py-2 rounded-xl text-sm resize-none outline-none"
            style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.12)', color: '#1A1B1C', fontFamily: 'inherit' }} />
        </Field>
        <Field label="Alineación">
          <div className="flex gap-1">
            {(['left', 'center', 'right'] as const).map(a => (
              <button key={a} onClick={() => onUpdate(block.id, { align: a })}
                className="flex-1 py-2.5 text-xs rounded-lg font-semibold transition-colors"
                style={{ background: block.data.align === a ? '#E8150A' : '#fff', color: block.data.align === a ? '#fff' : '#5A5D60', border: '1.5px solid rgba(26,27,28,0.12)' }}>
                {a === 'left' ? '⬅' : a === 'center' ? '↔' : '➡'}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Tamaño">
          <div className="flex gap-1">
            {(['sm', 'md', 'lg'] as const).map(s => (
              <button key={s} onClick={() => onUpdate(block.id, { size: s })}
                className="flex-1 py-2.5 text-xs rounded-lg font-semibold transition-colors"
                style={{ background: block.data.size === s ? '#E8150A' : '#fff', color: block.data.size === s ? '#fff' : '#5A5D60', border: '1.5px solid rgba(26,27,28,0.12)' }}>
                {s.toUpperCase()}
              </button>
            ))}
          </div>
        </Field>
      </Section>
    </div>
  )
}

// ─── Contact Card Editor ─────────────────────────────────────────
function ContactCardEditor({ block, onUpdate }: { block: ContactCardBlock; onUpdate: (id: string, d: Partial<ContactCardBlock['data']>) => void }) {
  const d = block.data
  return (
    <div className="space-y-5">
      <Section label="Datos de contacto">
        <Field label="WhatsApp"><Input value={d.whatsapp || ''} onChange={v => onUpdate(block.id, { whatsapp: v })} placeholder="+34 600 000 000" /></Field>
        {d.whatsapp && (
          <Field label="Mensaje predefinido de WhatsApp">
            <Input value={d.whatsappMessage || ''} onChange={v => onUpdate(block.id, { whatsappMessage: v })} placeholder="Hola, quería consultar por..." />
          </Field>
        )}
        <Field label="Email"><Input value={d.email || ''} onChange={v => onUpdate(block.id, { email: v })} placeholder="hola@negocio.com" /></Field>
        <Field label="Teléfono"><Input value={d.phone || ''} onChange={v => onUpdate(block.id, { phone: v })} placeholder="+34 600 000 000" /></Field>
        <Field label="Dirección"><Input value={d.address || ''} onChange={v => onUpdate(block.id, { address: v })} placeholder="Calle, Ciudad" /></Field>
        <Field label="URL Mapa"><Input value={d.mapUrl || ''} onChange={v => onUpdate(block.id, { mapUrl: v })} placeholder="https://maps.google.com/..." /></Field>
      </Section>
    </div>
  )
}

// ─── Social Grid Editor ──────────────────────────────────────────
const PLATFORMS = ['instagram', 'facebook', 'tiktok', 'youtube', 'twitter', 'linkedin', 'whatsapp'] as const

function SocialGridEditor({ block, onUpdate }: { block: SocialGridBlock; onUpdate: (id: string, d: Partial<SocialGridBlock['data']>) => void }) {
  const items = block.data.items
  function updateItem(id: string, key: string, val: string) {
    onUpdate(block.id, { items: items.map(i => i.id === id ? { ...i, [key]: val } : i) })
  }
  function addItem() {
    onUpdate(block.id, { items: [...items, { id: generateId(), platform: 'instagram', url: 'https://instagram.com/', label: 'Instagram' }] })
  }
  function removeItem(id: string) {
    onUpdate(block.id, { items: items.filter(i => i.id !== id) })
  }
  return (
    <div className="space-y-3">
      {items.map(item => (
        <div key={item.id} className="rounded-xl p-3" style={{ background: '#fff', border: '1px solid rgba(26,27,28,0.08)', boxShadow: '0 1px 2px rgba(26,27,28,0.03)' }}>
          <div className="flex justify-between mb-2">
            <span className="text-xs font-semibold" style={{ color: '#5A5D60' }}>{item.platform}</span>
            <RemoveButton onClick={() => removeItem(item.id)} />
          </div>
          <Field label="Red">
            <select value={item.platform} onChange={e => updateItem(item.id, 'platform', e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-sm outline-none"
              style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.09)', color: '#1A1B1C', fontFamily: 'inherit' }}>
              {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </Field>
          <Field label="URL"><Input value={item.url} onChange={v => updateItem(item.id, 'url', v)} /></Field>
          <Field label="Etiqueta"><Input value={item.label} onChange={v => updateItem(item.id, 'label', v)} /></Field>
        </div>
      ))}
      <AddButton onClick={addItem} label="Añadir red social" />
    </div>
  )
}

// ─── Divider Editor ──────────────────────────────────────────────
function DividerEditor({ block, onUpdate }: { block: DividerBlock; onUpdate: (id: string, d: Partial<DividerBlock['data']>) => void }) {
  return (
    <div className="space-y-5">
      <Section label="Estilo">
        <Field label="Tipo">
          <div className="flex gap-1">
            {(['line', 'space'] as const).map(s => (
              <button key={s} onClick={() => onUpdate(block.id, { style: s })}
                className="flex-1 py-2.5 text-xs rounded-lg font-semibold transition-colors"
                style={{ background: block.data.style === s ? '#E8150A' : '#fff', color: block.data.style === s ? '#fff' : '#5A5D60', border: '1.5px solid rgba(26,27,28,0.12)' }}>
                {s === 'line' ? 'Línea' : 'Espacio'}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Espaciado">
          <div className="flex gap-1">
            {(['sm', 'md', 'lg'] as const).map(s => (
              <button key={s} onClick={() => onUpdate(block.id, { spacing: s })}
                className="flex-1 py-2.5 text-xs rounded-lg font-semibold transition-colors"
                style={{ background: block.data.spacing === s ? '#E8150A' : '#fff', color: block.data.spacing === s ? '#fff' : '#5A5D60', border: '1.5px solid rgba(26,27,28,0.12)' }}>
                {s.toUpperCase()}
              </button>
            ))}
          </div>
        </Field>
      </Section>
    </div>
  )
}

// ─── Image Banner Editor ─────────────────────────────────────────
function ImageBannerEditor({ block, onUpdate }: { block: ImageBannerBlock; onUpdate: (id: string, d: Partial<ImageBannerBlock['data']>) => void }) {
  return (
    <div className="space-y-5">
      <Section label="Imagen">
        <Field label="Subir desde tu dispositivo">
          <ImageUploadButton onUploaded={url => onUpdate(block.id, { imageUrl: url })} />
        </Field>
        <Field label="…o pegar una URL">
          <Input value={block.data.imageUrl} onChange={v => onUpdate(block.id, { imageUrl: v })} placeholder="https://..." />
        </Field>
        <Field label="Texto alternativo">
          <Input value={block.data.altText} onChange={v => onUpdate(block.id, { altText: v })} placeholder="Descripción para accesibilidad" />
        </Field>
        <Field label="Enlace (opcional)">
          <Input value={block.data.url || ''} onChange={v => onUpdate(block.id, { url: v })} placeholder="https://" />
        </Field>
      </Section>
      <Section label="Proporción">
        <div className="flex gap-1">
          {(['16:9', '4:3', '1:1', '3:1'] as const).map(r => (
            <button key={r} onClick={() => onUpdate(block.id, { aspectRatio: r })}
              className="flex-1 py-2.5 text-xs rounded-lg font-semibold transition-colors"
              style={{ background: block.data.aspectRatio === r ? '#E8150A' : '#fff', color: block.data.aspectRatio === r ? '#fff' : '#5A5D60', border: '1.5px solid rgba(26,27,28,0.12)' }}>
              {r}
            </button>
          ))}
        </div>
      </Section>
    </div>
  )
}

// ─── Video Embed Editor ──────────────────────────────────────────
function VideoEmbedEditor({ block, onUpdate }: { block: VideoEmbedBlock; onUpdate: (id: string, d: Partial<VideoEmbedBlock['data']>) => void }) {
  return (
    <div className="space-y-5">
      <Section label="Video">
        <Field label="URL de YouTube, Vimeo o archivo .mp4">
          <Input value={block.data.url} onChange={v => onUpdate(block.id, { url: v })} placeholder="https://youtube.com/watch?v=..." />
        </Field>
        <Field label="Leyenda (opcional)">
          <Input value={block.data.caption || ''} onChange={v => onUpdate(block.id, { caption: v })} placeholder="Un video corto de presentación" />
        </Field>
      </Section>
      <Section label="Proporción">
        <div className="flex gap-1">
          {([
            { v: '16:9' as const, label: '16:9 horizontal' },
            { v: '9:16' as const, label: '9:16 vertical' },
            { v: '1:1' as const, label: '1:1 cuadrado' },
          ]).map(r => (
            <button key={r.v} onClick={() => onUpdate(block.id, { aspectRatio: r.v })}
              className="flex-1 py-2.5 text-xs rounded-lg font-semibold transition-colors"
              style={{ background: block.data.aspectRatio === r.v ? '#E8150A' : '#fff', color: block.data.aspectRatio === r.v ? '#fff' : '#5A5D60', border: '1.5px solid rgba(26,27,28,0.12)' }}>
              {r.v}
            </button>
          ))}
        </div>
      </Section>
    </div>
  )
}

// ─── Email Capture Editor ────────────────────────────────────────
function EmailCaptureEditor({ block, lang, onUpdate }: {
  block: EmailCaptureBlock; lang: Lang
  onUpdate: (id: string, d: Partial<EmailCaptureBlock['data']>) => void
}) {
  const t = block.data.translations[lang] || block.data.translations['es'] || { headline: '', description: '', buttonLabel: '' }
  const setT = (key: string, val: string) => onUpdate(block.id, {
    translations: { ...block.data.translations, [lang]: { ...t, [key]: val } }
  })
  return (
    <div className="space-y-5">
      <Section label="Textos">
        <Field label="Título"><Input value={t.headline} onChange={v => setT('headline', v)} placeholder="Sumate a la lista" /></Field>
        <Field label="Descripción"><Input value={t.description} onChange={v => setT('description', v)} placeholder="Opcional" /></Field>
        <Field label="Texto del botón"><Input value={t.buttonLabel} onChange={v => setT('buttonLabel', v)} placeholder="Enviar" /></Field>
      </Section>
      <p className="text-xs" style={{ color: '#6B6E71' }}>Los emails capturados se descargan en CSV desde el dashboard de cada página.</p>
    </div>
  )
}

// ─── Menu / Carta Editor ────────────────────────────────────────────
function MenuEditor({ block, lang, onUpdate }: {
  block: MenuBlock; lang: Lang
  onUpdate: (id: string, d: Partial<MenuBlock['data']>) => void
}) {
  const t = block.data.translations[lang] || block.data.translations['es'] || { title: '', description: '' }
  const setT = (key: string, val: string) => onUpdate(block.id, {
    translations: { ...block.data.translations, [lang]: { ...t, [key]: val } }
  })
  const sections = block.data.sections

  function updateSectionName(sectionId: string, val: string) {
    onUpdate(block.id, {
      sections: sections.map(s => s.id === sectionId
        ? { ...s, translations: { ...s.translations, [lang]: { name: val } } }
        : s)
    })
  }
  function addSection() {
    const translations = Object.fromEntries(ALL_LANGS.map(l => [l.code, { name: '' }])) as Record<Lang, { name: string }>
    onUpdate(block.id, { sections: [...sections, { id: generateId(), translations, items: [] }] })
  }
  function removeSection(sectionId: string) {
    onUpdate(block.id, { sections: sections.filter(s => s.id !== sectionId) })
  }
  function updateItem(sectionId: string, itemId: string, key: string, val: string) {
    onUpdate(block.id, {
      sections: sections.map(s => {
        if (s.id !== sectionId) return s
        return {
          ...s,
          items: s.items.map(it => {
            if (it.id !== itemId) return it
            if (key === 'price') return { ...it, price: val }
            const itT = it.translations[lang] || it.translations['es'] || { name: '', description: '' }
            return { ...it, translations: { ...it.translations, [lang]: { ...itT, [key]: val } } }
          }),
        }
      })
    })
  }
  function addItem(sectionId: string) {
    const translations = Object.fromEntries(ALL_LANGS.map(l => [l.code, { name: '', description: '' }])) as Record<Lang, { name: string; description?: string }>
    onUpdate(block.id, {
      sections: sections.map(s => s.id === sectionId
        ? { ...s, items: [...s.items, { id: generateId(), translations, price: '' }] }
        : s)
    })
  }
  function removeItem(sectionId: string, itemId: string) {
    onUpdate(block.id, {
      sections: sections.map(s => s.id === sectionId ? { ...s, items: s.items.filter(it => it.id !== itemId) } : s)
    })
  }

  return (
    <div className="space-y-5">
      <Section label="Cabecera">
        <Field label="Título"><Input value={t.title} onChange={v => setT('title', v)} placeholder="Nuestra carta" /></Field>
        <Field label="Descripción (opcional)"><Input value={t.description} onChange={v => setT('description', v)} /></Field>
      </Section>
      <Section label={`Categorías (${sections.length})`}>
        {sections.map((section, si) => {
          const st = section.translations[lang] || section.translations['es'] || { name: '' }
          return (
            <div key={section.id} className="rounded-xl p-3 mb-2" style={{ background: '#fff', border: '1px solid rgba(26,27,28,0.08)', boxShadow: '0 1px 2px rgba(26,27,28,0.03)' }}>
              <div className="flex items-center justify-between mb-2.5">
                <span className="flex items-center gap-2 text-xs font-semibold" style={{ color: '#5A5D60' }}>
                  <span className="flex items-center justify-center rounded-full flex-shrink-0 text-[10px] font-bold"
                    style={{ width: 18, height: 18, background: '#FEF0EF', color: '#C8110A' }}>{si + 1}</span>
                  Categoría
                </span>
                <RemoveButton onClick={() => removeSection(section.id)} />
              </div>
              <Field label="Nombre de la categoría">
                <Input value={st.name} onChange={v => updateSectionName(section.id, v)} placeholder="Entradas, Platos principales..." />
              </Field>
              <div className="mt-2.5 space-y-2">
                {section.items.map((item, ii) => {
                  const it = item.translations[lang] || item.translations['es'] || { name: '', description: '' }
                  return (
                    <div key={item.id} className="rounded-lg p-2.5" style={{ background: '#FAFAFA', border: '1px solid rgba(26,27,28,0.07)' }}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] font-semibold" style={{ color: '#6B6E71' }}>Producto {ii + 1}</span>
                        <RemoveButton onClick={() => removeItem(section.id, item.id)} />
                      </div>
                      <Field label="Nombre"><Input value={it.name} onChange={v => updateItem(section.id, item.id, 'name', v)} /></Field>
                      <Field label="Descripción (opcional)"><Input value={it.description || ''} onChange={v => updateItem(section.id, item.id, 'description', v)} /></Field>
                      <Field label="Precio"><Input value={item.price} onChange={v => updateItem(section.id, item.id, 'price', v)} placeholder="$8.500" /></Field>
                    </div>
                  )
                })}
                <AddButton onClick={() => addItem(section.id)} label="Añadir producto" dashed />
              </div>
            </div>
          )
        })}
        <AddButton onClick={addSection} label="Añadir categoría" />
      </Section>
      <Section label="PDF (opcional)">
        <Field label="Link a un PDF con la carta completa">
          <Input value={block.data.pdfUrl || ''} onChange={v => onUpdate(block.id, { pdfUrl: v })} placeholder="https://..." />
        </Field>
        <p className="text-xs mt-1" style={{ color: '#6B6E71' }}>
          Se muestra como un link &quot;Ver carta completa&quot; debajo de las categorías -- útil si además tenés un PDF ya diseñado.
        </p>
      </Section>
    </div>
  )
}

// ─── Appointment request (solicitud de citas, fase 1) ─────────────
const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

function AppointmentEditor({ block, lang, onUpdate }: {
  block: AppointmentRequestBlock; lang: Lang
  onUpdate: (id: string, d: Partial<AppointmentRequestBlock['data']>) => void
}) {
  const d = block.data
  const t = d.translations[lang] || d.translations['es'] || { title: '', description: '' }
  const setT = (key: string, val: string) => onUpdate(block.id, { translations: { ...d.translations, [lang]: { ...t, [key]: val } } })
  const blankLangs = <T,>(v: T) => Object.fromEntries(ALL_LANGS.map(l => [l.code, v])) as Record<Lang, T>
  const intOr = (v: string, min: number, max: number, fallback: number) => {
    const n = parseInt(v, 10)
    return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : fallback
  }
  const patchService = (id: string, fn: (s: AppointmentRequestBlock['data']['services'][number]) => AppointmentRequestBlock['data']['services'][number]) =>
    onUpdate(block.id, { services: d.services.map(s => s.id === id ? fn(s) : s) })
  const patchDay = (day: number, patch: Partial<AppointmentRequestBlock['data']['schedule'][number]>) =>
    onUpdate(block.id, { schedule: d.schedule.map(x => x.day === day ? { ...x, ...patch } : x) })

  return (
    <div className="space-y-5">
      <Section label="Tu agenda">
        <Field label="Título"><Input value={t.title} onChange={v => setT('title', v)} placeholder="Reservá tu turno" /></Field>
        <Field label="Descripción"><Input value={t.description} onChange={v => setT('description', v)} placeholder="Elegí servicio, día y horario" /></Field>
        <Field label="WhatsApp para las solicitudes (opcional)">
          <Input value={d.whatsapp} onChange={v => onUpdate(block.id, { whatsapp: v })} placeholder="+54 9 11 2345 6789" />
          <p className="text-xs mt-1" style={{ color: '#6B6E71' }}>Si lo dejas vacío se usa el WhatsApp del negocio (Diseño y ajustes → Cabecera). Es una solicitud: tú confirmas la disponibilidad por chat.</p>
        </Field>
        <Field label="Zona horaria">
          <Input value={d.timezone} onChange={v => onUpdate(block.id, { timezone: v })} placeholder="America/Argentina/Buenos_Aires" />
        </Field>
      </Section>

      <Section label={`Servicios (${d.services.length})`}>
        {d.services.map((svc, i) => {
          const st = svc.translations[lang] || svc.translations['es'] || { name: '', description: '' }
          return (
            <div key={svc.id} className="rounded-xl p-3 mb-2" style={{ background: '#fff', border: '1px solid rgba(26,27,28,0.08)' }}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold" style={{ color: '#5A5D60' }}>Servicio {i + 1}</span>
                {d.services.length > 1 && <RemoveButton onClick={() => onUpdate(block.id, { services: d.services.filter(s => s.id !== svc.id) })} />}
              </div>
              <div className="space-y-2">
                <Field label="Nombre"><Input value={st.name} placeholder="Corte, Consulta, Clase de yoga..."
                  onChange={v => patchService(svc.id, s => ({ ...s, translations: { ...s.translations, [lang]: { ...st, name: v } } }))} /></Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Duración (min)"><Input value={String(svc.durationMin)} onChange={v => patchService(svc.id, s => ({ ...s, durationMin: intOr(v, 5, 480, s.durationMin) }))} /></Field>
                  <Field label={`Precio (${d.currency})`}><Input value={svc.price ? String(svc.price) : ''} placeholder="Opcional"
                    onChange={v => patchService(svc.id, s => ({ ...s, price: Math.max(Number(v.replace(',', '.')) || 0, 0) || undefined }))} /></Field>
                </div>
              </div>
            </div>
          )
        })}
        <AddButton dashed label="Añadir servicio" onClick={() => onUpdate(block.id, {
          services: [...d.services, { id: generateId(), translations: blankLangs({ name: '', description: '' }), durationMin: 60 }],
        })} />
      </Section>

      <Section label="Días y horarios de atención">
        <div className="space-y-2">
          {[1, 2, 3, 4, 5, 6, 0].map(day => {
            const row = d.schedule.find(x => x.day === day) ?? { day, closed: true, open: '09:00', close: '18:00' }
            return (
              <div key={day} className="flex items-center gap-2">
                <label className="flex items-center gap-2 w-[104px] flex-shrink-0 text-[13px]" style={{ color: '#1A1B1C' }}>
                  <input type="checkbox" checked={!row.closed}
                    onChange={e => d.schedule.some(x => x.day === day)
                      ? patchDay(day, { closed: !e.target.checked })
                      : onUpdate(block.id, { schedule: [...d.schedule, { ...row, closed: !e.target.checked }] })} />
                  {DAY_NAMES[day]}
                </label>
                {row.closed
                  ? <span className="text-xs" style={{ color: '#6B6E71' }}>No atiende</span>
                  : <div className="flex items-center gap-1.5">
                      <input type="time" value={row.open} onChange={e => patchDay(day, { open: e.target.value })} className="px-2 py-1.5 rounded-lg text-sm" style={{ border: '1.5px solid rgba(26,27,28,0.12)' }} />
                      <span className="text-xs" style={{ color: '#6B6E71' }}>a</span>
                      <input type="time" value={row.close} onChange={e => patchDay(day, { close: e.target.value })} className="px-2 py-1.5 rounded-lg text-sm" style={{ border: '1.5px solid rgba(26,27,28,0.12)' }} />
                    </div>}
              </div>
            )
          })}
        </div>
      </Section>

      <Section label="Reglas">
        <Field label="Cada cuántos minutos ofrecer un turno">
          <select value={d.slotMinutes} onChange={e => onUpdate(block.id, { slotMinutes: Number(e.target.value) })}
            className="w-full px-3 py-2 rounded-xl text-sm outline-none" style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.12)', fontFamily: 'inherit' }}>
            {[15, 20, 30, 45, 60, 90, 120].map(m => <option key={m} value={m}>{m} minutos</option>)}
          </select>
        </Field>
        <Field label="Hasta cuántos días adelante se puede reservar">
          <Input value={String(d.daysAhead)} onChange={v => onUpdate(block.id, { daysAhead: intOr(v, 1, 60, d.daysAhead) })} />
        </Field>
        <Field label="Aviso mínimo (horas)">
          <Input value={String(d.minNoticeHours)} onChange={v => onUpdate(block.id, { minNoticeHours: intOr(v, 0, 168, d.minNoticeHours) })} />
        </Field>
      </Section>
    </div>
  )
}

// ─── vCard / Map / FAQ ───────────────────────────────────────────
function VCardEditor({ block, lang, onUpdate }: { block: VCardBlock; lang: Lang; onUpdate: (id: string, d: Partial<VCardBlock['data']>) => void }) {
  const d = block.data
  const label = d.translations[lang]?.label ?? ''
  const set = (k: keyof VCardBlock['data'], v: string) => onUpdate(block.id, { [k]: v } as Partial<VCardBlock['data']>)
  return (
    <div className="space-y-5">
      <Section label="Botón">
        <Field label="Texto del botón"><Input value={label} onChange={v => onUpdate(block.id, { translations: { ...d.translations, [lang]: { label: v } } })} placeholder="Guardar en mis contactos" /></Field>
        <p className="text-xs" style={{ color: '#6B6E71' }}>Descarga una tarjeta de contacto (.vcf) que se abre directamente en la agenda del teléfono.</p>
      </Section>
      <Section label="Datos de la tarjeta (opcional)">
        <p className="text-xs -mt-1" style={{ color: '#6B6E71' }}>Si lo dejas vacío usamos el nombre de tu página y los datos de tu bloque de contacto.</p>
        <Field label="Nombre completo"><Input value={d.fullName} onChange={v => set('fullName', v)} placeholder="Laura Gómez" /></Field>
        <Field label="Cargo o profesión"><Input value={d.jobTitle} onChange={v => set('jobTitle', v)} placeholder="Psicóloga sanitaria" /></Field>
        <Field label="Empresa o consulta"><Input value={d.organization} onChange={v => set('organization', v)} /></Field>
        <Field label="Teléfono"><Input value={d.phone} onChange={v => set('phone', v)} placeholder="+34 600 000 000" /></Field>
        <Field label="Email"><Input value={d.email} onChange={v => set('email', v)} /></Field>
        <Field label="Dirección"><Input value={d.address} onChange={v => set('address', v)} /></Field>
        <Field label="Nota"><Input value={d.note} onChange={v => set('note', v)} /></Field>
      </Section>
    </div>
  )
}

function MapEditor({ block, onUpdate }: { block: MapEmbedBlock; onUpdate: (id: string, d: Partial<MapEmbedBlock['data']>) => void }) {
  const ok = !block.data.query.trim() || !!mapEmbedUrl(block.data.query)
  return (
    <div className="space-y-5">
      <Section label="Ubicación">
        <Field label="Dirección o enlace de Google Maps">
          <Input value={block.data.query} onChange={v => onUpdate(block.id, { query: v })} placeholder="Calle de Alcalá 120, Madrid" />
          {!ok && <p role="alert" className="text-xs mt-1" style={{ color: '#B91C1C' }}>Solo admitimos direcciones o enlaces de Google Maps.</p>}
          <p className="text-xs mt-1.5" style={{ color: '#6B6E71' }}>Escribe tu dirección, o en Google Maps pulsa <b>Compartir → Insertar un mapa</b> y pega el código.</p>
        </Field>
        <Field label="Altura del mapa">
          <select value={block.data.height} onChange={e => onUpdate(block.id, { height: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl text-sm outline-none" style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.12)', fontFamily: 'inherit' }}>
            {[200, 260, 320, 400].map(h => <option key={h} value={h}>{h} px</option>)}
          </select>
        </Field>
      </Section>
    </div>
  )
}

function FaqEditor({ block, lang, onUpdate }: { block: FaqBlock; lang: Lang; onUpdate: (id: string, d: Partial<FaqBlock['data']>) => void }) {
  const count = useEditorStore(s => s.knowledge.filter(k => k.kind === 'faq').length)
  return (
    <div className="space-y-5">
      <Section label="Título">
        <Field label="Título del bloque"><Input value={block.data.translations[lang]?.title ?? ''} onChange={v => onUpdate(block.id, { translations: { ...block.data.translations, [lang]: { title: v } } })} placeholder="Preguntas frecuentes" /></Field>
      </Section>
      <div className="rounded-2xl p-4" style={{ background: '#F6F6F4', border: '1px solid rgba(26,27,28,0.07)' }}>
        <p className="text-[13.5px] font-semibold" style={{ color: '#1A1B1C' }}>{count ? `${count} ${count === 1 ? 'pregunta pública' : 'preguntas públicas'}` : 'Todavía no hay preguntas'}</p>
        <p className="text-xs mt-1" style={{ color: '#5A5D60' }}>Las preguntas se gestionan en tu base de conocimiento y se comparten entre todas tus páginas.</p>
        <a href="/dashboard/knowledge" target="_blank" rel="noopener noreferrer" className="inline-block mt-2.5 text-[13px] font-semibold underline" style={{ color: '#1A1B1C' }}>Gestionar preguntas →</a>
      </div>
    </div>
  )
}

// ─── Order menu (mini tienda / pedidos por WhatsApp) ──────────────
function OrderMenuEditor({ block, lang, onUpdate }: {
  block: OrderMenuBlock; lang: Lang
  onUpdate: (id: string, d: Partial<OrderMenuBlock['data']>) => void
}) {
  const d = block.data
  const t = d.translations[lang] || d.translations['es'] || { title: '', description: '' }
  const setT = (key: string, val: string) => onUpdate(block.id, { translations: { ...d.translations, [lang]: { ...t, [key]: val } } })
  const blankLangs = <T,>(v: T) => Object.fromEntries(ALL_LANGS.map(l => [l.code, v])) as Record<Lang, T>
  const num = (v: string) => Math.max(0, Number(v.replace(',', '.')) || 0)

  function setCategories(categories: OrderMenuBlock['data']['categories']) { onUpdate(block.id, { categories }) }
  function patchItem(catId: string, itemId: string, fn: (it: OrderMenuBlock['data']['categories'][number]['items'][number]) => OrderMenuBlock['data']['categories'][number]['items'][number]) {
    setCategories(d.categories.map(c => c.id !== catId ? c : { ...c, items: c.items.map(i => i.id === itemId ? fn(i) : i) }))
  }

  return (
    <div className="space-y-5">
      <Section label="Tu tienda">
        <Field label="Título"><Input value={t.title} onChange={v => setT('title', v)} placeholder="Hacé tu pedido" /></Field>
        <Field label="Descripción"><Input value={t.description} onChange={v => setT('description', v)} placeholder="Horario de entrega, zona..." /></Field>
        <Field label="WhatsApp para los pedidos (opcional)">
          <Input value={d.whatsapp} onChange={v => onUpdate(block.id, { whatsapp: v })} placeholder="+54 9 11 2345 6789" />
          <p className="text-xs mt-1" style={{ color: '#6B6E71' }}>Si lo dejas vacío se usa el WhatsApp del negocio (Diseño y ajustes → Cabecera). El cliente arma el pedido y se abre un chat con ese número.</p>
        </Field>
        <Field label="Moneda">
          <select value={d.currency} onChange={e => onUpdate(block.id, { currency: e.target.value })}
            className="w-full px-3 py-2 rounded-xl text-sm outline-none"
            style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.12)', color: '#1A1B1C', fontFamily: 'inherit' }}>
            {['ARS', 'MXN', 'CLP', 'COP', 'UYU', 'PEN', 'BRL', 'USD', 'EUR'].map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
      </Section>

      <Section label="Entrega">
        <Toggle label="Envío a domicilio" value={d.delivery} onChange={v => onUpdate(block.id, { delivery: v || !d.pickup ? v : d.delivery, pickup: v ? d.pickup : true })} />
        <Toggle label="Retiro en el local" value={d.pickup} onChange={v => onUpdate(block.id, { pickup: v, delivery: v ? d.delivery : true })} />
        {d.delivery && (
          <Field label="Costo de envío (0 = sin cargo)">
            <Input value={String(d.deliveryFee)} onChange={v => onUpdate(block.id, { deliveryFee: num(v) })} />
          </Field>
        )}
        <Field label="Pedido mínimo (0 = sin mínimo)">
          <Input value={String(d.minOrder)} onChange={v => onUpdate(block.id, { minOrder: num(v) })} />
        </Field>
      </Section>

      <Section label={`Catálogo (${d.categories.reduce((n, c) => n + c.items.length, 0)} productos)`}>
        {d.categories.map((cat, ci) => {
          const ct = cat.translations[lang] || cat.translations['es'] || { name: '' }
          return (
            <div key={cat.id} className="rounded-xl p-3 mb-2" style={{ background: '#fff', border: '1px solid rgba(26,27,28,0.08)' }}>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-semibold" style={{ color: '#5A5D60' }}>Categoría {ci + 1}</span>
                <RemoveButton onClick={() => setCategories(d.categories.filter(c => c.id !== cat.id))} />
              </div>
              <Field label="Nombre">
                <Input value={ct.name} placeholder="Hamburguesas, Bebidas..."
                  onChange={v => setCategories(d.categories.map(c => c.id === cat.id ? { ...c, translations: { ...c.translations, [lang]: { name: v } } } : c))} />
              </Field>
              <div className="mt-2.5 space-y-2">
                {cat.items.map((item, ii) => {
                  const it = item.translations[lang] || item.translations['es'] || { name: '', description: '' }
                  return (
                    <div key={item.id} className="rounded-lg p-2.5" style={{ background: '#FAFAFA', border: '1px solid rgba(26,27,28,0.07)' }}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] font-semibold" style={{ color: '#6B6E71' }}>Producto {ii + 1}</span>
                        <RemoveButton onClick={() => setCategories(d.categories.map(c => c.id === cat.id ? { ...c, items: c.items.filter(i => i.id !== item.id) } : c))} />
                      </div>
                      <div className="space-y-2">
                        <Field label="Nombre"><Input value={it.name} onChange={v => patchItem(cat.id, item.id, i => ({ ...i, translations: { ...i.translations, [lang]: { ...it, name: v } } }))} /></Field>
                        <Field label="Descripción (opcional)"><Input value={it.description || ''} onChange={v => patchItem(cat.id, item.id, i => ({ ...i, translations: { ...i.translations, [lang]: { ...it, description: v } } }))} /></Field>
                        <Field label={`Precio (${d.currency})`}><Input value={String(item.price)} onChange={v => patchItem(cat.id, item.id, i => ({ ...i, price: num(v) }))} /></Field>
                        <Toggle label="Disponible" value={item.available} onChange={v => patchItem(cat.id, item.id, i => ({ ...i, available: v }))} />
                        {item.imageUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.imageUrl} alt="" className="rounded-lg" style={{ width: 56, height: 56, objectFit: 'cover' }} />
                        )}
                        <ImageUploadButton onUploaded={url => patchItem(cat.id, item.id, i => ({ ...i, imageUrl: url }))} />
                      </div>
                    </div>
                  )
                })}
                <AddButton dashed label="Añadir producto" onClick={() => setCategories(d.categories.map(c => c.id === cat.id
                  ? { ...c, items: [...c.items, { id: generateId(), translations: blankLangs({ name: '', description: '' }), price: 0, available: true }] }
                  : c))} />
              </div>
            </div>
          )
        })}
        <AddButton label="Añadir categoría" onClick={() => setCategories([...d.categories, { id: generateId(), translations: blankLangs({ name: '' }), items: [] }])} />
      </Section>
    </div>
  )
}

// ─── Payment Button Editor ────────────────────────────────────────
const MP_CURRENCIES = ['ARS', 'MXN', 'CLP', 'COP', 'PEN', 'UYU', 'BRL']

function PaymentButtonEditor({ block, lang, onUpdate }: {
  block: PaymentButtonBlock; lang: Lang
  onUpdate: (id: string, d: Partial<PaymentButtonBlock['data']>) => void
}) {
  const t = block.data.translations[lang] || block.data.translations['es'] || { title: '', description: '' }
  const setT = (key: string, val: string) => onUpdate(block.id, {
    translations: { ...block.data.translations, [lang]: { ...t, [key]: val } }
  })
  return (
    <div className="space-y-5">
      <Section label="Producto">
        <Field label="Título"><Input value={t.title} onChange={v => setT('title', v)} placeholder="Mi producto" /></Field>
        <Field label="Descripción"><Input value={t.description} onChange={v => setT('description', v)} placeholder="Opcional" /></Field>
      </Section>
      <Section label="Precio">
        <Field label="Monto">
          <input type="number" min="0" step="0.01" value={block.data.price}
            onChange={e => onUpdate(block.id, { price: Number(e.target.value) || 0 })}
            className="w-full px-3 py-2 rounded-xl text-sm outline-none"
            style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.12)', color: '#1A1B1C', fontFamily: 'inherit' }} />
        </Field>
        <Field label="Moneda">
          <select value={block.data.currency} onChange={e => onUpdate(block.id, { currency: e.target.value })}
            className="w-full px-3 py-2 rounded-xl text-sm outline-none"
            style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.12)', color: '#1A1B1C', fontFamily: 'inherit' }}>
            {MP_CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
      </Section>
      <p className="text-xs" style={{ color: '#6B6E71' }}>
        Necesitás conectar tu cuenta de Mercado Pago desde <a href="/dashboard/settings" className="underline">Ajustes</a> para que este bloque cobre de verdad.
      </p>
    </div>
  )
}

// ─── Event Tickets Editor ─────────────────────────────────────────
function EventTicketsEditor({ block, lang, onUpdate }: {
  block: EventTicketsBlock; lang: Lang
  onUpdate: (id: string, d: Partial<EventTicketsBlock['data']>) => void
}) {
  const t = block.data.translations[lang] || block.data.translations['es'] || { title: '', description: '' }
  const setT = (key: string, val: string) => onUpdate(block.id, {
    translations: { ...block.data.translations, [lang]: { ...t, [key]: val } }
  })
  const tiers = block.data.tiers

  function updateTier(id: string, patch: Partial<{ name: string; price: number }>) {
    onUpdate(block.id, { tiers: tiers.map(x => x.id === id ? { ...x, ...patch } : x) })
  }
  function addTier() {
    if (tiers.length >= 3) return
    onUpdate(block.id, { tiers: [...tiers, { id: generateId(), name: `Tipo ${tiers.length + 1}`, price: 0 }] })
  }
  function removeTier(id: string) {
    if (tiers.length <= 1) return
    onUpdate(block.id, { tiers: tiers.filter(x => x.id !== id) })
  }

  return (
    <div className="space-y-5">
      <Section label="Evento">
        <Field label="Título"><Input value={t.title} onChange={v => setT('title', v)} placeholder="Mi evento" /></Field>
        <Field label="Descripción"><Input value={t.description} onChange={v => setT('description', v)} placeholder="Opcional" /></Field>
      </Section>
      <Section label="Moneda">
        <select value={block.data.currency} onChange={e => onUpdate(block.id, { currency: e.target.value })}
          className="w-full px-3 py-2 rounded-xl text-sm outline-none"
          style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.12)', color: '#1A1B1C', fontFamily: 'inherit' }}>
          {MP_CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </Section>
      <Section label={`Tipos de entrada (${tiers.length}/3)`}>
        {tiers.map((tier, i) => (
          <div key={tier.id} className="rounded-xl p-3 mb-2" style={{ background: '#fff', border: '1px solid rgba(26,27,28,0.08)', boxShadow: '0 1px 2px rgba(26,27,28,0.03)' }}>
            <div className="flex items-center justify-between mb-2.5">
              <span className="flex items-center gap-2 text-xs font-semibold" style={{ color: '#5A5D60' }}>
                <span className="flex items-center justify-center rounded-full flex-shrink-0 text-[10px] font-bold"
                  style={{ width: 18, height: 18, background: '#FEF0EF', color: '#C8110A' }}>{i + 1}</span>
                Tipo
              </span>
              {tiers.length > 1 && <RemoveButton onClick={() => removeTier(tier.id)} />}
            </div>
            <Field label="Nombre"><Input value={tier.name} onChange={v => updateTier(tier.id, { name: v })} placeholder="General, VIP..." /></Field>
            <Field label="Precio">
              <input type="number" min="0" step="0.01" value={tier.price}
                onChange={e => updateTier(tier.id, { price: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2 rounded-xl text-sm outline-none"
                style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.09)', color: '#1A1B1C', fontFamily: 'inherit' }} />
            </Field>
          </div>
        ))}
        {tiers.length < 3 && <AddButton onClick={addTier} label="Añadir tipo de entrada" />}
      </Section>
      <p className="text-xs" style={{ color: '#6B6E71' }}>
        Necesitás conectar tu cuenta de Mercado Pago desde <a href="/dashboard/settings" className="underline">Ajustes</a>.
        Cada entrada vendida manda un email con QR de validación, y las podés validar en la puerta desde el ícono 🎫 del dashboard.
      </p>
    </div>
  )
}

// ─── Business Hours Editor ────────────────────────────────────────
const DAY_LABELS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0] // display Mon..Sun

function BusinessHoursEditor({ block, lang, onUpdate }: {
  block: BusinessHoursBlock; lang: Lang
  onUpdate: (id: string, d: Partial<BusinessHoursBlock['data']>) => void
}) {
  const t = block.data.translations[lang] || block.data.translations['es'] || { title: '' }
  const setT = (key: string, val: string) => onUpdate(block.id, {
    translations: { ...block.data.translations, [lang]: { ...t, [key]: val } }
  })

  function updateDay(day: number, patch: Partial<DaySchedule>) {
    onUpdate(block.id, {
      schedule: block.data.schedule.map(s => s.day === day ? { ...s, ...patch } : s),
    })
  }

  return (
    <div className="space-y-5">
      <Section label="Título">
        <Field label="Texto"><Input value={t.title} onChange={v => setT('title', v)} placeholder="Horario de atención" /></Field>
      </Section>
      <Section label="Zona horaria">
        <Input value={block.data.timezone} onChange={v => onUpdate(block.id, { timezone: v })} placeholder="America/Argentina/Buenos_Aires" />
        <p className="text-xs mt-1" style={{ color: '#6B6E71' }}>Nombre de zona horaria IANA (ej. America/Argentina/Buenos_Aires, Europe/Madrid).</p>
      </Section>
      <p className="text-xs rounded-xl p-2.5" style={{ color: '#5A5D60', background: '#F6F6F5' }}>
        💡 Con este bloque en la página, cualquier otro bloque puede configurarse para mostrarse solo cuando estés abierto o cerrado (sección &quot;Visibilidad condicional&quot; en su editor).
      </p>
      <Section label="Horario por día">
        {DAY_ORDER.map(day => {
          const d = block.data.schedule.find(s => s.day === day)
          if (!d) return null
          return (
            <div key={day} className="rounded-xl p-3 mb-2" style={{ background: '#fff', border: '1px solid rgba(26,27,28,0.08)', boxShadow: '0 1px 2px rgba(26,27,28,0.03)' }}>
              <label className="flex items-center justify-between mb-2 cursor-pointer">
                <span className="text-xs font-semibold" style={{ color: '#1A1B1C' }}>{DAY_LABELS[day]}</span>
                <span className="flex items-center gap-1.5 text-xs" style={{ color: '#5A5D60' }}>
                  <input type="checkbox" checked={d.closed} onChange={e => updateDay(day, { closed: e.target.checked })} />
                  Cerrado
                </span>
              </label>
              {!d.closed && (
                <div className="flex items-center gap-2">
                  <input type="time" value={d.open} onChange={e => updateDay(day, { open: e.target.value })}
                    className="flex-1 px-2.5 py-2 rounded-lg text-sm outline-none"
                    style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.09)', color: '#1A1B1C' }} />
                  <span style={{ color: '#6B6E71' }}>—</span>
                  <input type="time" value={d.close} onChange={e => updateDay(day, { close: e.target.value })}
                    className="flex-1 px-2.5 py-2 rounded-lg text-sm outline-none"
                    style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.09)', color: '#1A1B1C' }} />
                </div>
              )}
            </div>
          )
        })}
      </Section>
    </div>
  )
}

// ─── Google Reviews Editor ────────────────────────────────────────
function GoogleReviewsEditor({ block, lang, onUpdate }: {
  block: GoogleReviewsBlock; lang: Lang
  onUpdate: (id: string, d: Partial<GoogleReviewsBlock['data']>) => void
}) {
  const t = block.data.translations[lang] || block.data.translations['es'] || { title: '' }
  const setT = (key: string, val: string) => onUpdate(block.id, {
    translations: { ...block.data.translations, [lang]: { ...t, [key]: val } }
  })
  return (
    <div className="space-y-5">
      <Section label="Título">
        <Field label="Texto"><Input value={t.title} onChange={v => setT('title', v)} placeholder="Nos calificaron en Google" /></Field>
      </Section>
      <Section label="Puntaje">
        <Field label="Estrellas (0-5)">
          <input type="number" min="0" max="5" step="0.1" value={block.data.rating}
            onChange={e => onUpdate(block.id, { rating: Math.min(5, Math.max(0, Number(e.target.value) || 0)) })}
            className="w-full px-3 py-2 rounded-xl text-sm outline-none"
            style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.12)', color: '#1A1B1C', fontFamily: 'inherit' }} />
        </Field>
        <Field label="Cantidad de reseñas">
          <input type="number" min="0" step="1" value={block.data.reviewCount}
            onChange={e => onUpdate(block.id, { reviewCount: Math.max(0, Number(e.target.value) || 0) })}
            className="w-full px-3 py-2 rounded-xl text-sm outline-none"
            style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.12)', color: '#1A1B1C', fontFamily: 'inherit' }} />
        </Field>
      </Section>
      <Section label="Enlaces">
        <Field label="Link a tu ficha de Google Maps">
          <Input value={block.data.mapsUrl || ''} onChange={v => onUpdate(block.id, { mapsUrl: v })} placeholder="https://maps.google.com/?cid=..." />
        </Field>
        <Field label="Place ID (opcional, habilita 'Dejar reseña')">
          <Input value={block.data.placeId || ''} onChange={v => onUpdate(block.id, { placeId: v })} placeholder="ChIJ..." />
        </Field>
      </Section>
      <p className="text-xs" style={{ color: '#6B6E71' }}>
        Google no permite incrustar reseñas reales sin una API paga, así que el puntaje lo cargás vos a mano (actualizalo cada tanto).
        Buscá tu Place ID gratis en el{' '}
        <a href="https://developers.google.com/maps/documentation/places/web-service/place-id" target="_blank" rel="noopener noreferrer" className="underline">Place ID Finder de Google</a>.
      </p>
    </div>
  )
}

// ─── Loyalty Card Editor ─────────────────────────────────────────
function LoyaltyCardEditor({ block, lang, onUpdate }: {
  block: LoyaltyCardBlock; lang: Lang
  onUpdate: (id: string, d: Partial<LoyaltyCardBlock['data']>) => void
}) {
  const t = block.data.translations[lang] || block.data.translations['es'] || { title: '', description: '' }
  const setT = (key: string, val: string) => onUpdate(block.id, {
    translations: { ...block.data.translations, [lang]: { ...t, [key]: val } }
  })
  return (
    <div className="space-y-5">
      <Section label="Textos">
        <Field label="Título">
          <Input value={t.title} onChange={v => setT('title', v)} placeholder="Tarjeta de sellos" />
        </Field>
        <Field label="Descripción">
          <Input value={t.description} onChange={v => setT('description', v)} placeholder="Sumá un sello en cada visita" />
        </Field>
      </Section>
      <Section label="Sellos y premio">
        <Field label="Icono del sello (emoji)">
          <Input value={block.data.stampIcon} onChange={v => onUpdate(block.id, { stampIcon: v })} placeholder="☕" />
        </Field>
        <Field label="Sellos para ganar el premio">
          <input type="number" min="1" step="1" value={block.data.targetStamps}
            onChange={e => onUpdate(block.id, { targetStamps: Math.max(1, Number(e.target.value) || 1) })}
            className="w-full px-3 py-2 rounded-xl text-sm outline-none"
            style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.12)', color: '#1A1B1C', fontFamily: 'inherit' }} />
        </Field>
        <Field label="Premio">
          <Input value={block.data.rewardDescription[lang] || block.data.rewardDescription.es || ''}
            onChange={v => onUpdate(block.id, { rewardDescription: { ...block.data.rewardDescription, [lang]: v } })}
            placeholder="Un producto gratis" />
        </Field>
      </Section>
      <p className="text-xs" style={{ color: '#6B6E71' }}>
        Cada visitante obtiene su propia tarjeta con un código único. Vos le sumás los sellos desde{' '}
        <span className="font-semibold">Dashboard → 🎟️ (esta página)</span> escaneando o tipeando su código.
      </p>
    </div>
  )
}

// ─── Page Settings Editor ────────────────────────────────────────
function PageSettingsEditor({ settings, limits, onUpdate }: {
  settings: PageSettings
  limits: import('@/types').PlanLimits
  onUpdate: (s: Partial<PageSettings>) => void
}) {
  return (
    <div className="space-y-5">
      <Section label="Cabecera de la página">
        <Field label="Frase o descripción corta">
          <Input value={settings.profile?.tagline ?? ''} placeholder="Hamburguesas artesanales · Palermo"
            onChange={v => onUpdate({ profile: { ...settings.profile, tagline: v.slice(0, 160) } })} />
        </Field>
        <Field label="WhatsApp del negocio">
          <Input value={settings.profile?.whatsapp ?? ''} placeholder="+34 600 000 000"
            onChange={v => onUpdate({ profile: { ...settings.profile, whatsapp: v.slice(0, 24) } })} />
          <p className="text-xs mt-1" style={{ color: '#6B6E71' }}>Con código de país. Es el número al que llegan los pedidos y las solicitudes de cita. Se escribe una sola vez; cada bloque puede usar otro si lo necesitas.</p>
        </Field>
        <Field label="Logo o foto">
          {settings.profile?.avatarUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={settings.profile.avatarUrl} alt="" className="rounded-full mb-2" style={{ width: 56, height: 56, objectFit: 'cover' }} />
          )}
          <ImageUploadButton onUploaded={url => onUpdate({ profile: { ...settings.profile, avatarUrl: url } })} />
          {settings.profile?.avatarUrl && (
            <button className="text-xs underline mt-1.5" style={{ color: '#6B6E71' }}
              onClick={() => onUpdate({ profile: { ...settings.profile, avatarUrl: '' } })}>Quitar</button>
          )}
        </Field>
        <Field label="Imagen de portada">
          {settings.profile?.coverUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={settings.profile.coverUrl} alt="" className="rounded-lg mb-2 w-full" style={{ height: 72, objectFit: 'cover' }} />
          )}
          <ImageUploadButton onUploaded={url => onUpdate({ profile: { ...settings.profile, coverUrl: url } })} />
          {settings.profile?.coverUrl && (
            <button className="text-xs underline mt-1.5" style={{ color: '#6B6E71' }}
              onClick={() => onUpdate({ profile: { ...settings.profile, coverUrl: '' } })}>Quitar</button>
          )}
        </Field>
      </Section>

      <Section label="Color principal">
        <div className="flex flex-wrap gap-2">
          {['#E8150A', '#FF8C00', '#185FA5', '#16A34A', '#7C3AED', '#1A1B1C', '#DB2777', '#0891B2'].map(c => (
            <button key={c} onClick={() => onUpdate({ primaryColor: c })} aria-label={`Color principal ${c}`} aria-pressed={settings.primaryColor === c}
              className="w-8 h-8 rounded-lg border-2 transition-all"
              style={{ background: c, borderColor: settings.primaryColor === c ? '#1A1B1C' : 'transparent' }} />
          ))}
        </div>
        <Field label="Color personalizado">
          <input type="color" value={settings.primaryColor}
            onChange={e => onUpdate({ primaryColor: e.target.value })}
            className="w-full h-9 rounded-xl cursor-pointer" style={{ border: '1.5px solid rgba(26,27,28,0.09)' }} />
        </Field>
      </Section>

      <Section label="Idiomas">
        {limits.multiLanguage ? (
          <div className="space-y-1.5">
            <Field label="Idioma por defecto">
              <select value={settings.defaultLang} onChange={e => onUpdate({ defaultLang: e.target.value as Lang })}
                className="w-full px-3 py-2 rounded-xl text-sm outline-none"
                style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.12)', color: '#1A1B1C', fontFamily: 'inherit' }}>
                {ALL_LANGS.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
              </select>
            </Field>
            <p className="text-xs font-semibold mb-1" style={{ color: '#5A5D60' }}>Idiomas activos</p>
            {ALL_LANGS.map(l => (
              <label key={l.code} className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox"
                  checked={settings.enabledLangs.includes(l.code)}
                  onChange={e => {
                    const langs = e.target.checked
                      ? [...settings.enabledLangs, l.code]
                      : settings.enabledLangs.filter(x => x !== l.code)
                    onUpdate({ enabledLangs: langs.length ? langs : [settings.defaultLang] })
                  }} />
                <span className="text-sm" style={{ color: '#1A1B1C' }}>{l.label}</span>
              </label>
            ))}
          </div>
        ) : (
          <ProLock feature="Multiidioma" />
        )}
      </Section>

      <Section label="Temporada">
        {limits.seasonFilter ? (
          <Field label="Modo temporada">
            <select value={settings.seasonMode} onChange={e => onUpdate({ seasonMode: e.target.value as SeasonMode })}
              className="w-full px-3 py-2 rounded-xl text-sm outline-none"
              style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.12)', color: '#1A1B1C', fontFamily: 'inherit' }}>
              <option value="always">Siempre activo</option>
              <option value="winter">❄️ Invierno</option>
              <option value="summer">☀️ Verano</option>
              <option value="off">⏸ Fuera de temporada</option>
            </select>
          </Field>
        ) : (
          <ProLock feature="Filtros de temporada" />
        )}
      </Section>

      <Section label="Integraciones">
        {limits.analytics !== 'basic' ? (
          <div className="space-y-1.5">
            <Field label="Google Analytics 4 — Measurement ID">
              <input type="text" placeholder="G-XXXXXXXXXX" value={settings.pixels?.ga4Id ?? ''}
                onChange={e => onUpdate({ pixels: { ...settings.pixels, ga4Id: e.target.value.trim() } })}
                className="w-full px-3 py-2 rounded-xl text-sm outline-none"
                style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.12)', color: '#1A1B1C', fontFamily: 'inherit' }} />
            </Field>
            <Field label="Meta Pixel — ID">
              <input type="text" placeholder="123456789012345" value={settings.pixels?.metaPixelId ?? ''}
                onChange={e => onUpdate({ pixels: { ...settings.pixels, metaPixelId: e.target.value.trim() } })}
                className="w-full px-3 py-2 rounded-xl text-sm outline-none"
                style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.12)', color: '#1A1B1C', fontFamily: 'inherit' }} />
            </Field>
            <p className="text-xs" style={{ color: '#8B8D8F' }}>
              Para medir visitas y armar públicos de remarketing en Google Ads / Meta Ads. Dejá vacío lo que no uses.
            </p>
          </div>
        ) : (
          <ProLock feature="Google Analytics 4 y Meta Pixel" />
        )}
      </Section>

 <Section label="General">
        <Toggle label="Animaciones al hacer scroll" value={settings.animations !== false}
          onChange={v => onUpdate({ animations: v })} />
        <Toggle label="Mostrar 'Creado con LinkHub'" value={settings.showPoweredBy}
          onChange={v => onUpdate({ showPoweredBy: v })} />
      </Section>
    </div>
  )
}

// ─── SEO Editor ──────────────────────────────────────────────────
function SeoEditor({ seo, slug, suggested, onUpdate }: { seo: PageSettings['seo']; slug: string; suggested: string; onUpdate: (s: Partial<PageSettings['seo']>) => void }) {
  return (
    <div className="space-y-5">
      <Section label="SEO & Metadatos">
        <Field label="Título SEO">
          <Input value={seo.title} onChange={v => onUpdate({ title: v })} placeholder="Nombre de tu negocio" />
          <p className="text-xs mt-1" style={{ color: '#6B6E71' }}>{seo.title.length}/60 caracteres</p>
        </Field>
        <Field label="Descripción">
          <textarea value={seo.description} rows={3}
            onChange={e => onUpdate({ description: e.target.value })}
            placeholder="Breve descripción de tu negocio o página..."
            className="w-full px-3 py-2 rounded-xl text-sm resize-none outline-none"
            style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.12)', color: '#1A1B1C', fontFamily: 'inherit' }} />
          <p className="text-xs mt-1" style={{ color: '#6B6E71' }}>{seo.description.length}/160 caracteres</p>
        </Field>
        <Field label="Tipo de negocio (datos estructurados)">
          <select value={seo.schemaType ?? ''} onChange={e => onUpdate({ schemaType: e.target.value || undefined })} className="w-full px-3 py-2 rounded-xl text-sm outline-none" style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.12)', color: '#1A1B1C', fontFamily: 'inherit' }}>
            <option value="">Automático ({SCHEMA_OPTIONS.find(o => o.value === suggested)?.label ?? suggested})</option>
            {[...new Set(SCHEMA_OPTIONS.map(o => o.group))].map(g => <optgroup key={g} label={g}>{SCHEMA_OPTIONS.filter(o => o.group === g).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</optgroup>)}
          </select>
          <p className="text-xs mt-1" style={{ color: '#6B6E71' }}>Ayuda a Google y a los asistentes de IA a entender qué eres (carta, servicios, horario, reservas…).</p>
        </Field>
        <Toggle label="Ocultar esta página de buscadores y asistentes de IA" value={!!seo.noindex} onChange={v => onUpdate({ noindex: v })} />
        <Field label="Imagen OG (URL)">
          <Input value={seo.ogImage || ''} onChange={v => onUpdate({ ogImage: v || null })} placeholder="https://..." />
        </Field>
      </Section>
      <div className="rounded-xl p-3" style={{ background: '#fff', border: '1px solid rgba(26,27,28,0.08)', boxShadow: '0 1px 2px rgba(26,27,28,0.03)' }}>
        <p className="text-xs font-semibold mb-1" style={{ color: '#5A5D60' }}>Vista previa Google</p>
        <p className="text-sm font-medium" style={{ color: '#1a0dab' }}>{seo.title || 'Título de tu página'}</p>
        <p className="text-xs" style={{ color: '#006621' }}>{displayPageUrl(slug)}</p>
        <p className="text-xs mt-0.5" style={{ color: '#545454' }}>{seo.description || 'Descripción de tu página...'}</p>
      </div>
    </div>
  )
}

// ─── Shared sub-components ───────────────────────────────────────
// Every distinct group of fields (Imagen, Proporción, Visibilidad
// condicional...) gets its own light card instead of just a label and
// vertical spacing -- with a dozen fields stacked in one panel, a caps
// label alone doesn't read as a boundary at a glance; a contained card does.
function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl p-4"
      style={{ background: '#FAFAFA', border: '1px solid rgba(26,27,28,0.07)', boxShadow: '0 1px 2px rgba(26,27,28,0.03), 0 1px 10px rgba(26,27,28,0.03)' }}>
      <p className="text-xs font-bold uppercase tracking-wider mb-3.5 pb-3" style={{ color: '#6B6E71', borderBottom: '1px solid rgba(26,27,28,0.07)' }}>{label}</p>
      <div className="space-y-4">{children}</div>
    </div>
  )
}

// Shared row primitives for the repeated "list of things" pattern (menu
// categories/products, social links, event tiers, business hours...): a
// pill "+ Añadir X" action and a small circular remove button, replacing
// a bare "✕" glyph that read as an unstyled leftover rather than a button.
function AddButton({ label, onClick, dashed }: { label: string; onClick: () => void; dashed?: boolean }) {
  const [hover, setHover] = useState(false)
  return (
    <button onClick={onClick}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      className="w-full flex items-center justify-center gap-1.5 py-2.5 text-[13px] font-semibold rounded-xl transition-all"
      style={dashed
        ? { background: hover ? '#FAFAFA' : '#fff', color: '#5A5D60', border: `1.5px dashed ${hover ? 'rgba(26,27,28,0.35)' : 'rgba(26,27,28,0.22)'}` }
        : { background: hover ? '#FCE0DE' : '#FEF0EF', color: '#C8110A', boxShadow: hover ? '0 3px 10px rgba(232,21,10,0.16)' : 'none' }}>
      <Plus size={15} /> {label}
    </button>
  )
}

function RemoveButton({ onClick, title = 'Eliminar' }: { onClick: () => void; title?: string }) {
  const [hover, setHover] = useState(false)
  return (
    <button onClick={onClick} title={title}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      className="flex items-center justify-center rounded-lg flex-shrink-0 transition-colors"
      style={{ width: 24, height: 24, color: '#C8110A', background: hover ? '#FEF0EF' : 'transparent' }}>
      <X size={13} />
    </button>
  )
}

// The visible label is tied to its control through aria-labelledby (the label is a
// sibling, not a wrapper, so groups of buttons inside a Field keep working).
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  const id = useId()
  const tied = Children.map(children, c => {
    if (!isValidElement(c)) return c
    const el = c as React.ReactElement<Record<string, unknown>>
    const native = typeof el.type === 'string' && ['input', 'select', 'textarea'].includes(el.type)
    return native || el.type === Input ? cloneElement(el, { 'aria-labelledby': id }) : c
  })
  return (
    <div>
      <label id={id} className="text-[13px] font-medium block mb-1.5" style={{ color: '#4A4E52' }}>{label}</label>
      {tied}
    </div>
  )
}

function Input({ value, onChange, placeholder, ...aria }: { value: string; onChange: (v: string) => void; placeholder?: string; 'aria-labelledby'?: string }) {
  return (
    <input type="text" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} aria-labelledby={aria['aria-labelledby']}
      className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none transition-all"
      style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.12)', color: '#1A1B1C', fontFamily: 'inherit' }}
      onFocus={e => (e.target.style.borderColor = '#E8150A')}
      onBlur={e => (e.target.style.borderColor = 'rgba(26,27,28,0.12)')} />
  )
}

function ImageUploadButton({ onUploaded }: { onUploaded: (url: string) => void }) {
  const [uploading, setUploading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // allow picking the same file again after an error
    if (!file || uploading) return
    setUploading(true)
    try {
      const url = await uploadPageImage(file)
      onUploaded(url)
      toast.success('Imagen subida ✓')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo subir la imagen')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div>
      <input ref={inputRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
      <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading}
        className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all"
        style={{ background: '#F6F6F5', border: '1.5px dashed rgba(26,27,28,0.18)', color: uploading ? '#6B6E71' : '#1A1B1C', cursor: uploading ? 'wait' : 'pointer' }}>
        {uploading ? <><Loader2 size={14} className="animate-spin" /> Subiendo...</> : <><Upload size={14} /> Elegir imagen</>}
      </button>
      <p className="text-xs mt-1.5" style={{ color: '#6B6E71' }}>Se optimiza sola al subir — hasta 15 MB, JPG/PNG/WebP.</p>
    </div>
  )
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between cursor-pointer py-0.5">
      <span className="text-sm" style={{ color: '#1A1B1C' }}>{label}</span>
      <div onClick={() => onChange(!value)}
        className="w-10 h-6 rounded-full relative transition-colors flex-shrink-0"
        style={{ background: value ? '#E8150A' : '#E5E7EB' }}>
        <div className="w-5 h-5 bg-white rounded-full absolute top-0.5 transition-all shadow"
          style={{ left: value ? 18 : 2 }} />
      </div>
    </label>
  )
}

function SeasonField({ value, onChange }: { value: SeasonMode; onChange: (v: SeasonMode) => void }) {
  return (
    <Section label="Visibilidad por temporada">
      <Field label="Mostrar en">
        <select value={value} onChange={e => onChange(e.target.value as SeasonMode)}
          className="w-full px-3 py-2 rounded-xl text-sm outline-none"
          style={{ background: '#fff', border: '1.5px solid rgba(26,27,28,0.12)', color: '#1A1B1C', fontFamily: 'inherit' }}>
          <option value="always">Siempre</option>
          <option value="winter">❄️ Solo en invierno</option>
          <option value="summer">☀️ Solo en verano</option>
          <option value="off">⏸ Solo fuera de temporada</option>
        </select>
      </Field>
    </Section>
  )
}

function ProLock({ feature }: { feature: string }) {
  return (
    <div className="rounded-xl p-3 flex items-center gap-3" style={{ background: '#FEF0EF', border: '1px solid #E8150A22' }}>
      <div className="text-xl">🔒</div>
      <div>
        <p className="text-xs font-semibold" style={{ color: '#C8110A' }}>{feature} · Plan Pro</p>
        <a href="/dashboard/upgrade" className="text-xs underline" style={{ color: '#B50F07' }}>Actualizar →</a>
      </div>
    </div>
  )
}
