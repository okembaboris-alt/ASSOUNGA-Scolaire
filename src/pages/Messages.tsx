import { useEffect, useState, FormEvent } from 'react'
import { Send, Mail, MailOpen, Plus, X, Loader2, Inbox, Trash2, MessageSquare, FileText, ChevronDown } from 'lucide-react'
import { supabase, School, SchoolMember, Message } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { roleLabels, roleTones } from '../lib/permissions'
import { formatDateTime } from '../lib/format'

type MessageTemplate = {
  category: string
  label: string
  subject: string
  body: string
}

const MESSAGE_TEMPLATES: MessageTemplate[] = [
  {
    category: 'Convocation',
    label: 'Convocation parent — entretien',
    subject: 'Convocation — Entretien concernant votre enfant',
    body: `Bonjour,

Je vous convoque à un entretien concernant la scolarité de votre enfant. Cet échange nous permettra de faire le point sur ses résultats et son comportement en classe.

Merci de bien vouloir vous présenter au bureau de la direction à votre convenance, ou de contacter le secrétariat pour convenir d'un rendez-vous.

Cordialement,
La Direction`,
  },
  {
    category: 'Convocation',
    label: 'Convocation parent — comportement',
    subject: 'Convocation — Comportement de votre enfant',
    body: `Bonjour,

Je suis au regret de vous informer que le comportement de votre enfant à l'école nécessite notre attention. Je vous convoque donc à une rencontre afin d'en discuter et de trouver ensemble les solutions appropriées.

Merci de vous présenter dans les meilleurs délais.

Cordialement,
La Direction`,
  },
  {
    category: 'Rappel',
    label: 'Rappel — Frais de scolarité impayés',
    subject: 'Rappel — Frais de scolarité en attente de paiement',
    body: `Bonjour,

Je me permets de vous rappeler que les frais de scolarité de votre enfant pour le trimestre en cours n'ont pas encore été réglés.

Je vous prie de bien vouloir régulariser cette situation dans les meilleurs délais. En cas de difficulté, n'hésitez pas à contacter le secrétariat pour en discuter.

Cordialement,
La Direction`,
  },
  {
    category: 'Rappel',
    label: 'Rappel — Retards répétés',
    subject: 'Rappel — Retards répétés de votre enfant',
    body: `Bonjour,

Je tiens à vous informer que votre enfant a accumulé plusieurs retards ces dernières semaines. La ponctualité est essentielle pour le bon déroulement de sa scolarité.

Je vous remercie de veiller à ce qu'il/elle arrive à l'heure à l'école chaque matin.

Cordialement,
La Direction`,
  },
  {
    category: 'Rappel',
    label: 'Rappel — Absences non justifiées',
    subject: 'Rappel — Absences non justifiées',
    body: `Bonjour,

Je vous informe que votre enfant a été absent(e) à plusieurs reprises sans justification. Ces absences peuvent nuire à ses résultats scolaires.

Je vous prie de bien vouloir régulariser ces absences en fournissant les justificatifs nécessaires et de veiller à une assiduité régulière.

Cordialement,
La Direction`,
  },
  {
    category: 'Félicitations',
    label: 'Félicitations — bons résultats',
    subject: 'Félicitations — Excellents résultats scolaires',
    body: `Bonjour,

Je tiens à vous féliciter, vous et votre enfant, pour les excellents résultats obtenus ce trimestre. Son travail et sa régularité sont remarquables et méritent d'être soulignés.

Encouragez-le/la à poursuivre dans cette voie.

Cordialement,
La Direction`,
  },
  {
    category: 'Félicitations',
    label: 'Félicitations — amélioration notable',
    subject: 'Félicitations — Progrès remarquables',
    body: `Bonjour,

Je tenais à vous informer que votre enfant a montré une amélioration notable dans ses résultats et son attitude en classe ces dernières semaines. Ces progrès sont très encourageants.

Félicitations et continuez ainsi !

Cordialement,
La Direction`,
  },
  {
    category: 'Avertissement',
    label: 'Avertissement — travail insuffisant',
    subject: 'Avertissement — Travail scolaire insuffisant',
    body: `Bonjour,

Je suis au regret de vous signaler que le travail de votre enfant est devenu insuffisant ces dernières semaines. Les résultats et l'implication en classe sont en baisse.

Je vous invite à un entretien afin de discuter des mesures à prendre pour l'accompagner au mieux.

Cordialement,
La Direction`,
  },
  {
    category: 'Avertissement',
    label: 'Avertissement — indiscipline',
    subject: 'Avertissement — Problème de discipline',
    body: `Bonjour,

Je dois vous faire part d'incidents d'indiscipline répétés concernant votre enfant. Ces comportements perturbent le bon déroulement des cours.

Une rencontre est nécessaire pour aborder cette situation et prendre les mesures qui s'imposent.

Cordialement,
La Direction`,
  },
  {
    category: 'Information',
    label: 'Information — réunion parents-professeurs',
    subject: 'Information — Réunion parents-professeurs',
    body: `Bonjour,

Une réunion parents-professeurs se tiendra prochainement. C'est une occasion importante d'échanger sur la scolarité de votre enfant.

La date et l'heure exactes vous seront communiquées ultérieurement. Votre présence est vivement souhaitée.

Cordialement,
La Direction`,
  },
  {
    category: 'Information',
    label: 'Information — sortie scolaire',
    subject: 'Information — Sortie scolaire organisée',
    body: `Bonjour,

Une sortie scolaire est organisée pour la classe de votre enfant. Cette activité pédagogique s'inscrit dans le programme éducatif.

Un formulaire d'autorisation vous sera remis. Je vous remercie de le retourner dûment signé dans les meilleurs délais.

Cordialement,
La Direction`,
  },
  {
    category: 'Information',
    label: 'Information — changement d\'horaire',
    subject: 'Information — Modification des horaires de cours',
    body: `Bonjour,

Je vous informe qu'une modification des horaires de cours intervient à compter de la semaine prochaine pour la classe de votre enfant.

Merci de bien vouloir en tenir compte pour l'organisation de votre enfant.

Cordialement,
La Direction`,
  },
  {
    category: 'Personnel',
    label: 'Message — annonce générale à l\'équipe',
    subject: 'Annonce — Information à l\'équipe',
    body: `Bonjour à toutes et à tous,

Je vous prie de bien vouloir prendre connaissance des informations suivantes :

[Votre message ici]

Cordialement,
La Direction`,
  },
  {
    category: 'Personnel',
    label: 'Message — demande de réunion équipe',
    subject: 'Réunion équipe pédagogique',
    body: `Bonjour à toutes et à tous,

Une réunion de l'équipe pédagogique est convoquée afin de faire le point sur le déroulement du trimestre.

Merci de confirmer votre présence.

Cordialement,
La Direction`,
  },
]

