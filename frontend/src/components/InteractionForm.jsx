import React, { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { createInteraction, fetchInteractions } from '../store/interactionsSlice'
import { showNotification } from '../store/uiSlice'
import {
  User, Calendar, Clock, Users, FileText,
  Package, Heart, CheckCircle, ArrowRight,
  Plus, Trash2, Save, ChevronDown
} from 'lucide-react'
import './InteractionForm.css'

const INTERACTION_TYPES = ['Meeting', 'Call', 'Email', 'Conference', 'Virtual']
const SENTIMENTS = [
  { value: 'positive', label: '😊 Positive', color: '#10B981' },
  { value: 'neutral', label: '😐 Neutral', color: '#6B7280' },
  { value: 'negative', label: '😟 Negative', color: '#EF4444' },
]

const defaultForm = {
  hcp_name: '',
  interaction_type: 'Meeting',
  interaction_date: new Date().toISOString().slice(0, 10),
  interaction_time: new Date().toTimeString().slice(0, 5),
  attendees: '',
  topics_discussed: '',
  materials_shared: '',
  samples_distributed: '',
  sentiment: 'neutral',
  outcomes: '',
  follow_up_actions: '',
}

export default function InteractionForm() {
  const dispatch = useDispatch()
  const { hcps, loading } = useSelector(s => s.interactions)
  const [form, setForm] = useState(defaultForm)
  const [submitting, setSubmitting] = useState(false)
  const [hcpSuggestions, setHcpSuggestions] = useState([])
  const [showHcpList, setShowHcpList] = useState(false)

  const set = (field, value) => setForm(prev => ({ ...prev, [field]: value }))

  const handleHcpInput = (val) => {
    set('hcp_name', val)
    if (val.length > 1) {
      setHcpSuggestions(hcps.filter(h =>
        h.name.toLowerCase().includes(val.toLowerCase())
      ).slice(0, 5))
      setShowHcpList(true)
    } else {
      setShowHcpList(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.hcp_name.trim()) {
      dispatch(showNotification({ type: 'error', message: 'Please enter an HCP name.' }))
      return
    }
    setSubmitting(true)
    try {
      const dateTime = `${form.interaction_date}T${form.interaction_time}:00`
      await dispatch(createInteraction({
        ...form,
        interaction_date: dateTime,
      }))
      dispatch(fetchInteractions())
      dispatch(showNotification({ type: 'success', message: `Interaction with ${form.hcp_name} logged successfully!` }))
      setForm(defaultForm)
    } catch (err) {
      dispatch(showNotification({ type: 'error', message: 'Failed to log interaction.' }))
    }
    setSubmitting(false)
  }

  return (
    <div className="form-wrapper">
      <form className="interaction-form" onSubmit={handleSubmit}>
        {/* Section 1: Core Details */}
        <div className="form-section">
          <div className="form-section-title">
            <User size={15} />
            Interaction Details
          </div>

          <div className="form-row two-col">
            {/* HCP Name */}
            <div className="form-group" style={{ position: 'relative' }}>
              <label className="form-label">HCP Name <span className="required">*</span></label>
              <input
                className="form-input"
                placeholder="Search or enter HCP name..."
                value={form.hcp_name}
                onChange={e => handleHcpInput(e.target.value)}
                onBlur={() => setTimeout(() => setShowHcpList(false), 150)}
                autoComplete="off"
              />
              {showHcpList && hcpSuggestions.length > 0 && (
                <div className="hcp-dropdown">
                  {hcpSuggestions.map(h => (
                    <div key={h.id} className="hcp-option" onMouseDown={() => {
                      set('hcp_name', h.name)
                      setShowHcpList(false)
                    }}>
                      <strong>{h.name}</strong>
                      <span>{h.specialty} · {h.hospital}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Interaction Type */}
            <div className="form-group">
              <label className="form-label">Interaction Type</label>
              <div className="select-wrapper">
                <select
                  className="form-input"
                  value={form.interaction_type}
                  onChange={e => set('interaction_type', e.target.value)}
                >
                  {INTERACTION_TYPES.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <ChevronDown size={14} className="select-icon" />
              </div>
            </div>
          </div>

          <div className="form-row two-col">
            <div className="form-group">
              <label className="form-label"><Calendar size={13} /> Date</label>
              <input
                className="form-input"
                type="date"
                value={form.interaction_date}
                onChange={e => set('interaction_date', e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label"><Clock size={13} /> Time</label>
              <input
                className="form-input"
                type="time"
                value={form.interaction_time}
                onChange={e => set('interaction_time', e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label"><Users size={13} /> Attendees</label>
            <input
              className="form-input"
              placeholder="Enter names or search..."
              value={form.attendees}
              onChange={e => set('attendees', e.target.value)}
            />
          </div>
        </div>

        {/* Section 2: Discussion */}
        <div className="form-section">
          <div className="form-section-title">
            <FileText size={15} />
            Discussion & Content
          </div>

          <div className="form-group">
            <label className="form-label">Topics Discussed</label>
            <textarea
              className="form-input form-textarea"
              rows={3}
              placeholder="Enter key discussion points..."
              value={form.topics_discussed}
              onChange={e => set('topics_discussed', e.target.value)}
            />
          </div>

          <div className="form-row two-col">
            <div className="form-group">
              <label className="form-label"><FileText size={13} /> Materials Shared</label>
              <input
                className="form-input"
                placeholder="Brochures, PDFs, studies..."
                value={form.materials_shared}
                onChange={e => set('materials_shared', e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label"><Package size={13} /> Samples Distributed</label>
              <input
                className="form-input"
                placeholder="Drug name, quantity..."
                value={form.samples_distributed}
                onChange={e => set('samples_distributed', e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Section 3: Sentiment + Outcomes */}
        <div className="form-section">
          <div className="form-section-title">
            <Heart size={15} />
            Sentiment & Outcomes
          </div>

          <div className="form-group">
            <label className="form-label">Observed HCP Sentiment</label>
            <div className="sentiment-row">
              {SENTIMENTS.map(s => (
                <label key={s.value} className={`sentiment-option ${form.sentiment === s.value ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="sentiment"
                    value={s.value}
                    checked={form.sentiment === s.value}
                    onChange={() => set('sentiment', s.value)}
                  />
                  {s.label}
                </label>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Outcomes</label>
            <textarea
              className="form-input form-textarea"
              rows={2}
              placeholder="Key outcomes or agreements..."
              value={form.outcomes}
              onChange={e => set('outcomes', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label"><ArrowRight size={13} /> Follow-up Actions</label>
            <textarea
              className="form-input form-textarea"
              rows={2}
              placeholder="Enter next steps or tasks..."
              value={form.follow_up_actions}
              onChange={e => set('follow_up_actions', e.target.value)}
            />
          </div>
        </div>

        <div className="form-actions">
          <button type="button" className="btn-secondary" onClick={() => setForm(defaultForm)}>
            <Trash2 size={15} /> Clear
          </button>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? (
              <><span className="spinner" /> Saving...</>
            ) : (
              <><Save size={15} /> Log Interaction</>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
