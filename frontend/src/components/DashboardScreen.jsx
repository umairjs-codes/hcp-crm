import React from 'react'
import { useSelector } from 'react-redux'
import { TrendingUp, TrendingDown, Minus, Users, Activity, Calendar, Zap } from 'lucide-react'
import './DashboardScreen.css'

export default function DashboardScreen() {
  const { items } = useSelector(s => s.interactions)

  const total = items.length
  const positive = items.filter(i => i.sentiment === 'positive').length
  const neutral  = items.filter(i => i.sentiment === 'neutral').length
  const negative = items.filter(i => i.sentiment === 'negative').length

  const typeCounts = {}
  items.forEach(i => {
    typeCounts[i.interaction_type || 'Unknown'] = (typeCounts[i.interaction_type || 'Unknown'] || 0) + 1
  })

  const hcpCounts = {}
  items.forEach(i => {
    const name = i.hcp_name || 'Unknown'
    hcpCounts[name] = (hcpCounts[name] || 0) + 1
  })
  const topHcps = Object.entries(hcpCounts).sort((a,b) => b[1]-a[1]).slice(0, 5)

  const recent = items.slice(0, 5)

  return (
    <div className="dashboard-screen">
      <div className="dashboard-header">
        <h1 className="log-title">Dashboard</h1>
        <p className="log-subtitle">HCP engagement overview</p>
      </div>

      <div className="dashboard-content">
        {/* Stats Row */}
        <div className="stats-row">
          {[
            { label: 'Total Interactions', value: total, icon: Activity, color: '#2563EB', bg: '#EFF6FF' },
            { label: 'Positive Sentiment', value: positive, icon: TrendingUp, color: '#10B981', bg: '#ECFDF5' },
            { label: 'Neutral Sentiment', value: neutral, icon: Minus, color: '#6B7280', bg: '#F3F4F6' },
            { label: 'Negative Sentiment', value: negative, icon: TrendingDown, color: '#EF4444', bg: '#FEF2F2' },
          ].map((stat, i) => (
            <div key={i} className="stat-card">
              <div className="stat-icon" style={{ background: stat.bg, color: stat.color }}>
                <stat.icon size={20} />
              </div>
              <div className="stat-value">{stat.value}</div>
              <div className="stat-label">{stat.label}</div>
            </div>
          ))}
        </div>

        <div className="dashboard-grid">
          {/* Sentiment Chart */}
          <div className="dash-card">
            <div className="dash-card-title">Sentiment Breakdown</div>
            {total === 0 ? <div className="empty-state">No data yet</div> : (
              <div className="sentiment-bars">
                {[
                  { label: 'Positive', count: positive, color: '#10B981', bg: '#ECFDF5' },
                  { label: 'Neutral',  count: neutral,  color: '#6B7280', bg: '#F3F4F6' },
                  { label: 'Negative', count: negative, color: '#EF4444', bg: '#FEF2F2' },
                ].map(s => (
                  <div key={s.label} className="sentiment-bar-row">
                    <span className="sbar-label">{s.label}</span>
                    <div className="sbar-track">
                      <div
                        className="sbar-fill"
                        style={{
                          width: total ? `${(s.count/total)*100}%` : '0%',
                          background: s.color,
                        }}
                      />
                    </div>
                    <span className="sbar-count">{s.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Interaction Types */}
          <div className="dash-card">
            <div className="dash-card-title">By Interaction Type</div>
            {Object.keys(typeCounts).length === 0 ? <div className="empty-state">No data yet</div> : (
              <div className="type-list">
                {Object.entries(typeCounts).sort((a,b) => b[1]-a[1]).map(([type, count]) => (
                  <div key={type} className="type-item">
                    <span className="type-name">{type}</span>
                    <div className="type-bar-track">
                      <div className="type-bar-fill" style={{ width: `${(count/total)*100}%` }} />
                    </div>
                    <span className="type-count">{count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Top HCPs */}
          <div className="dash-card">
            <div className="dash-card-title"><Users size={14} /> Top HCPs by Interactions</div>
            {topHcps.length === 0 ? <div className="empty-state">No data yet</div> : (
              <div className="top-hcps">
                {topHcps.map(([name, count], i) => (
                  <div key={name} className="top-hcp-row">
                    <span className="top-hcp-rank">#{i+1}</span>
                    <div className="top-hcp-avatar">{name[0].toUpperCase()}</div>
                    <span className="top-hcp-name">{name}</span>
                    <span className="top-hcp-count">{count} interaction{count !== 1 ? 's' : ''}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div className="dash-card">
            <div className="dash-card-title"><Calendar size={14} /> Recent Activity</div>
            {recent.length === 0 ? <div className="empty-state">No interactions yet</div> : (
              <div className="recent-list">
                {recent.map(i => {
                  const s = { positive: '#10B981', neutral: '#9CA3AF', negative: '#EF4444' }
                  return (
                    <div key={i.id} className="recent-item">
                      <div className="recent-dot" style={{ background: s[i.sentiment || 'neutral'] }} />
                      <div>
                        <div className="recent-hcp">{i.hcp_name || 'Unknown'}</div>
                        <div className="recent-meta">{i.interaction_type} · {i.interaction_date ? new Date(i.interaction_date).toLocaleDateString() : '—'}</div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
