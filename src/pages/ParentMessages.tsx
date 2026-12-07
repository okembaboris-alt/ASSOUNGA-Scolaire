import { useState, useEffect } from 'react'
import { useAuth } from '../lib/auth'
import { useParentData } from '../lib/parentData'
import { supabase } from '../lib/supabase'
import { Send, MessageSquare, FileText, ChevronDown } from 'lucide-react'
import { formatDateTime } from '../lib/format'

type ParentTemplate = { label: string; subject: string; body: string }

const PARENT_TEMPLATES: ParentTemplate[] = [
  {
    label: 'Justification d\'absence',
    subject: 'Justification d\'absence de mon enfant',
    body: `Bonjour,

Je vous informe que mon enfant sera absent(e) / a été absent(e) pour le motif suivant :

[Indiquez le motif : maladie, rendez-vous médical, événement familial...]

Je vous prie de bien vouloir excuser cette absence. Un justificatif peut être fourni si nécessaire.

Cordialement,
[Votre nom]`,
  },
  {
    label: 'Demande de rendez-vous',
    subject: 'Demande de rendez-vous avec la direction',
    body: `Bonjour,

Je souhaiterais rencontrer la direction concernant mon enfant. Merci de bien vouloir m'indiquer vos disponibilités.

Cordialement,
[Votre nom]`,
  },
  {
    label: 'Demande de rendez-vous avec un enseignant',
    subject: 'Demande de rendez-vous avec l\'enseignant',
    body: `Bonjour,

Je souhaiterais rencontrer l'enseignant de mon enfant pour faire le point sur sa scolarité.

Merci de m'indiquer vos disponibilités.

Cordialement,
[Votre nom]`,
  },
  {
    label: 'Demande de certificat de scolarité',
    subject: 'Demande de certificat de scolarité',
    body: `Bonjour,

Je vous prie de bien vouloir me délivrer un certificat de scolarité pour mon enfant.

Je pourrai venir le récupérer au secrétariat ou le recevoir par voie électronique.

Cordialement,
[Votre nom]`,
  },
  {
    label: 'Signalement — problème de santé',
    subject: 'Information — Problème de santé de mon enfant',
    body: `Bonjour,

Je tiens à vous informer que mon enfant présente un problème de santé nécessitant une attention particulière :

[Décrivez la situation]

Merci d'en informer l'infirmérie et les enseignants concernés.

Cordialement,
[Votre nom]`,
  },
  {
    label: 'Demande d\'autorisation de sortie',
    subject: 'Demande d\'autorisation de sortie anticipée',
    body: `Bonjour,

Je sollicite une autorisation de sortie anticipée pour mon enfant le [date] à [heure] pour le motif suivant :

[Indiquez le motif]

Merci de bien vouloir accorder cette autorisation.

Cordialement,
[Votre nom]`,
  },
  {
    label: 'Remerciements',
    subject: 'Remerciements',
    body: `Bonjour,

Je tiens à vous remercier pour le travail accompli avec mon enfant ce trimestre. Les progrès sont visibles et je vous en suis reconnaissant(e).

Cordialement,
[Votre nom]`,
  },
  {
    label: 'Question sur les résultats',
    subject: 'Question concernant les résultats de mon enfant',
    body: `Bonjour,

J'ai une question concernant les résultats de mon enfant pour le trimestre en cours.

Pourriez-vous m'apporter des précisions sur [précisez votre question] ?

Cordialement,
[Votre nom]`,
  },
]

