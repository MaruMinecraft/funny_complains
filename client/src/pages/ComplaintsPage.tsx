import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { Complaint, Page } from '../types'

export default function ComplaintsPage() {
  const [items, setItems] = useState<Complaint[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
  api<Page<Complaint>>('/api/complaints')
    .then((data) => setItems(data.items))
    .catch((e) => setError(e.message))
  }, [])

  if (error) return <p>{error}</p>
  return (
    <ul>
      {items.map((c) => <li key={c.id}>{c.title}</li>)}
    </ul>
  )
}