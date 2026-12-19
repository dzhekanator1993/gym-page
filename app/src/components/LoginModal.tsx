import { useEffect, useState } from 'react'
import Icon from './Icon.tsx'
import { apiRequest } from '../api.ts'

interface SessionUser {
  id: string
  role: string
  name: string
  email: string
}

interface LoginModalProps {
  mode: 'student' | 'admin' | 'register'
  onClose: () => void
  onLogin: (user: SessionUser & { token?: string }) => void
  onSwitch: (mode: 'student' | 'register') => void
}

const LoginModal = ({ mode, onClose, onLogin, onSwitch }: LoginModalProps) => {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    setError('')
    setSuccess('')
  }, [mode])
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)
    try {
      if (mode === 'register') {
        if (!name.trim()) throw new Error('Вкажіть імʼя')
        const data = await apiRequest('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ username: name.trim(), email: email.trim(), password }),
        }) as { message?: string }
        setSuccess(data.message || '')
        return
      }
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      }) as { token?: string; user?: { id?: string; role?: string; username?: string; email?: string } }
      const user = data.user
      if (mode === 'admin' && user?.role !== 'admin') throw new Error('Цей акаунт не має прав адміністратора')
      localStorage.setItem('terny-token', data.token || '')
      onLogin({
        id: user?.id || '',
        role: user?.role || '',
        name: user?.username || '',
        email: user?.email || '',
      })
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : 'Помилка запиту')
    } finally {
      setLoading(false)
    }
  }
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event: React.MouseEvent) => event.target === event.currentTarget && onClose()}>
      <section className="login-modal" role="dialog" aria-modal="true" aria-labelledby="login-title">
        <button className="modal-close" type="button" onClick={onClose} aria-label="Закрити"><Icon name="close"/></button>
        <span className="public-kicker">{mode === 'admin' ? 'КЕРУВАННЯ КЛУБОМ' : mode === 'register' ? 'РЕЄСТРАЦІЯ' : 'ОСОБИСТИЙ ПРОСТІР'}</span>
        <h2 id="login-title">{mode === 'admin' ? 'Вхід адміністратора' : mode === 'register' ? 'Створити акаунт' : 'Вітаємо в TernyGym'}</h2>
        <form onSubmit={submit}>
          {mode === 'register' && <label>Імʼя<input value={name} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setName(event.target.value)} placeholder="Наприклад, Дмитро"/></label>}
          <label>Email<input type="email" value={email} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setEmail(event.target.value)} placeholder="name@example.com"/></label>
          <label>Пароль<input type="password" value={password} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setPassword(event.target.value)} placeholder="Введіть пароль"/></label>
          {error && <p className="form-error">{error}</p>}
          {success && <p className="form-status" role="status">{success}</p>}
          <button className="primary-button" type="submit" disabled={loading}>{loading ? 'Обробка...' : mode === 'admin' ? 'Увійти для керування' : mode === 'register' ? 'Створити акаунт' : 'Увійти до кабінету'}</button>
          {mode === 'student' && <button className="link-button" type="button" onClick={() => onSwitch('register')}>Немає акаунта? Зареєструватися</button>}
          {mode === 'register' && <button className="link-button" type="button" onClick={() => onSwitch('student')}>Вже є акаунт? Увійти</button>}
        </form>
      </section>
    </div>
  )
}

export default LoginModal
