import { useEffect, useState } from 'react'
import { CloudOff, Cloud } from 'lucide-react'
import { isOfflineSimulated, setOfflineSimulated } from '../lib/repository'

export default function OfflineSimulatorToggle() {
  const [on, setOn] = useState(isOfflineSimulated())

  useEffect(() => {
    const id = setInterval(() => setOn(isOfflineSimulated()), 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <button
      onClick={() => setOfflineSimulated(!on)}
      className={`btn-ghost text-xs ${on ? 'text-warning-700' : 'text-slate-400'}`}
      title="Simule une perte de connexion pour tester la sauvegarde locale"
    >
      {on ? <CloudOff className="w-4 h-4" /> : <Cloud className="w-4 h-4" />}
      {on ? 'Hors ligne (simulation activée)' : 'Simuler le mode hors ligne'}
    </button>
  )
}
