import { useState } from 'react'
import { ChevronDown } from 'lucide-react'

type Tab = { id: string; label: string; icon?: React.ComponentType<{ className?: string }> }

type TabsProps = {
  tabs: Tab[]
  defaultId?: string
  onChange?: (id: string) => void
}

export default function Tabs({ tabs, defaultId, onChange }: TabsProps) {
  const [active, setActive] = useState(defaultId ?? tabs[0]?.id)
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-1.5">
      <div className="flex gap-1 overflow-x-auto">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => { setActive(t.id); onChange?.(t.id) }}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition whitespace-nowrap ${
              active === t.id
                ? 'bg-white text-brand-700 shadow-soft'
                : 'text-slate-500 hover:bg-white/70 hover:text-slate-700'
            }`}
          >
            {t.icon && <t.icon className="w-4 h-4" />}
            {t.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export { type Tab }
