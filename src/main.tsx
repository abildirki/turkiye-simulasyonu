import { Suspense, StrictMode, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { ToastProvider } from './lib/toast'

const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })))
const CaptionsPage = lazy(() => import('./pages/CaptionsPage').then((m) => ({ default: m.CaptionsPage })))
const ArchivePage = lazy(() => import('./pages/ArchivePage').then((m) => ({ default: m.ArchivePage })))
const DayPage = lazy(() => import('./pages/DayPage').then((m) => ({ default: m.DayPage })))
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })))
const RegisterPage = lazy(() => import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })))

const pageFallback = (
  <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 2xl:max-w-6xl">
    <div className="card p-4 text-sm text-ink-600">Sayfa yükleniyor…</div>
  </main>
)

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <Suspense fallback={pageFallback}><HomePage /></Suspense> },
      { path: 'captions', element: <Suspense fallback={pageFallback}><CaptionsPage /></Suspense> },
      { path: 'archive', element: <Suspense fallback={pageFallback}><ArchivePage /></Suspense> },
      { path: 'day/:dayKey', element: <Suspense fallback={pageFallback}><DayPage /></Suspense> },
      { path: 'login', element: <Suspense fallback={pageFallback}><LoginPage /></Suspense> },
      { path: 'register', element: <Suspense fallback={pageFallback}><RegisterPage /></Suspense> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>
  </StrictMode>,
)
