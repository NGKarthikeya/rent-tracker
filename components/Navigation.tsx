'use client'
import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

const navItems = [
  { href: '/dashboard', icon: '🏠', label: 'Dashboard' },
  { href: '/log-payment', icon: '💳', label: 'Log Payment' },
  { href: '/report', icon: '📊', label: 'Monthly Report' },
  { href: '/tenants', icon: '👥', label: 'Tenants & Inventory' },
  { href: '/maintenance', icon: '🔧', label: 'Maintenance' },
]

export default function Navigation() {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const handleSignOut = async () => {
    setSigningOut(true)
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <>
      <div className="mobile-header">
        <div className="d-flex items-center gap-10">
          <div className="nav-logo-icon">🏘️</div>
          <span className="font-bold text-15">RentTracker</span>
        </div>
        <button
          aria-label="Toggle menu"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="btn-secondary btn-sm-icon"
        >
          {mobileOpen ? '✕' : '☰'}
        </button>
      </div>

      <nav className={`nav-sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="nav-logo">
          <div className="nav-logo-icon">🏘️</div>
          <div>
            <div className="nav-logo-text">RentTracker</div>
            <div className="nav-logo-sub">Property Manager</div>
          </div>
        </div>

        {navItems.map(item => (
          <Link
            key={item.href}
            href={item.href}
            className={`nav-item ${pathname === item.href ? 'active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            <span className="nav-item-icon">{item.icon}</span>
            {item.label}
          </Link>
        ))}

        <div className="nav-spacer" />

        <button onClick={handleSignOut} disabled={signingOut} className="nav-signout-btn">
          <span>🚪</span>
          {signingOut ? 'Signing out…' : 'Sign Out'}
        </button>
      </nav>
    </>
  )
}
