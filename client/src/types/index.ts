export type Status = 'NEW' | 'IN_PROGRESS' | 'RESOLVED' | 'REJECTED'

export interface Category { id: number; name: string }

export interface Complaint {
  id: number
  title: string
  description: string
  status: Status
  answer: string | null
  category: Category
  createdAt: string
}