export default function ParentMessages() {
  const { user, school, profile } = useAuth()
  const { children: kids, selectedChildId } = useParentData()
  const [messages, setMessages] = useState<any[]>([])
  const [members, setMembers] = useState<any[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [form, setForm] = useState({ recipient_id: '', subject: '', body: '' })
  const [sending, setSending] = useState(false)
  const [showCompose, setShowCompose] = useState(false)

  useEffect(() => {
    if (!user || !school) return
    ;(async () => {
      const { data: msgs } = await supabase
        .from('messages')
        .select('*')
        .eq('school_id', school.id)
        .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
        .order('created_at', { ascending: false })
      setMessages(msgs ?? [])

      const { data: mems } = await supabase
        .from('school_members')
        .select('user_id, role')
        .eq('school_id', school.id)
        .neq('user_id', user.id)
      setMembers(mems ?? [])
    })()
  }, [user, school])

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !school || !form.subject || !form.body) return
    setSending(true)
    try {
      await supabase.from('messages').insert({
        school_id: school.id,
        sender_id: user.id,
        recipient_id: form.recipient_id || null,
        subject: form.subject,
        body: form.body,
      })
      setForm({ recipient_id: '', subject: '', body: '' })
      setShowCompose(false)
      const { data: msgs } = await supabase.from('messages').select('*').eq('school_id', school.id).or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`).order('created_at', { ascending: false })
      setMessages(msgs ?? [])
    } finally {
      setSending(false)
    }
  }

  const selectedMsg = messages.find(m => m.id === selected)
  const roleLabels: Record<string, string> = { director: 'Direction', secretary: 'Scolarité', teacher: 'Enseignant', school_admin: 'Administration', accountant: 'Comptabilité', surveillant: 'Surveillant' }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">Messagerie</h1>
          <p className="text-sm text-slate-500">Communiquez avec l'établissement</p>
        </div>
        <button onClick={() => setShowCompose(true)} className="btn-primary text-sm flex items-center gap-2">
          <Send className="w-4 h-4" /> Nouveau message
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Message list */}
        <div className="card overflow-hidden">
          <div className="p-3 border-b border-slate-100">
            <p className="text-sm font-bold text-slate-800">Boîte de réception</p>
          </div>
          {messages.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">
              <MessageSquare className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              Aucun message.
            </div>
          ) : (
            <div className="divide-y divide-slate-50 max-h-[400px] overflow-y-auto">
              {messages.map(m => (
                <button
                  key={m.id}
                  onClick={() => setSelected(m.id)}
                  className={`w-full text-left p-3 hover:bg-slate-50 transition ${selected === m.id ? 'bg-brand-50' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <p className="text-sm font-medium text-slate-800 truncate">{m.subject}</p>
                    {m.recipient_id === user?.id && !m.read_at && <span className="w-2 h-2 rounded-full bg-brand-500 shrink-0" />}
                  </div>
                  <p className="text-xs text-slate-400 truncate">{m.body}</p>
                  <p className="text-[10px] text-slate-300 mt-1">{formatDateTime(m.created_at)}</p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Message detail */}
        <div className="card overflow-hidden">
          {selectedMsg ? (
            <div className="p-4">
              <h2 className="font-bold text-slate-900">{selectedMsg.subject}</h2>
              <p className="text-xs text-slate-400 mt-1">{formatDateTime(selectedMsg.created_at)}</p>
              <div className="mt-4 text-sm text-slate-700 whitespace-pre-wrap">{selectedMsg.body}</div>
            </div>
          ) : (
            <div className="p-8 text-center text-sm text-slate-400">
              Sélectionnez un message pour le lire.
            </div>
          )}
        </div>
      </div>

      {/* Compose modal */}
      {showCompose && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowCompose(false)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 animate-scale-in" onClick={e => e.stopPropagation()}>
            <h2 className="font-display text-lg font-bold text-slate-900 mb-4">Nouveau message</h2>
            <form onSubmit={send} className="space-y-4">
              <ParentTemplatePicker onUse={(tpl) => setForm({ recipient_id: form.recipient_id, subject: tpl.subject, body: tpl.body })} />
              <div>
                <label className="label">Destinataire</label>
                <select className="input" value={form.recipient_id} onChange={e => setForm(f => ({ ...f, recipient_id: e.target.value }))} required>
                  <option value="">Sélectionner...</option>
                  {members.map(m => (
                    <option key={m.user_id} value={m.user_id}>{roleLabels[m.role] ?? m.role}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Sujet</label>
                <input className="input" value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} required />
              </div>
              <div>
                <label className="label">Message</label>
                <textarea className="input min-h-[100px] resize-y" value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} required />
              </div>
              <button type="submit" disabled={sending} className="btn-primary w-full flex items-center justify-center gap-2">
                {sending ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Send className="w-4 h-4" /> Envoyer</>}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function ParentTemplatePicker({ onUse }: { onUse: (tpl: ParentTemplate) => void }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="rounded-lg border border-brand-100 bg-brand-50/30 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-3 py-2.5 text-left"
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-brand-700">
          <FileText className="w-4 h-4" /> Modèles de messages
        </span>
        <ChevronDown className={`w-4 h-4 text-brand-600 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="px-3 pb-3">
          <div className="grid sm:grid-cols-2 gap-2 max-h-[200px] overflow-y-auto">
            {PARENT_TEMPLATES.map(tpl => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => { onUse(tpl); setOpen(false) }}
                className="text-left px-3 py-2 rounded-lg bg-white border border-slate-200 hover:border-brand-300 hover:bg-brand-50 transition group"
              >
                <p className="text-xs font-semibold text-slate-700 group-hover:text-brand-700">{tpl.label}</p>
                <p className="text-[10px] text-slate-400 mt-0.5 truncate">{tpl.subject}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
