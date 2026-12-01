export type Status = 'NEW' | 'IN_PROGRESS' | 'RESOLVED' | 'REJECTED'
export interface Category { id: number; name: string }
export interface User { id: number; name: string; email: string; role: 'USER' | 'ADMIN' }
export interface Complaint {
  id: number
  title: string
  description: string
  status: Status
  answer: string | null
  categoryId: number
  category: Category
  author: { name: string }
  createdAt: string
}
export const STATUS_LABEL: Record<Status, string> = {
  NEW: 'Получено, вздыхаем',
  IN_PROGRESS: 'Разбираемся с безобразием',
  RESOLVED: 'Справедливость восстановлена',
  REJECTED: 'Оснований недостаточно',
}