import type { ReactNode } from 'react'
import { STATUS_LABEL, type Complaint } from '../types'

export default function ComplaintCard({ c, children }: { c: Complaint; children?: ReactNode }) {
  return (
    <article className="card">
      <div className="card-head">
        <span className="case-no">№{String(c.id).padStart(6, '0')}</span>
        <span className={`badge badge-${c.status.toLowerCase()}`}>{STATUS_LABEL[c.status]}</span>
      </div>
      <h3>{c.title}</h3>
      <p className="desc">{c.description}</p>
      <div className="meta">
        <span className="tag">{c.category.name}</span>
        <span>{c.author.name} · {new Date(c.createdAt).toLocaleDateString('ru-RU')}</span>
      </div>
      {c.answer && (
        <div className="answer">
          <strong>Решение бюро</strong>
          <p>{c.answer}</p>
        </div>
      )}
      {children}
    </article>
  )
}