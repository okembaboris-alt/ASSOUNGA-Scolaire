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
    <div className="border-b border-slate-200">
      <div className="flex gap-1 overflow-x-auto">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => { setActive(t.id); onChange?.(t.id) }}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition whitespace-nowrap ${
              active === t.id
                ? 'border-brand-500 text-brand-600'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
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
