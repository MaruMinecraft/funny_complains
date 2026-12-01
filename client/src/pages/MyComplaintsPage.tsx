import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type Meta } from '../api/client'
import ComplaintCard from '../components/ComplaintCard'
import Pagination from '../components/Pagination'
import type { Complaint } from '../types'

export default function MyComplaintsPage() {
  const [items, setItems] = useState<Complaint[]>([])
  const [meta, setMeta] = useState<Meta | null>(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState({ title: '', description: '' })

  const load = useCallback(() => {
    setLoading(true)
    api<Complaint[]>(`/api/complaints/mine?page=${page}&limit=6`)
      .then((r) => { setItems(r.data); setMeta(r.meta ?? null); setError('') })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [page])

  useEffect(load, [load])

  function startEdit(c: Complaint) {
    setEditingId(c.id)
    setForm({ title: c.title, description: c.description })
  }

  async function save(id: number) {
    try {
      await api(`/api/complaints/${id}`, { method: 'PATCH', body: JSON.stringify(form) })
      setEditingId(null)
      load()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function remove(id: number) {
    if (!confirm('Удалить жалобу?')) return
    try {
      await api(`/api/complaints/${id}`, { method: 'DELETE' })
      if (items.length === 1 && page > 1) setPage(page - 1)
      else load()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <>
      <section className="hero">
        <h1>Мои дела</h1>
        <p>Менять и удалять жалобы можно, пока бюро не начало их рассматривать.</p>
      </section>

      {error && <p className="alert">{error}</p>}
      {loading && <p className="center">Загрузка…</p>}
      {!loading && items.length === 0 && (
        <p className="center">У вас пока нет жалоб. <Link to="/new">Подать первую</Link></p>
      )}

      <div className="grid">
        {items.map((c) =>
          editingId === c.id ? (
            <div key={c.id} className="card form">
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              <textarea rows={5} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <div className="actions">
                <button className="btn" onClick={() => save(c.id)}>Сохранить</button>
                <button className="btn btn-ghost" onClick={() => setEditingId(null)}>Отмена</button>
              </div>
            </div>
          ) : (
            <ComplaintCard key={c.id} c={c}>
              {c.status === 'NEW' && (
                <div className="actions">
                  <button className="btn btn-ghost" onClick={() => startEdit(c)}>Изменить</button>
                  <button className="btn btn-danger" onClick={() => remove(c.id)}>Удалить</button>
                </div>
              )}
            </ComplaintCard>
          ),
        )}
      </div>
      <Pagination meta={meta} onChange={setPage} />
    </>
  )
}