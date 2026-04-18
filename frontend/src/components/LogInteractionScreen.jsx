import React, { useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { setLogMode } from '../store/uiSlice'
import { showNotification } from '../store/uiSlice'
import { createInteraction, fetchInteractions } from '../store/interactionsSlice'
import { AlignLeft, MessageSquare, Sparkles } from 'lucide-react'
import InteractionForm from './InteractionForm'
import ChatInterface from './ChatInterface'
import './LogInteractionScreen.css'

export default function LogInteractionScreen() {
  const dispatch = useDispatch()
  const { logMode } = useSelector(s => s.ui)

  return (
    <div className="log-screen">
      {/* Header */}
      <div className="log-header">
        <div className="log-header-left">
          <h1 className="log-title">Log HCP Interaction</h1>
          <p className="log-subtitle">Record your healthcare professional engagement</p>
        </div>
        <div className="log-mode-toggle">
          <button
            className={`toggle-btn ${logMode === 'form' ? 'active' : ''}`}
            onClick={() => dispatch(setLogMode('form'))}
          >
            <AlignLeft size={15} />
            Structured Form
          </button>
          <button
            className={`toggle-btn ${logMode === 'chat' ? 'active' : ''}`}
            onClick={() => dispatch(setLogMode('chat'))}
          >
            <MessageSquare size={15} />
            AI Chat
            <span className="ai-pill"><Sparkles size={10} /> AI</span>
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="log-content">
        {logMode === 'form' ? (
          <InteractionForm />
        ) : (
          <ChatInterface />
        )}
      </div>
    </div>
  )
}
