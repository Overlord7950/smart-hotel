import React, { useState, useEffect } from 'react';
import { translations, Language } from '../i18n/config';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  onSuccess: (user: any, token: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, lang, onSuccess }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const t = translations[lang].auth;

  useEffect(() => {
    if (!isOpen) {
      setError(null);
      setPhone('');
      setPassword('');
      setFirstName('');
      setLastName('');
    }
  }, [isOpen]);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    if (value.length <= 9) {
      setPhone(value);
      setError(null);
    }
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
    setError(null);
  };

  const handleTextChange = (setter: (val: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setter(e.target.value);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.length < 9) {
      setError(t.phoneRequired);
      return;
    }
    if (password.length < 6) {
      setError(t.password);
      return;
    }
    if (!isLogin && (!firstName || !lastName)) {
      setError(t.requiredFields);
      return;
    }

    setLoading(true);
    try {
      const path = isLogin ? '/api/v1/auth/login' : '/api/v1/auth/register';
      const body = isLogin 
        ? { phone: '+998' + phone, password }
        : { phone: '+998' + phone, password, first_name: firstName, last_name: lastName };

      let response;
      try {
        response = await fetch(path, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
      } catch (proxyErr) {
        response = await fetch('http://localhost:5000' + path, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
      }

      const result = await response.json();
      if (result.success) {
        onSuccess(result.data.user, result.data.token);
        onClose();
      } else {
        const errCode = result.error?.code;
        if (errCode === 'USER_NOT_FOUND') setError(t.userNotFound);
        else if (errCode === 'INVALID_PASSWORD') setError(t.invalidPassword);
        else if (errCode === 'PHONE_EXISTS') setError(t.phoneExists);
        else setError(result.error?.['message_' + lang] || result.error?.message_en || 'Ошибка сервера');
      }
    } catch (err) {
      setError(t.networkError);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md">
      <div className="bg-slate-800 border border-slate-700 rounded-3xl shadow-2xl max-w-md w-full p-8 relative animate-fade-in">
        <button onClick={onClose} className="absolute top-6 right-6 text-slate-400 hover:text-white transition-colors text-2xl">
          &times;
        </button>

        <h2 className="text-3xl font-black text-white mb-8">
          {isLogin ? t.login : t.register}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-5">
          {!isLogin && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-2 uppercase tracking-widest">{t.firstName}</label>
                <input
                  type="text"
                  value={firstName}
                  onChange={handleTextChange(setFirstName)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-2 uppercase tracking-widest">{t.lastName}</label>
                <input
                  type="text"
                  value={lastName}
                  onChange={handleTextChange(setLastName)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                  required
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-400 mb-2 uppercase tracking-widest">{t.phone}</label>
            <div className="flex gap-2">
              <span className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-3 text-slate-400 font-bold">+998</span>
              <input
                type="text"
                value={phone}
                onChange={handlePhoneChange}
                placeholder="XX XXX XX XX"
                className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 mb-2 uppercase tracking-widest">{t.password}</label>
            <input
              type="password"
              value={password}
              onChange={handlePasswordChange}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              required
            />
          </div>

          {error && (
            <div className="bg-rose-500/10 border border-rose-500/20 text-rose-500 px-4 py-3 rounded-xl text-sm font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 py-4 rounded-xl font-black text-white shadow-lg shadow-indigo-600/20 transition-all active:scale-95"
          >
            {loading ? '...' : (isLogin ? t.submitLogin : t.submitRegister)}
          </button>

          <button
            type="button"
            onClick={() => { setIsLogin(!isLogin); setError(null); }}
            className="w-full text-slate-400 hover:text-white text-sm font-bold py-2 transition-colors"
          >
            {isLogin ? t.noAccount : t.hasAccount}
          </button>
        </form>
      </div>
    </div>
  );
};
