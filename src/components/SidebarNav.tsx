'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const navItems = [
  { label: 'Dashboard', href: '/dashboard' },
  { label: 'Buyers', href: '/buyers' },
  { label: 'Leads', href: '/leads' },
  { label: 'Deals', href: '/deals' },
  { label: 'Import', href: '/import' },
]

export default function SidebarNav() {
  const pathname = usePathname()

  return (
    <nav className="flex flex-col gap-1 mt-4">
      {navItems.map(item => {
        const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
        return (
          <Link
            key={item.href}
            href={item.href}
            className={[
              'flex items-center px-4 py-2 text-sm font-mono transition-colors',
              isActive
                ? 'border-l-2 border-[#7b9fff] text-[#e5e5e5] bg-[#111111]'
                : 'border-l-2 border-transparent text-[#aaaaaa] hover:text-[#e5e5e5] hover:bg-[#111111]',
            ].join(' ')}
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