const TEMPLATE_CATEGORIES = [...new Set(MESSAGE_TEMPLATES.map(t => t.category))]

export default function Messages() {
  const { user, school: authSchool } = useAuth()
  const [school, setSchool] = useState<School | null>(authSchool)
  const [members, setMembers] = useState<SchoolMember[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ recipient_id: '', subject: '', body: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<Message | null>(null)

  const load = async () => {
    if (!user) return
    const s = authSchool ?? (await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()).data as School | null
    setSchool(s)
    if (!s) { setLoading(false); return }
    const [mb, mg] = await Promise.all([
      supabase.from('school_members').select('*').eq('school_id', s.id).order('full_name'),
      supabase.from('messages').select('*').eq('school_id', s.id).order('created_at', { ascending: false }),
    ])
    setMembers(mb.data as SchoolMember[])
    setMessages(mg.data as Message[])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const memberName = (uid: string) => {
    if (uid === user?.id) return 'Moi'
    const m = members.find(x => x.user_id === uid)
    return m?.full_name ?? 'Utilisateur'
  }

  const unread = messages.filter(m => m.recipient_id === user?.id && !m.read_at).length

  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (!school) return
    setSaving(true)
    const { error: insErr } = await supabase.from('messages').insert({
      school_id: school.id,
      sender_id: user!.id,
      recipient_id: form.recipient_id || null,
      subject: form.subject,
      body: form.body,
    })
    if (insErr) { setError(insErr.message); setSaving(false); return }
    setError(''); setSaving(false); setShowForm(false); setForm({ recipient_id: '', subject: '', body: '' }); load()
  }

  const openMessage = async (m: Message) => {
    setSelected(m)
    if (m.recipient_id === user?.id && !m.read_at) {
      const { error: updErr } = await supabase.from('messages').update({ read_at: new Date().toISOString() }).eq('id', m.id)
      if (updErr) { setError(updErr.message); return }
      load()
    }
  }

  const remove = async (m: Message) => {
    if (!confirm('Supprimer ce message ?')) return
    const { error: delErr } = await supabase.from('messages').delete().eq('id', m.id)
    if (delErr) { setError(delErr.message); return }
    setSelected(null); load()
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Messagerie</h1>
          <p className="text-slate-500 text-sm">{unread} non lu(s) · {school.name}</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary"><Plus className="w-4 h-4" /> Nouveau message</button>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="card lg:col-span-1 max-h-[60vh] overflow-y-auto">
          <div className="px-4 py-3 border-b border-slate-100 sticky top-0 bg-white">
            <p className="font-display font-semibold text-slate-800 flex items-center gap-2"><Inbox className="w-5 h-5 text-brand-600" /> Boîte de réception</p>
          </div>
          {messages.length === 0 ? (
            <p className="text-sm text-slate-400 py-10 text-center">Aucun message.</p>
          ) : messages.map(m => {
            const isUnread = m.recipient_id === user?.id && !m.read_at
            const isMe = m.sender_id === user?.id
            return (
              <button key={m.id} onClick={() => openMessage(m)} className={`w-full text-left px-4 py-3 border-b border-slate-50 hover:bg-slate-50 transition ${selected?.id === m.id ? 'bg-brand-50' : ''}`}>
                <div className="flex items-start gap-2">
                  {isUnread ? <Mail className="w-4 h-4 text-brand-600 mt-0.5 flex-shrink-0" /> : <MailOpen className="w-4 h-4 text-slate-300 mt-0.5 flex-shrink-0" />}
                  <div className="min-w-0">
                    <p className={`text-sm ${isUnread ? 'font-semibold text-slate-800' : 'text-slate-600'}`}>{m.subject || '(sans sujet)'}</p>
                    <p className="text-xs text-slate-400 truncate">{isMe ? 'À : ' : 'De : '}{isMe ? (m.recipient_id ? memberName(m.recipient_id) : 'Tous') : memberName(m.sender_id)}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{formatDateTime(m.created_at)}</p>
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        <div className="card p-5 lg:col-span-2 min-h-[40vh]">
          {selected ? (
            <div>
              <div className="flex items-start justify-between pb-4 border-b border-slate-100">
                <div>
                  <h3 className="font-display font-semibold text-slate-800 text-lg">{selected.subject || '(sans sujet)'}</h3>
                  <p className="text-sm text-slate-400 mt-1">De : {memberName(selected.sender_id)} · {formatDateTime(selected.created_at)}</p>
                </div>
                <button onClick={() => remove(selected)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button>
              </div>
              <p className="text-slate-700 whitespace-pre-wrap mt-4 leading-relaxed">{selected.body}</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 py-16">
              <MessageSquare className="w-10 h-10 mb-3 text-slate-300" />
              <p>Sélectionnez un message pour le lire</p>
            </div>
          )}
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-lg">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800 flex items-center gap-2"><Send className="w-5 h-5 text-brand-600" /> Nouveau message</h3>
              {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={send} className="p-5 space-y-4">
              <TemplatePicker onUse={(tpl) => setForm({ ...form, subject: tpl.subject, body: tpl.body })} />
              <div><label className="label">Destinataire</label>
                <select className="input" value={form.recipient_id} onChange={e => setForm({ ...form, recipient_id: e.target.value })}>
                  <option value="">Tous les membres</option>
                  {members.map(m => <option key={m.id} value={m.user_id}>{m.full_name} — {roleLabels[m.role as keyof typeof roleLabels]}</option>)}
                </select>
              </div>
              <div><label className="label">Sujet</label><input className="input" required value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} placeholder="Sujet du message" /></div>
              <div><label className="label">Message</label><textarea className="input min-h-[120px] resize-y" required value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} placeholder="Votre message…" /></div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Annuler</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Envoyer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function TemplatePicker({ onUse }: { onUse: (tpl: MessageTemplate) => void }) {
  const [open, setOpen] = useState(false)
  const [activeCat, setActiveCat] = useState('')

  return (
    <div className="rounded-lg border border-brand-100 bg-brand-50/30 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-3 py-2.5 text-left"
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-brand-700">
          <FileText className="w-4 h-4" /> Modèles de messages préécris
        </span>
        <ChevronDown className={`w-4 h-4 text-brand-600 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="px-3 pb-3 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {TEMPLATE_CATEGORIES.map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCat(activeCat === cat ? '' : cat)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition ${activeCat === cat ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-brand-100'}`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 gap-2 max-h-[200px] overflow-y-auto">
            {MESSAGE_TEMPLATES
              .filter(t => !activeCat || t.category === activeCat)
              .map(tpl => (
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
