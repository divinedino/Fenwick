import { Routes, Route } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import Documents from './pages/Documents'
import Assess from './pages/Assess'
import TakeAssessment from './pages/TakeAssessment'
import Chat from './pages/Chat'
import Results from './pages/Results'
import Settings from './pages/Settings'

export default function Router() {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      {/* Main content — offset for sidebar width */}
      <main className="flex-1 ml-16 lg:ml-56 p-6 min-h-screen">
        <div className="max-w-5xl mx-auto">
          <Routes>
            <Route path="/"              element={<Dashboard />} />
            <Route path="/documents"     element={<Documents />} />
            <Route path="/assess"        element={<Assess />} />
            <Route path="/assess/:sessionId" element={<TakeAssessment />} />
            <Route path="/chat"          element={<Chat />} />
            <Route path="/results"       element={<Results />} />
            <Route path="/settings"      element={<Settings />} />
          </Routes>
        </div>
      </main>
    </div>
  )
}
