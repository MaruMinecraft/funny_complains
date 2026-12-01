import { useEffect, useState, type ChangeEvent } from 'react'
import { api, type Meta } from '../api/client'
import { useCategories } from '../hooks/useCategories'
import ComplaintCard from '../components/ComplaintCard'
import Pagination from '../components/Pagination'
import { STATUS_LABEL, type Complaint } from '../types'

export default function ComplaintsPage() {
  const categories = useCategories()
  const [items, setItems] = useState<Complaint[]>([])
  const [meta, setMeta] = useState<Meta | null>(null)
  const [filters, setFilters] = useState({ search: '', categoryId: '', status: '' })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page), limit: '6' })
    if (filters.search) params.set('search', filters.search)
    if (filters.categoryId) params.set('categoryId', filters.categoryId)
    if (filters.status) params.set('status', filters.status)
    setLoading(true)
    api<Complaint[]>(`/api/complaints?${params}`)
      .then((r) => { setItems(r.data); setMeta(r.meta ?? null); setError('') })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [filters, page])

  const change = (key: keyof typeof filters) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFilters({ ...filters, [key]: e.target.value })
    setPage(1)
  }

  return (
    <>
      <section className="hero">
        <h1>Лента жалоб</h1>
        <p>Здесь рассматривают всё, на что не хватает терпения.</p>
      </section>

      <div className="filters">
        <input placeholder="Поиск по заголовку…" value={filters.search} onChange={change('search')} />
        <select value={filters.categoryId} onChange={change('categoryId')}>
          <option value="">Все категории</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={filters.status} onChange={change('status')}>
          <option value="">Любой статус</option>
          {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {error && <p className="alert">{error}</p>}
      {loading && <p className="center">Загрузка…</p>}
      {!loading && !error && items.length === 0 && <p className="center">Жалоб нет. Подозрительно спокойно.</p>}

      <div className="grid">{items.map((c) => <ComplaintCard key={c.id} c={c} />)}</div>
      <Pagination meta={meta} onChange={setPage} />
    </>
  )
}