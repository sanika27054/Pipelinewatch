import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const { user, loading, login, register } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isRegister = location.pathname === '/register';
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (loading) return <p className="auth-loading">Loading your workspace...</p>;
  if (user) return <Navigate to="/" replace />;

  const change = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
  };

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isRegister) await register(values);
      else await login({ email: values.email, password: values.password });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link to="/" className="wordmark auth-wordmark">
          <span className="glyph"><i /><i /><i /><i /></span>
          pipelinewatch
        </Link>
        <h1>{isRegister ? 'Welcome!' : 'Welcome back!'}</h1>
        <p className="muted">
          {isRegister
            ? 'Create an account to save and revisit your tested pipelines.'
            : 'Sign in to get back to your saved pipelines.'}
        </p>
        <form onSubmit={handleSubmit}>
          {isRegister && (
            <div className="field">
              <label htmlFor="name">Name</label>
              <input id="name" autoComplete="name" value={values.name} onChange={change('name')} required minLength={2} maxLength={80} />
            </div>
          )}
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="email" value={values.email} onChange={change('email')} required />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <div className="password-control">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                value={values.password}
                onChange={change('password')}
                required
                minLength={isRegister ? 8 : 1}
                maxLength={128}
                pattern={isRegister ? '(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9\\s]).{8,128}' : undefined}
                title={
                  isRegister
                    ? 'Use 8-128 characters with uppercase and lowercase letters, a number, and a special character.'
                    : undefined
                }
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            {isRegister && (
              <span className="muted auth-hint">
                Use 8-128 characters with an uppercase letter, a lowercase letter, a number, and a special character.
              </span>
            )}
          </div>
          {error && <p className="error-text" role="alert">{error}</p>}
          <button type="submit" className="btn btn-primary auth-submit" disabled={submitting}>
            {submitting ? 'Please wait...' : isRegister ? 'Create account' : 'Sign in'}
          </button>
        </form>
        <p className="auth-switch">
          {isRegister ? 'Already have an account?' : 'Need an account?'}{' '}
          <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Create an account'}</Link>
        </p>
      </section>
    </main>
  );
}
