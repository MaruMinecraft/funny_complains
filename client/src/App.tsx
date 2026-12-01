import type { ReactElement } from 'react'
import { Routes, Route, Link, NavLink, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import ComplaintsPage from './pages/ComplaintsPage'
import AuthPage from './pages/AuthPage'
import NewComplaintPage from './pages/NewComplaintPage'
import MyComplaintsPage from './pages/MyComplaintsPage'
import AdminPage from './pages/AdminPage'

function Protected({ children, admin }: { children: ReactElement; admin?: boolean }) {
  const { user, loading } = useAuth()
  if (loading) return <p className="center">Загрузка…</p>
  if (!user) return <Navigate to="/login" replace />
  if (admin && user.role !== 'ADMIN') return <Navigate to="/" replace />
  return children
}

export default function App() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-stamp">№</span> Бюро нелепых жалоб
        </Link>
        <nav>
          <NavLink to="/" end>Лента</NavLink>
          {user && <NavLink to="/new">Подать жалобу</NavLink>}
          {user && <NavLink to="/my">Мои дела</NavLink>}
          {user?.role === 'ADMIN' && <NavLink to="/admin">Бюро</NavLink>}
          {user ? (
            <button className="btn btn-ghost" onClick={async () => { await logout(); navigate('/') }}>
              Выйти ({user.name})
            </button>
          ) : (
            <>
              <NavLink to="/login">Войти</NavLink>
              <Link to="/register" className="btn">Регистрация</Link>
            </>
          )}
        </nav>
      </header>

      <main className="container">
        <Routes>
          <Route path="/" element={<ComplaintsPage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/new" element={<Protected><NewComplaintPage /></Protected>} />
          <Route path="/my" element={<Protected><MyComplaintsPage /></Protected>} />
          <Route path="/admin" element={<Protected admin><AdminPage /></Protected>} />
          <Route path="*" element={<p className="center">Такой страницы в бюро нет</p>} />
        </Routes>
      </main>
      <footer className="footer">Рассмотрено с тяжёлым вздохом</footer>
    </>
  )
}