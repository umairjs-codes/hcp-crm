import React from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { setActiveView } from '../store/uiSlice'
import {
  LayoutDashboard, PlusCircle, ClipboardList,
  Stethoscope, Zap, ChevronRight
} from 'lucide-react'
import './Sidebar.css'

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'log', label: 'Log Interaction', icon: PlusCircle },
  { id: 'history', label: 'Interaction History', icon: ClipboardList },
]

export default function Sidebar() {
  const dispatch = useDispatch()
  const { activeView } = useSelector(s => s.ui)
  const { items } = useSelector(s => s.interactions)

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-logo">
          <Stethoscope size={20} color="#fff" />
        </div>
        <div>
          <div className="sidebar-brand-name">HCP<span>CRM</span></div>
          <div className="sidebar-brand-sub">AI-Powered · Life Sciences</div>
        </div>
      </div>

      <div className="sidebar-section-label">WORKSPACE</div>

      <nav className="sidebar-nav">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`sidebar-item ${activeView === id ? 'active' : ''}`}
            onClick={() => dispatch(setActiveView(id))}
          >
            <Icon size={17} />
            <span>{label}</span>
            {activeView === id && <ChevronRight size={14} className="sidebar-chevron" />}
          </button>
        ))}
      </nav>

      <div className="sidebar-section-label">AI TOOLS</div>
      <div className="sidebar-tools">
        {[
          'Log Interaction', 'Edit Interaction',
          'HCP History', 'Suggest Follow-ups', 'Analyze Sentiment'
        ].map((tool, i) => (
          <div key={i} className="sidebar-tool-item">
            <Zap size={12} />
            <span>{tool}</span>
          </div>
        ))}
      </div>

      <div className="sidebar-footer">
        <div className="sidebar-stat">
          <span className="sidebar-stat-value">{items.length}</span>
          <span className="sidebar-stat-label">Total Interactions</span>
        </div>
        <div className="sidebar-ai-badge">
          <Zap size={11} />
          <span>llama-3.3-70b-versatile</span>
        </div>
      </div>
    </aside>
  )
}
