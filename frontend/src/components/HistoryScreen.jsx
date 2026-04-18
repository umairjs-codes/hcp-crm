import React, { useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { openEditModal } from '../store/uiSlice'
import { deleteInteraction } from '../store/interactionsSlice'
import { showNotification } from '../store/uiSlice'
import {
  Search, Edit3, Trash2, Calendar, User,
  TrendingUp, TrendingDown, Minus, ChevronDown, ChevronUp, Filter
} from 'lucide-react'
import { format, parseISO } from 'date-fns'
import './HistoryScreen.css'

const SENTIMENT_CONFIG = {
  positive: { icon: TrendingUp, color: '#10B981', bg: '#ECFDF5', label: 'Positive' },
  neutral:  { icon: Minus,      color: '#6B7280', bg: '#F3F4F6', label: 'Neutral' },
  negative: { icon: TrendingDown, color: '#EF4444', bg: '#FEF2F2', label: 'Negative' },
}

function InteractionCard({ interaction }) {
  const dispatch = useDispatch()
  const [expanded, setExpanded] = useState(false)
  const s = SENTIMENT_CONFIG[interaction.sentiment || 'neutral']
  const SentIcon = s.icon

  const handleDelete = () => {
    if (confirm('Delete this interaction?')) {
      dispatch(deleteInteraction(interaction.id))
      dispatch(showNotification({ type: 'success', message: 'Interaction deleted.' }))
    }
  }

  return (
    <div className="interaction-card fade-in">
      <div className="card-header">
        <div className="card-header-left">
          <div className="card-hcp-avatar">
            {(interaction.hcp_name || 'U')[0].toUpperCase()}
          </div>
          <div>
            <div className="card-hcp-name">{interaction.hcp_name || 'Unknown HCP'}</div>
            <div className="card-meta">
              <span className="card-type-badge">{interaction.interaction_type}</span>
              <span className="card-date">
                <Calendar size={11} />
                {interaction.interaction_date
                  ? format(parseISO(interaction.interaction_date), 'dd MMM yyyy, h:mm a')
                  : '—'}
              </span>
            </div>
          </div>
        </div>
        <div className="card-header-right">
          <span className="sentiment-badge" style={{ background: s.bg, color: s.color }}>
            <SentIcon size={12} />
            {s.label}
          </span>
          <button className="icon-btn" onClick={() => dispatch(openEditModal(interaction))} title="Edit">
            <Edit3 size={14} />
          </button>
          <button className="icon-btn danger" onClick={handleDelete} title="Delete">
            <Trash2 size={14} />
          </button>
          <button className="icon-btn" onClick={() => setExpanded(!expanded)} title="Expand">
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      {interaction.ai_summary && (
        <div className="card-summary">{interaction.ai_summary}</div>
      )}

      {expanded && (
        <div className="card-expanded fade-in">
          {interaction.topics_discussed && (
            <div className="card-field">
              <span className="cf-label">Topics Discussed</span>
              <span className="cf-value">{interaction.topics_discussed}</span>
            </div>
          )}
          {interaction.attendees && (
            <div className="card-field">
              <span className="cf-label">Attendees</span>
              <span className="cf-value">{interaction.attendees}</span>
            </div>
          )}
          {interaction.materials_shared && (
            <div className="card-field">
              <span className="cf-label">Materials Shared</span>
              <span className="cf-value">{interaction.materials_shared}</span>
            </div>
          )}
          {interaction.samples_distributed && (
            <div className="card-field">
              <span className="cf-label">Samples Distributed</span>
              <span className="cf-value">{interaction.samples_distributed}</span>
            </div>
          )}
          {interaction.outcomes && (
            <div className="card-field">
              <span className="cf-label">Outcomes</span>
              <span className="cf-value">{interaction.outcomes}</span>
            </div>
          )}
          {interaction.follow_up_actions && (
            <div className="card-field">
              <span className="cf-label">Follow-up Actions</span>
              <span className="cf-value">{interaction.follow_up_actions}</span>
            </div>
          )}
          {interaction.ai_suggested_followups?.length > 0 && (
            <div className="card-field">
              <span className="cf-label">AI Suggested Follow-ups</span>
              <ul className="cf-list">
                {interaction.ai_suggested_followups.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="card-id">Interaction ID: #{interaction.id}</div>
        </div>
      )}
    </div>
  )
}

export default function HistoryScreen() {
  const { items, loading } = useSelector(s => s.interactions)
  const [search, setSearch] = useState('')
  const [filterSentiment, setFilterSentiment] = useState('all')
  const [filterType, setFilterType] = useState('all')

  const filtered = items.filter(i => {
    const matchSearch = !search ||
      (i.hcp_name || '').toLowerCase().includes(search.toLowerCase()) ||
      (i.topics_discussed || '').toLowerCase().includes(search.toLowerCase())
    const matchSentiment = filterSentiment === 'all' || i.sentiment === filterSentiment
    const matchType = filterType === 'all' || i.interaction_type === filterType
    return matchSearch && matchSentiment && matchType
  })

  const types = [...new Set(items.map(i => i.interaction_type).filter(Boolean))]

  return (
    <div className="history-screen">
      <div className="history-header">
        <div>
          <h1 className="log-title">Interaction History</h1>
          <p className="log-subtitle">{items.length} interactions recorded</p>
        </div>
      </div>

      <div className="history-filters">
        <div className="search-box">
          <Search size={15} />
          <input
            placeholder="Search by HCP name or topics..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <Filter size={13} />
          <select value={filterSentiment} onChange={e => setFilterSentiment(e.target.value)}>
            <option value="all">All Sentiments</option>
            <option value="positive">Positive</option>
            <option value="neutral">Neutral</option>
            <option value="negative">Negative</option>
          </select>
          <select value={filterType} onChange={e => setFilterType(e.target.value)}>
            <option value="all">All Types</option>
            {types.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>

      <div className="history-list">
        {loading ? (
          <div className="history-empty">Loading interactions...</div>
        ) : filtered.length === 0 ? (
          <div className="history-empty">
            {search ? 'No interactions match your search.' : 'No interactions logged yet. Start by logging one!'}
          </div>
        ) : (
          filtered.map(i => <InteractionCard key={i.id} interaction={i} />)
        )}
      </div>
    </div>
  )
}
