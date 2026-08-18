import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const initialLoginForm = {
  username: '',
  password: '',
}

const initialRegisterForm = {
  displayName: '',
  username: '',
  email: '',
  password: '',
}

function AuthPage({ authMode, onModeChange, onLogin, onRegister, loading, error }) {
  const navigate = useNavigate()
  const [loginForm, setLoginForm] = useState(initialLoginForm)
  const [registerForm, setRegisterForm] = useState(initialRegisterForm)

  const handleLoginSubmit = (event) => {
    event.preventDefault()
    onLogin({
      username: loginForm.username,
      password: loginForm.password,
    })
  }

  const handleRegisterSubmit = (event) => {
    event.preventDefault()
    onRegister(registerForm)
  }

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="brand-row">
          <div className="brand-mark">S</div>
          <span>SocialLoop</span>
        </div>
        <h1>Connect with people who matter.</h1>
        <p>
          A social media template built for user profiles, posting, following,
          and community interactions.
        </p>
        <ul>
          <li>Register with email and password</li>
          <li>Search users and follow them</li>
          <li>Share posts and interact with comments</li>
        </ul>
      </div>

      <div className="auth-card">
        <div className="tab-switcher">
          <button
            type="button"
            className={authMode === 'login' ? 'active' : ''}
            onClick={() => {
              onModeChange('login')
              navigate('/login')
            }}
          >
            Login
          </button>
          <button
            type="button"
            className={authMode === 'register' ? 'active' : ''}
            onClick={() => {
              onModeChange('register')
              navigate('/register')
            }}
          >
            Register
          </button>
        </div>

        {error && <div className="error-message">{error}</div>}

        {authMode === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="auth-form">
            <h2>Welcome back</h2>
            <label>
              Username
              <input
                type="text"
                value={loginForm.username}
                onChange={(event) =>
                  setLoginForm((current) => ({
                    ...current,
                    username: event.target.value,
                  }))
                }
                placeholder="your_username"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={loginForm.password}
                onChange={(event) =>
                  setLoginForm((current) => ({
                    ...current,
                    password: event.target.value,
                  }))
                }
                placeholder="••••••••"
              />
            </label>
            <button type="submit" className="primary-btn" disabled={loading}>
              {loading ? 'Please wait...' : 'Login'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="auth-form">
            <h2>Create an account</h2>
            <div className="two-col">
              <label>
                Display name
                <input
                  type="text"
                  value={registerForm.displayName}
                  onChange={(event) =>
                    setRegisterForm((current) => ({
                      ...current,
                      displayName: event.target.value,
                    }))
                  }
                  placeholder="Alex Carter"
                />
              </label>
              <label>
                Username
                <input
                  type="text"
                  value={registerForm.username}
                  onChange={(event) =>
                    setRegisterForm((current) => ({
                      ...current,
                      username: event.target.value,
                    }))
                  }
                  placeholder="@alex"
                />
              </label>
            </div>
            <label>
              Email
              <input
                type="email"
                value={registerForm.email}
                onChange={(event) =>
                  setRegisterForm((current) => ({
                    ...current,
                    email: event.target.value,
                  }))
                }
                placeholder="you@example.com"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={registerForm.password}
                onChange={(event) =>
                  setRegisterForm((current) => ({
                    ...current,
                    password: event.target.value,
                  }))
                }
                placeholder="Create a password"
              />
            </label>
            <button type="submit" className="primary-btn" disabled={loading}>
              {loading ? 'Creating account...' : 'Register'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

export default AuthPage
