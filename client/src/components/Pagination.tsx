import type { Meta } from '../api/client'

export default function Pagination({ meta, onChange }: { meta: Meta | null; onChange: (p: number) => void }) {
  if (!meta || meta.pages <= 1) return null
  return (
    <div className="pagination">
      <button className="btn btn-ghost" disabled={meta.page <= 1} onClick={() => onChange(meta.page - 1)}>← Назад</button>
      <span>{meta.page} / {meta.pages}</span>
      <button className="btn btn-ghost" disabled={meta.page >= meta.pages} onClick={() => onChange(meta.page + 1)}>Вперёд →</button>
    </div>
  )
}