import { Outlet } from 'react-router-dom'
import { Footer } from './components/Footer'
import { TopBar } from './components/TopBar'
import { todayVersion } from './lib/dayKey'

const VERSION = todayVersion()

export default function App() {
  return (
    <div className="min-h-dvh noise">
      <TopBar version={VERSION} />
      <Outlet />
      <Footer />
    </div>
  )
}
