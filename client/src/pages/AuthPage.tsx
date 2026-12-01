import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const isLogin = mode === 'login'

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    try {
      if (isLogin) await login(form.email, form.password)
      else await register(form.name, form.email, form.password)
      navigate('/')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <form className="panel form narrow" onSubmit={submit}>
      <h2>{isLogin ? 'Вход в бюро' : 'Регистрация в бюро'}</h2>
      {!isLogin && (
        <label>Имя
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </label>
      )}
      <label>Email
        <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
      </label>
      <label>Пароль
        <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} />
      </label>
      {error && <p className="alert">{error}</p>}
      <button className="btn" type="submit">{isLogin ? 'Войти' : 'Создать аккаунт'}</button>
      <p className="hint">
        {isLogin ? <>Нет аккаунта? <Link to="/register">Регистрация</Link></> : <>Уже есть аккаунт? <Link to="/login">Войти</Link></>}
      </p>
    </form>
  )
}