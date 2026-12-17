import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Search, Users, Brain, Mail, BarChart2, Settings, Globe2
} from 'lucide-react'

const navItems = [
  { to: '/overview', icon: LayoutDashboard, label: 'Overview' },
  { to: '/discovery', icon: Search, label: 'Buyer Discovery' },
  { to: '/leads', icon: Users, label: 'Lead Management' },
  { to: '/ai-classification', icon: Brain, label: 'AI Classification' },
  { to: '/campaigns', icon: Mail, label: 'Email Campaigns' },
  { to: '/reports', icon: BarChart2, label: 'Reports & Analytics' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

export default function Sidebar() {
  return (
    <aside className="w-64 bg-gray-900 text-white flex flex-col h-full shrink-0">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-gray-800">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <Globe2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white leading-none">ExportIntel</h1>
            <p className="text-xs text-gray-400 mt-0.5">Buyer Discovery Platform</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-thin">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/50'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-gray-800">
        <p className="text-xs text-gray-500 text-center">© 2024 ExportIntel v1.0</p>
      </div>
    </aside>
  )
}
