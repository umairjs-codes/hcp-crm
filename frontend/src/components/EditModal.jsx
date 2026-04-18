import React, { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { closeEditModal, showNotification } from '../store/uiSlice'
import { updateInteraction } from '../store/interactionsSlice'
import { X, Save } from 'lucide-react'
import './EditModal.css'

export default function EditModal() {
  const dispatch = useDispatch()
  const interaction = useSelector(s => s.ui.editModal)
  const [form, setForm] = useState({
    hcp_name: interaction?.hcp_name || '',
    interaction_type: interaction?.interaction_type || 'Meeting',
    topics_discussed: interaction?.topics_discussed || '',
    materials_shared: interaction?.materials_shared || '',
    samples_distributed: interaction?.samples_distributed || '',
    sentiment: interaction?.sentiment || 'neutral',
    outcomes: interaction?.outcomes || '',
    follow_up_actions: interaction?.follow_up_actions || '',
  })
  const [saving, setSaving] = useState(false)

  const set = (field, value) => setForm(prev => ({ ...prev, [field]: value }))

  const handleSave = async () => {
    setSaving(true)
    try {
      await dispatch(updateInteraction({ id: interaction.id, data: form }))
      dispatch(showNotification({ type: 'success', message: 'Interaction updated successfully!' }))
      dispatch(closeEditModal())
    } catch {
      dispatch(showNotification({ type: 'error', message: 'Update failed.' }))
    }
    setSaving(false)
  }

  return (
    <div className="modal-overlay" onClick={() => dispatch(closeEditModal())}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Edit Interaction #{interaction?.id}</h2>
          <button className="modal-close" onClick={() => dispatch(closeEditModal())}><X size={18} /></button>
        </div>
        <div className="modal-body">
          {[
            { label: 'HCP Name', field: 'hcp_name', type: 'text' },
            { label: 'Topics Discussed', field: 'topics_discussed', type: 'textarea' },
            { label: 'Materials Shared', field: 'materials_shared', type: 'text' },
            { label: 'Samples Distributed', field: 'samples_distributed', type: 'text' },
            { label: 'Outcomes', field: 'outcomes', type: 'textarea' },
            { label: 'Follow-up Actions', field: 'follow_up_actions', type: 'textarea' },
          ].map(({ label, field, type }) => (
            <div key={field} className="modal-field">
              <label>{label}</label>
              {type === 'textarea' ? (
                <textarea value={form[field]} onChange={e => set(field, e.target.value)} rows={2} />
              ) : (
                <input type="text" value={form[field]} onChange={e => set(field, e.target.value)} />
              )}
            </div>
          ))}
          <div className="modal-field">
            <label>Sentiment</label>
            <select value={form.sentiment} onChange={e => set('sentiment', e.target.value)}>
              <option value="positive">😊 Positive</option>
              <option value="neutral">😐 Neutral</option>
              <option value="negative">😟 Negative</option>
            </select>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={() => dispatch(closeEditModal())}>Cancel</button>
          <button className="btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : <><Save size={14} /> Save Changes</>}
          </button>
        </div>
      </div>
    </div>
  )
}
