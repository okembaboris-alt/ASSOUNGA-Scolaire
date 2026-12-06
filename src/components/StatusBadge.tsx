type StatusBadgeProps = {
  status: string
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'brand'
}

const tones: Record<string, string> = {
  success: 'bg-success-100 text-success-700',
  warning: 'bg-warning-100 text-warning-700',
  danger: 'bg-danger-100 text-danger-700',
  info: 'bg-info-100 text-info-700',
  neutral: 'bg-slate-100 text-slate-600',
  brand: 'bg-brand-100 text-brand-700',
}

const labels: Record<string, string> = {
  paid: 'Payé', pending: 'En attente', cancelled: 'Annulé', refunded: 'Remboursé',
  active: 'Actif', inactive: 'Inactif', transferred: 'Transféré', excluded: 'Exclu',
  graduated: 'Diplômé', archived: 'Archivé', expired: 'Expiré',
  approved: 'Approuvé', rejected: 'Rejeté', converted: 'Converti',
  present: 'Présent', absent: 'Absent', late: 'Retard', justified: 'Justifié',
}

export default function StatusBadge({ status, variant }: StatusBadgeProps) {
  const v = variant ?? (
    status === 'paid' || status === 'active' || status === 'present' || status === 'approved' || status === 'converted' ? 'success' :
    status === 'pending' || status === 'late' ? 'warning' :
    status === 'cancelled' || status === 'refunded' || status === 'rejected' || status === 'absent' || status === 'excluded' || status === 'expired' ? 'danger' :
    status === 'justified' || status === 'transferred' || status === 'graduated' ? 'info' :
    'neutral'
  )
  return <span className={`badge ${tones[v]}`}>{labels[status] ?? status}</span>
}
