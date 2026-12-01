import React, { useCallback, useEffect, useState } from 'react';
import { Language } from './i18n/config';
import { AdminDashboard } from './AdminDashboard';
import { apiUrl } from './utils/api';

const TOKEN_KEY = 'admin_session_token';
const NAME_KEY = 'admin_session_name';

const TEXT = {
  ru: {
    title: 'Вход в панель администратора',
    subtitle: 'Smart Hotel · Reception Dashboard',
    login: 'Логин',
    password: 'Пароль',
    submit: 'Войти',
    checking: 'Проверка...',
    required: 'Введите логин и пароль',
    invalid: 'Неверный логин или пароль',
    attemptsLeft: 'Осталось попыток',
    expired: 'Сессия истекла. Войдите снова',
    network: 'Ошибка сети: сервер недоступен',
    show: 'Показать',
    hide: 'Скрыть'
  },
  en: {
    title: 'Admin panel sign in',
    subtitle: 'Smart Hotel · Reception Dashboard',
    login: 'Login',
    password: 'Password',
    submit: 'Sign in',
    checking: 'Checking...',
    required: 'Enter login and password',
    invalid: 'Invalid login or password',
    attemptsLeft: 'Attempts left',
    expired: 'Session expired. Please sign in again',
    network: 'Network error: server unavailable',
    show: 'Show',
    hide: 'Hide'
  },
  uz: {
    title: 'Administrator paneliga kirish',
    subtitle: 'Smart Hotel · Reception Dashboard',
    login: 'Login',
    password: 'Parol',
    submit: 'Kirish',
    checking: 'Tekshirilmoqda...',
    required: 'Login va parolni kiriting',
    invalid: 'Login yoki parol noto\'g\'ri',
    attemptsLeft: 'Qolgan urinishlar',
    expired: 'Sessiya tugadi. Qayta kiring',
    network: 'Tarmoq xatosi: server mavjud emas',
    show: 'Ko\'rsatish',
    hide: 'Yashirish'
  }
};

type GateState = 'checking' | 'login' | 'ready';

export const AdminGate: React.FC = () => {
  const [lang, setLang] = useState<Language>(() => (localStorage.getItem('admin_lang') as Language) || 'ru');
  const [state, setState] = useState<GateState>('checking');
  const [token, setToken] = useState<string | null>(null);
  const [staffName, setStaffName] = useState('');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const t = TEXT[lang];

  useEffect(() => {
    localStorage.setItem('admin_lang', lang);
  }, [lang]);

  useEffect(() => {
    const saved = sessionStorage.getItem(TOKEN_KEY);
    if (!saved) {
      setState('login');
      return;
    }
    fetch(apiUrl('/api/v1/auth/admin/session'), { headers: { Authorization: `Bearer ${saved}` } })
      .then((res) => {
        if (res.ok) {
          setToken(saved);
          setStaffName(sessionStorage.getItem(NAME_KEY) || 'Admin');
          setState('ready');
        } else {
          sessionStorage.removeItem(TOKEN_KEY);
          sessionStorage.removeItem(NAME_KEY);
          setState('login');
        }
      })
      .catch(() => {
        setError(TEXT[lang].network);
        setState('login');
      });
  }, []);

  const handleLogout = useCallback(
    (expired?: boolean) => {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(NAME_KEY);
      setToken(null);
      setPassword('');
      setError(expired ? TEXT[lang].expired : null);
      setState('login');
    },
    [lang]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!login.trim() || !password) {
      setError(t.required);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(apiUrl('/api/v1/auth/admin/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login: login.trim(), password })
      });
      const result = await res.json();

      if (!res.ok || !result.success) {
        const err = result?.error;
        if (err?.code === 'INVALID_CREDENTIALS') {
          const left = typeof err.attempts_left === 'number' ? ` (${t.attemptsLeft}: ${err.attempts_left})` : '';
          setError(`${t.invalid}${left}`);
        } else {
          setError(err?.[`message_${lang}`] || t.invalid);
        }
        setPassword('');
        return;
      }

      sessionStorage.setItem(TOKEN_KEY, result.data.token);
      sessionStorage.setItem(NAME_KEY, result.data.user.name);
      setToken(result.data.token);
      setStaffName(result.data.user.name);
      setPassword('');
      setState('ready');
    } catch {
      setError(t.network);
    } finally {
      setSubmitting(false);
    }
  };

  if (state === 'ready' && token) {
    return <AdminDashboard token={token} staffName={staffName} onLogout={handleLogout} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex justify-end mb-4">
          <div className="flex gap-1 bg-slate-900 p-1.5 rounded-xl border border-white/5">
            {(['ru', 'en', 'uz'] as Language[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => {
                  setLang(l);
                  setError(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  lang === l ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-[2rem] p-8 shadow-2xl">
          <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center font-black text-xl mb-6 shadow-lg shadow-indigo-600/30">
            SH
          </div>
          <h1 className="text-2xl font-black tracking-tight mb-1">{t.title}</h1>
          <p className="text-slate-400 text-sm mb-8">{t.subtitle}</p>

          {state === 'checking' ? (
            <p className="text-slate-400 text-sm">{t.checking}</p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div>
                <label htmlFor="admin-login" className="block text-xs font-bold text-slate-400 mb-2 uppercase tracking-widest">
                  {t.login}
                </label>
                <input
                  id="admin-login"
                  type="text"
                  autoComplete="username"
                  autoFocus
                  value={login}
                  onChange={(e) => {
                    setLogin(e.target.value);
                    setError(null);
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label htmlFor="admin-password" className="block text-xs font-bold text-slate-400 mb-2 uppercase tracking-widest">
                  {t.password}
                </label>
                <div className="flex gap-2">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError(null);
                    }}
                    className="flex-1 min-w-0 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="px-3 rounded-xl border border-slate-700 text-xs font-bold text-slate-400 hover:text-white"
                  >
                    {showPassword ? t.hide : t.show}
                  </button>
                </div>
              </div>

              {error && (
                <div role="alert" className="bg-rose-500/10 border border-rose-500/30 text-rose-400 px-4 py-3 rounded-xl text-sm font-bold">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 py-4 rounded-xl font-black text-white shadow-lg shadow-indigo-600/20 transition-all active:scale-95"
              >
                {submitting ? t.checking : t.submit}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminGate;
