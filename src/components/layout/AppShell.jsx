import { useState } from 'react'
import Header from './Header.jsx'
import Sidebar from './Sidebar.jsx'

/**
 * Main SaaS application shell combining Sidebar, Header, and responsive content area.
 */
export default function AppShell({
  currentUser,
  activeSection,
  onSelectSection,
  pageTitle,
  pageSubtitle,
  children,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <Sidebar
        currentUser={currentUser}
        activeSection={activeSection}
        onSelectSection={onSelectSection}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          pageTitle={pageTitle}
          pageSubtitle={pageSubtitle}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />
        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6">
          {children}
        </main>
      </div>
    </div>
  )
}
