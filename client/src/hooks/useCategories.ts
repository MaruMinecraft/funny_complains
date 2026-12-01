import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { Category } from '../types'

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([])
  useEffect(() => {
    api<Category[]>('/api/categories?limit=100').then((r) => setCategories(r.data)).catch(() => {})
  }, [])
  return categories
}