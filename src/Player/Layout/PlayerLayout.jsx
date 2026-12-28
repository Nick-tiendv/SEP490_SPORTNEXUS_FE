import { Navigate, Outlet } from 'react-router-dom'
import { needsOnboarding } from '../../utils/surveyGate.js'
import { useState, useEffect, useCallback } from 'react'
import TopBar from './TopBar.jsx'
import TopSideBar from './TopSideBar.jsx'
import { AppFooter } from '../../components/layout/AppShell.jsx'
import { SportProvider } from '../Context/SportContext.jsx'
import AIChatModal from '../Booking/AIChat/AIChatModal.jsx'
import FloatingMascot from '../../components/mascot/FloatingMascot.jsx'
import TetFlowers from '../../components/tetFlowers/TetFlowers.jsx'
import { useTetFlowers } from '../../components/tetFlowers/useTetFlowers.js'
import '../../styles/player-theme.css'

const SIDEBAR_COLLAPSED_KEY = 'snx_player_sidebar_collapsed'

function PlayerLayout() {
  const [aiOpen, setAiOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  const tetFlowers = useTetFlowers()
  // Thu gọn sidebar (màn hình rộng): nhớ lựa chọn cho lần sau
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1')
  const toggleSidebar = () => setSidebarCollapsed((value) => !value)
  useEffect(() => {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, sidebarCollapsed ? '1' : '0')
  }, [sidebarCollapsed])

  // Lắng nghe sự kiện mở chat AI từ các trang con
  useEffect(() => {
    const handleOpenAi = () => setAiOpen(true)
    window.addEventListener('open-sportnexus-ai-chat', handleOpenAi)
    return () => window.removeEventListener('open-sportnexus-ai-chat', handleOpenAi)
  }, [])

  // Chưa làm khảo sát người chơi (LoginResponse.needsOnboarding) → làm khảo sát trước khi vào app
  if (needsOnboarding()) return <Navigate to="/onboarding" replace />

  return (
    <SportProvider>
      <div style={{ minHeight: '100vh' }} className={`sport-animated-bg snx-player${sidebarCollapsed ? ' snx-sidebar-collapsed' : ''}`}>
      {tetFlowers.inSeason && tetFlowers.settings.on && (
        <TetFlowers type={tetFlowers.settings.type} density={tetFlowers.settings.density} />
      )}
      <TopSideBar open={menuOpen} onClose={closeMenu} collapsed={sidebarCollapsed} onToggleCollapse={toggleSidebar} />

      <div className="snx-workspace">
        <TopBar onMenu={() => setMenuOpen(true)} tetFlowers={tetFlowers} />
        <main className="snx-main">
          <Outlet />
        </main>
        <AppFooter />
      </div>

      <FloatingMascot />

      {/* Full-featured SportNexus AI Concierge Modal */}
      <AIChatModal
        isOpen={aiOpen}
        onClose={() => setAiOpen(false)}
      />

      {/* FAB button */}
      <button
        onClick={() => setAiOpen((v) => !v)}
        title="Trợ lý AI SportNexus"
        style={{
          position: 'fixed',
          bottom: '28px',
          right: '28px',
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #2e7d32 0%, #43a047 100%)',
          border: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 20px rgba(46,125,50,0.5)',
          zIndex: 1001,
          transition: 'transform 0.2s, box-shadow 0.2s',
          animation: 'pulseFAB 2.5s ease-in-out infinite',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'scale(1.1)'
          e.currentTarget.style.boxShadow = '0 6px 28px rgba(46,125,50,0.65)'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'scale(1)'
          e.currentTarget.style.boxShadow = '0 4px 20px rgba(46,125,50,0.5)'
        }}
      >
        {aiOpen ? (
          <span className="material-symbols-outlined" style={{ color: '#fff', fontSize: '26px' }}>
            close
          </span>
        ) : (
          <span className="material-symbols-outlined" style={{ fontSize: '26px', lineHeight: 1 }} aria-hidden="true">smart_toy</span>
        )}

        {/* Pulse ring animation */}
        {!aiOpen && (
          <span
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '50%',
              border: '2px solid rgba(46,125,50,0.5)',
              animation: 'rippleFAB 2s ease-out infinite',
            }}
          />
        )}
      </button>

      {/* Keyframe styles */}
      <style>{`
        @keyframes pulseFAB {
          0%, 100% { box-shadow: 0 4px 20px rgba(45,95,63,0.5); }
          50% { box-shadow: 0 4px 28px rgba(45,95,63,0.75), 0 0 0 8px rgba(45,95,63,0.12); }
        }
        @keyframes rippleFAB {
          0% { transform: scale(1); opacity: 1; }
          100% { transform: scale(1.7); opacity: 0; }
        }
        @keyframes slideUpPanel {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeInTooltip {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>
    </div>
    </SportProvider>
  )
}

export default PlayerLayout
