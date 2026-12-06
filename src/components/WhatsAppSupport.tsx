import { MessageCircle } from 'lucide-react'

const supportNumbers = [
  { label: '+242 064 396 275', href: 'https://wa.me/242064396275' },
  { label: '+242 050 282 178', href: 'https://wa.me/242050282178' },
]

function WhatsAppMark() {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white shadow-sm" aria-hidden="true">
      <MessageCircle className="h-5 w-5 fill-current" strokeWidth={1.8} />
    </span>
  )
}

export default function WhatsAppSupport({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? 'space-y-2' : 'grid gap-3 sm:grid-cols-2'}>
      {supportNumbers.map((number) => (
        <div key={number.href} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
          <WhatsAppMark />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">WhatsApp</p>
            <p className="text-sm font-semibold text-slate-800">{number.label}</p>
          </div>
          <a
            href={number.href}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 rounded-lg bg-[#25D366] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#1fba59]"
          >
            Contacter
          </a>
        </div>
      ))}
    </div>
  )
}
