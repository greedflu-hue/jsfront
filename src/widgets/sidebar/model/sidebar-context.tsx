import * as React from "react"

interface SidebarContextType {
  isCollapsed: boolean
  setIsCollapsed: (collapsed: boolean) => void
  toggleSidebar: () => void
  /** Mobile only: whether the sidebar drawer is slid in. */
  isMobileOpen: boolean
  setIsMobileOpen: (open: boolean) => void
}

const SidebarContext = React.createContext<SidebarContextType | undefined>(undefined)

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [isCollapsed, setIsCollapsedState] = React.useState<boolean>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("jsw_sidebar_collapsed")
      return stored === "true"
    }
    return false
  })

  const setIsCollapsed = React.useCallback((collapsed: boolean) => {
    setIsCollapsedState(collapsed)
    if (typeof window !== "undefined") {
      localStorage.setItem("jsw_sidebar_collapsed", String(collapsed))
    }
  }, [])

  const [isMobileOpen, setIsMobileOpen] = React.useState(false)

  const toggleSidebar = React.useCallback(() => {
    setIsCollapsedState((prev) => {
      const next = !prev
      if (typeof window !== "undefined") {
        localStorage.setItem("jsw_sidebar_collapsed", String(next))
      }
      return next
    })
  }, [])

  return (
    <SidebarContext.Provider value={{ isCollapsed, setIsCollapsed, toggleSidebar, isMobileOpen, setIsMobileOpen }}>
      {children}
    </SidebarContext.Provider>
  )
}

export function useSidebar() {
  const context = React.useContext(SidebarContext)
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider")
  }
  return context
}
