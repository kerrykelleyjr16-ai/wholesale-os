import type { Metadata } from 'next'
import './globals.css'
import SidebarNav from '@/components/SidebarNav'

export const metadata: Metadata = {
  title: 'Wholesale OS',
  description: 'Reverse wholesaling CRM for Standard Black',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen">
        {/* Sidebar */}
        <aside
          className="flex flex-col shrink-0 border-r"
          style={{ width: 220, background: '#0f0f0f', borderColor: '#222' }}
        >
          <div className="px-4 pt-6 pb-2">
            <span
              className="text-xs font-mono tracking-widest uppercase"
              style={{ color: '#666666' }}
            >
              WHOLESALE OS
            </span>
          </div>
          <SidebarNav />
        </aside>

        {/* Main content */}
        <main className="flex-1 min-h-screen overflow-auto" style={{ background: '#0a0a0a' }}>
          {children}
        </main>
      </body>
    </html>
  )
}
