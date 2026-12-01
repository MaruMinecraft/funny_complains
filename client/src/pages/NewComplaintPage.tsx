import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useCategories } from '../hooks/useCategories'

export default function NewComplaintPage() {
  const categories = useCategories()
  const navigate = useNavigate()
  const [form, setForm] = useState({ title: '', description: '', categoryId: '' })
  const [error, setError] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    try {
      await api('/api/complaints', {
        method: 'POST',
        body: JSON.stringify({ ...form, categoryId: Number(form.categoryId) }),
      })
      navigate('/my')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <form className="panel form narrow" onSubmit={submit}>
      <h2>Новая жалоба</h2>
      <label>Заголовок
        <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required minLength={5} maxLength={100} />
      </label>
      <label>Категория
        <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} required>
          <option value="" disabled>Выберите категорию</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label>Что случилось
        <textarea rows={6} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required minLength={10} maxLength={2000} />
      </label>
      {error && <p className="alert">{error}</p>}
      <button className="btn" type="submit">Зафиксировать безобразие</button>
    </form>
  )
}