import { useEffect, useRef, useState } from 'react'
import { api } from '../api/client'
import { useAsync } from '../components/useAsync'
import { PageHeader } from '../components/ui'
import { toast } from '../store/toast'

const SUGGESTIONS = ['Analyze my spending this month', 'Where am I overspending?', 'Give me budgeting suggestions', 'How much did I spend last month?', 'How can I build an emergency fund?']

/** Tiny safe markdown: **bold** and "- " bullets. No HTML injection (React escapes text). */
function Md({ text }) {
  const inline = (s) => s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : p))
  return <div className="space-y-1">{text.split('\n').map((l, i) => (l.startsWith('- ') ? <p key={i} className="pl-4 -indent-3">• {inline(l.slice(2))}</p> : <p key={i}>{inline(l)}</p>))}</div>
}

function Message({ m }) {
  const [open, setOpen] = useState(false)
  const mine = m.role === 'user'
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm ${mine ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-700'}`}>
        {mine ? m.content : <Md text={m.content} />}
        {!mine && m.meta && (
          <div className="mt-2 border-t border-slate-300/50 pt-1 text-xs text-slate-500 dark:text-slate-300">
            <button className="underline" onClick={() => setOpen(!open)}>{open ? 'Hide' : 'How was this answered?'}</button> · {m.meta.provider}
            {open && (
              <div className="mt-1 space-y-1">
                <p><b>Tools (MCP-style, read-only):</b> {m.meta.tools_used.join(', ')}</p>
                <p><b>RAG:</b> {m.meta.kb_sources.length ? m.meta.kb_sources.join(', ') : 'no KB match'}; {m.meta.user_records_used} of your transactions retrieved</p>
                <ol className="list-decimal pl-4">{m.meta.retrieval_trace.map((t, i) => <li key={i}>{t.replace(/^\d+\.\s*/, '')}</li>)}</ol>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default function Assistant() {
  const [cid, setCid] = useState(null)
  const [msgs, setMsgs] = useState([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const endRef = useRef(null)
  const status = useAsync(() => api.get('/api/ai/status'), [])
  const convs = useAsync(() => api.get('/api/ai/conversations'), [])
  useEffect(() => { endRef.current?.scrollIntoView?.({ behavior: 'smooth' }) }, [msgs, busy])

  const open = async (id) => { setCid(id); setError(''); setMsgs(await api.get(`/api/ai/conversations/${id}/messages`)) }
  const newChat = () => { setCid(null); setMsgs([]); setError('') }
  const send = async (q) => {
    const message = (q ?? text).trim()
    if (!message || busy) return
    setText(''); setError(''); setBusy(true)
    setMsgs((m) => [...m, { id: `tmp${Date.now()}`, role: 'user', content: message }])
    try {
      const r = await api.post('/api/ai/chat', { message, conversation_id: cid })
      setCid(r.conversation_id); setMsgs((m) => [...m, r.reply]); convs.reload()
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  const remove = async (id) => { try { await api.del(`/api/ai/conversations/${id}`); if (id === cid) newChat(); convs.reload() } catch (e) { toast.error(e.message) } }

  const demo = status.data?.mode === 'demo'
  return (
    <>
      <PageHeader title="AI Financial Assistant" subtitle="Ask questions about your own spending - answers use your real transactions, budgets and a finance knowledge base">
        {status.data && <span className={`rounded-full px-3 py-1 text-xs font-semibold ${demo ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>{demo ? 'Demo mode (no API key)' : `Live: ${status.data.provider}`}</span>}
      </PageHeader>
      {status.data?.warning && <div role="alert" className="mb-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">{status.data.warning}</div>}
      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        <aside className="card !p-3">
          <button className="btn-primary mb-3 w-full" onClick={newChat}>+ New chat</button>
          {convs.data?.length === 0 && <p className="text-xs text-slate-500">No conversations yet.</p>}
          <ul className="space-y-1">
            {(convs.data || []).map((c) => (
              <li key={c.id} className={`flex items-center justify-between rounded-lg px-2 py-1.5 text-sm ${c.id === cid ? 'bg-brand-50 dark:bg-slate-700' : ''}`}>
                <button className="truncate text-left" onClick={() => open(c.id)}>{c.title}</button>
                <button aria-label={`Delete ${c.title}`} className="text-slate-400 hover:text-red-600" onClick={() => remove(c.id)}>✕</button>
              </li>
            ))}
          </ul>
        </aside>
        <section className="card flex h-[70vh] flex-col !p-0">
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {msgs.length === 0 && (
              <div className="py-8 text-center"><div className="text-4xl">🤖</div><p className="mt-2 font-semibold">Ask me about your money</p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">{SUGGESTIONS.map((s) => <button key={s} className="btn-ghost !text-xs" onClick={() => send(s)}>{s}</button>)}</div></div>
            )}
            {msgs.map((m) => <Message key={m.id} m={m} />)}
            {busy && <div className="text-sm text-slate-500" role="status">Thinking...</div>}
            {error && <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
            <div ref={endRef} />
          </div>
          <form className="flex gap-2 border-t border-slate-200 p-3 dark:border-slate-700" onSubmit={(e) => { e.preventDefault(); send() }}>
            <input aria-label="Message" className="input" maxLength={2000} placeholder="e.g. Why is my food spending high?" value={text} onChange={(e) => setText(e.target.value)} />
            <button className="btn-primary" disabled={busy || !text.trim()}>Send</button>
          </form>
        </section>
      </div>
    </>
  )
}
