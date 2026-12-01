import { useEffect, useState } from 'react'
import { api, type Meta } from '../api/client'
import ComplaintCard from '../components/ComplaintCard'
import Pagination from '../components/Pagination'
import { STATUS_LABEL, type Complaint, type Status } from '../types'

function Controls({ c, onSaved }: { c: Complaint; onSaved: (updated: Complaint) => void }) {
  const [status, setStatus] = useState<Status>(c.status)
  const [answer, setAnswer] = useState(c.answer ?? '')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  async function save() {
    setError('')
    setSaved(false)
    try {
      const r = await api<Complaint>(`/api/admin/complaints/${c.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, answer }),
      })
      onSaved(r.data)
      setSaved(true)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <div className="admin-box form">
      <select value={status} onChange={(e) => setStatus(e.target.value as Status)}>
        {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
      <textarea rows={3} placeholder="Официальное решение бюро…" value={answer} onChange={(e) => setAnswer(e.target.value)} />
      {error && <p className="alert">{error}</p>}
      {saved && <p className="success">Решение сохранено</p>}
      <button className="btn" onClick={save}>Вынести решение</button>
    </div>
  )
}

export default function AdminPage() {
  const [items, setItems] = useState<Complaint[]>([])
  const [meta, setMeta] = useState<Meta | null>(null)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page), limit: '6', order: 'asc' })
    if (status) params.set('status', status)
    api<Complaint[]>(`/api/complaints?${params}`)
      .then((r) => { setItems(r.data); setMeta(r.meta ?? null); setError('') })
      .catch((e) => setError(e.message))
  }, [page, status])

  function replace(updated: Complaint) {
    setItems((list) => list.map((c) => (c.id === updated.id ? updated : c)))
  }

  return (
    <>
      <section className="hero">
        <h1>Кабинет бюро</h1>
        <p>Старые жалобы показаны первыми. Выносите решения с достоинством.</p>
      </section>

      <div className="filters">
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}>
          <option value="">Все статусы</option>
          {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {error && <p className="alert">{error}</p>}
      {items.length === 0 && !error && <p className="center">Дел нет. Можно пить чай.</p>}

      <div className="grid">
        {items.map((c) => (
          <ComplaintCard key={c.id} c={c}>
            <Controls c={c} onSaved={replace} />
          </ComplaintCard>
        ))}
      </div>
      <Pagination meta={meta} onChange={setPage} />
    </>
  )
}