import { useEffect, useRef, useState } from 'react'

type StatCardProps = {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: number | string
  detail?: string
  trend?: string
  color?: string
  delay?: number
  isCurrency?: boolean
}

export default function StatCard({ icon: Icon, label, value, detail, trend, color = 'bg-brand-50 text-brand-600', delay = 0, isCurrency = false }: StatCardProps) {
  const [display, setDisplay] = useState<number>(0)
  const raf = useRef<number>(0)

  useEffect(() => {
    if (typeof value !== 'number') { setDisplay(0); return }
    const duration = 800
    const start = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration)
      setDisplay(Math.round(value * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [value])

  const formattedValue = typeof value === 'number'
    ? isCurrency
      ? new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(display)
      : display.toLocaleString('fr-FR')
    : value

  return (
    <div className="stat-card min-h-[130px] animate-fade-in" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center justify-between">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
        {trend && <span className="text-[10px] font-semibold text-success-600 bg-success-50 px-2 py-0.5 rounded-full whitespace-nowrap">{trend}</span>}
      </div>
      <p className="text-[11px] text-slate-500 font-medium mt-3 leading-tight uppercase tracking-wide">{label}</p>
      <div className="mt-1 flex items-baseline gap-1 flex-wrap">
        <p className="font-display font-bold text-slate-900 animate-count-up leading-tight" style={{ fontSize: 'clamp(1.15rem, 2.5vw, 1.5rem)' }}>{formattedValue}</p>
        {isCurrency && <span className="text-xs font-semibold text-slate-400">FCFA</span>}
      </div>
      {detail && <p className="text-[10px] text-slate-400 mt-1 truncate">{detail}</p>}
    </div>
  )
}
