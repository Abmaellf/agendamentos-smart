import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Outlet } from 'react-router-dom'
import { useLocation } from 'react-router-dom'

import { AppSidebar } from '@/components/AppSidebar'
import { AppTopbar } from '@/components/AppTopbar'

import { AgendaUnitProvider } from './agenda-unit-context'
import { AppShellDateProvider } from './app-shell-context'
import { useCompactViewport } from './use-compact-viewport'

export function AppLayout() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isCompactSidebarOpen, setIsCompactSidebarOpen] = useState(false)
  const menuTriggerRef = useRef<HTMLButtonElement>(null)
  const compactViewport = useCompactViewport()
  const location = useLocation()

  function closeCompactSidebar() {
    setIsCompactSidebarOpen(false)
  }

  useEffect(() => {
    if (!isCompactSidebarOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') closeCompactSidebar()
    }

    document.addEventListener('keydown', closeOnEscape)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', closeOnEscape)
      menuTriggerRef.current?.focus()
    }
  }, [isCompactSidebarOpen])

  return (
    <AppShellDateProvider>
      <AgendaUnitProvider enabled={location.pathname === '/appointments'}>
        <div className="flex min-h-screen bg-[#f4f8f5] text-[#20382d]">
          <AppSidebar variant="desktop" isCollapsed={isSidebarCollapsed} />
          <div
            className="min-w-0 flex-1"
            data-testid="app-content-shell"
            style={
              {
                '--app-sidebar-width': isSidebarCollapsed ? '4.5rem' : '18rem',
              } as CSSProperties
            }
          >
            <AppTopbar
              isSidebarCollapsed={isSidebarCollapsed}
              isCompactSidebarOpen={isCompactSidebarOpen}
              isCompactViewport={compactViewport}
              isAppointmentsRoute={location.pathname === '/appointments'}
              isPlatformRoute={location.pathname.startsWith('/platform/')}
              onToggleSidebar={() =>
                setIsSidebarCollapsed((collapsed) => !collapsed)
              }
              onOpenCompactSidebar={() => setIsCompactSidebarOpen(true)}
            />
            <AppSidebar
              variant="compact"
              isOpen={isCompactSidebarOpen}
              onClose={closeCompactSidebar}
              onNavigate={closeCompactSidebar}
            />
            <main className="min-h-[calc(100vh-5rem)] min-w-0">
              <Outlet />
            </main>
          </div>
        </div>
      </AgendaUnitProvider>
    </AppShellDateProvider>
  )
}
