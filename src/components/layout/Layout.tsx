import { useState } from "react"
import { Outlet } from "react-router-dom"
import { ResponsiveSidebar } from "./ResponsiveSidebar"
import { useIsMobile } from "@/hooks/use-mobile"
import { ChatWidget } from "@/components/ChatWidget"
import ChatwootLoader from "@/components/ChatwootLoader"
import { SettingsProvider, useSettings } from "@/contexts/SettingsContext"
import { useAuth } from "@/contexts/AuthContext"

function LayoutInner() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const isMobile = useIsMobile()
  const { settings } = useSettings()
  const { logout } = useAuth() as any

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed)
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="flex flex-col lg:flex-row">
        <ResponsiveSidebar collapsed={sidebarCollapsed} onToggle={toggleSidebar} />
        
        <main className="flex-1 overflow-auto">
          <div className={`h-full ${isMobile ? 'p-3' : 'p-6'}`}>
            <div className="flex justify-end pb-2">
              <button onClick={logout} className="text-sm px-3 py-1 border rounded hover:bg-accent">
                Sair
              </button>
            </div>
            <div className="mx-auto w-full max-w-[1400px]">
              <Outlet />
            </div>
          </div>
          {!settings.integracaoChatwoot && <ChatWidget />}
          <ChatwootLoader />
        </main>
      </div>
    </div>
  )
}

export function Layout() {
  return (
    <SettingsProvider>
      <LayoutInner />
    </SettingsProvider>
  )
}