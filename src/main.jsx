import * as Sentry from "@sentry/react";

if (import.meta.env.VITE_SENTRY_DSN) {
  try {
    Sentry.init({
      dsn: import.meta.env.VITE_SENTRY_DSN,
      integrations: [
        Sentry.browserTracingIntegration(),
      ],
      tracesSampleRate: 1.0,
    });
  } catch (e) {
    console.warn("Sentry init failed:", e);
  }
}
import React, { Component, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import Admin from './Admin.jsx'
import Landing from './Landing.jsx'
import Login from './Login.jsx'
import Signup from './Signup.jsx'
import Privacy from './Privacy.jsx'
import Terms from './Terms.jsx'
import Offline from './Offline.jsx'
import { API } from './api.js'

const normalizedPath = window.location.pathname.replace(/\/+$/, '') || '/'

const componentMap = {
  '/':            Landing,
  '/login':       Login,
  '/signup':      Signup,
  // The dashboard decides when a shop needs onboarding and handles reset links.
  '/onboarding':     App,
  '/reset-password': App,
  '/dashboard':      App,
  '/admin':          Admin,
  '/privacy':        Privacy,
  '/terms':          Terms,
}

// Older confirmation and Google links send people to the homepage with a
// sign-in code. Show the dashboard so they don't land on the homepage signed in.
const hasAuthReturn = /[?&]code=/.test(window.location.search) || /access_token=|error_description=/.test(window.location.hash)
const PageComponent = (normalizedPath === '/' && hasAuthReturn) ? App : (componentMap[normalizedPath] ?? Login)

// The admin can switch the website off. Admin, privacy and terms always stay up
// (Meta checks the privacy page). If the check fails or is slow, the site stays on.
const ALWAYS_ON = ['/admin', '/privacy', '/terms']

function RootComponent() {
  const [status, setStatus] = useState(ALWAYS_ON.includes(normalizedPath) ? { site_active: true } : null)
  useEffect(() => {
    if (status) return
    const done = s => setStatus(cur => cur || s)
    const timer = setTimeout(() => done({ site_active: true }), 2500)
    fetch(API + '/api/public/site-status', { cache: 'no-store' })
      .then(r => r.ok ? r.json() : { site_active: true })
      .catch(() => ({ site_active: true }))
      .then(s => { clearTimeout(timer); done(s) })
    return () => clearTimeout(timer)
  }, [status])
  if (!status) return null
  if (status.site_active === false) return <Offline message={status.message} />
  return <PageComponent />
}

class RootErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, info) {
    console.error('Root render error:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f1117', color: '#e6edf3', padding: '24px', fontFamily: 'Inter, sans-serif' }}>
          <div style={{ maxWidth: '760px', background: '#161b22', border: '1px solid #30363d', borderRadius: '12px', padding: '20px' }}>
            <h2 style={{ margin: '0 0 10px', fontSize: '18px' }}>Runtime Error</h2>
            <p style={{ margin: '0 0 10px', color: '#9fb0c3', fontSize: '14px' }}>The app failed to render. The details below will help us fix it quickly.</p>
            <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: '12px', color: '#fca5a5' }}>
              {String(this.state.error?.message || this.state.error || 'Unknown render error')}
            </pre>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

createRoot(document.getElementById('root')).render(
  <RootErrorBoundary>
    <RootComponent />
  </RootErrorBoundary>,
)
