import { Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import Documents from './pages/Documents'
import Assess from './pages/Assess'
import TakeAssessment from './pages/TakeAssessment'
import Chat from './pages/Chat'
import Results from './pages/Results'
import Settings from './pages/Settings'
import Flashcards from './pages/Flashcards'

const PageWrapper = ({ children }: { children: React.ReactNode }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -12 }}
    transition={{ duration: 0.2, ease: [0.215, 0.61, 0.355, 1] }}
  >
    {children}
  </motion.div>
)

export default function Router() {
  const location = useLocation()

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      {/* Main content — offset for sidebar width */}
      <main className="flex-1 ml-16 lg:ml-56 p-6 lg:p-8 min-h-screen overflow-hidden">
        <div className="max-w-7xl mx-auto w-full">
          <AnimatePresence mode="wait">
            <Routes location={location} key={location.pathname}>
              <Route path="/"              element={<PageWrapper><Dashboard /></PageWrapper>} />
              <Route path="/documents"     element={<PageWrapper><Documents /></PageWrapper>} />
              <Route path="/assess"        element={<PageWrapper><Assess /></PageWrapper>} />
              <Route path="/assess/:sessionId" element={<PageWrapper><TakeAssessment /></PageWrapper>} />
              <Route path="/chat"          element={<PageWrapper><Chat /></PageWrapper>} />
              <Route path="/flashcards"    element={<PageWrapper><Flashcards /></PageWrapper>} />
              <Route path="/results"       element={<PageWrapper><Results /></PageWrapper>} />
              <Route path="/settings"      element={<PageWrapper><Settings /></PageWrapper>} />
            </Routes>
          </AnimatePresence>
        </div>
      </main>
    </div>
  )
}
