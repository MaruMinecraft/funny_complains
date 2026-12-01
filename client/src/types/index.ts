export type Status = 'NEW' | 'IN_PROGRESS' | 'RESOLVED' | 'REJECTED'

export interface Category { id: number; name: string }

export interface Complaint {
  id: number
  title: string
  description: string
  status: Status
  answer: string | null
  category: Category
  author: { name: string }
  createdAt: string
}

export interface Page<T> { items: T[]; total: number; page: number; pages: number }
export interface User { id: number; name: string; role: 'USER' | 'ADMIN' }