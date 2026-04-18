import React, { useState, useRef, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { addMessage, setTyping, addToolCall, setLastInteractionId } from '../store/chatSlice'
import { fetchInteractions } from '../store/interactionsSlice'
import { showNotification } from '../store/uiSlice'
import axios from 'axios'
import {
  Send, Sparkles, Bot, User, Zap, CheckCircle,
  AlertCircle, Trash2, ClipboardList, ChevronDown, ChevronUp
} from 'lucide-react'
import './ChatInterface.css'

const QUICK_PROMPTS = [
  'Met Dr. Sarah Johnson today – she was interested in our oncology portfolio and requested Phase III data',
  'Get interaction history for Dr. Patel',
  'Suggest follow-ups for Dr. Sharma after our last meeting about CardioSync',
  'Analyze sentiment for interaction ID 1',
  'Edit interaction 1: change sentiment to positive',
]

const TOOL_ICONS = {
  log_interaction: '📝',
  edit_interaction: '✏️',
  get_hcp_history: '📋',
  suggest_followups: '💡',
  analyze_sentiment: '🔍',
}

function ToolCallBadge({ toolCall }) {
  const [expanded, setExpanded] = useState(false)
  const tool = toolCall.tool || 'tool'
  const result = toolCall.result || {}

  return (
    <div className="tool-badge">
      <div className="tool-badge-header" onClick={() => setExpanded(!expanded)}>
        <span className="tool-icon">{TOOL_ICONS[tool] || '🔧'}</span>
        <span className="tool-name">{tool.replace(/_/g, ' ')}</span>
        {result.success !== false ? (
          <CheckCircle size={13} className="tool-success" />
        ) : (
          <AlertCircle size={13} className="tool-error" />
        )}
        <span className="tool-msg truncate">{result.message || ''}</span>
        {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
      </div>
      {expanded && (
        <div className="tool-result-json">
          <pre>{JSON.stringify(result, null, 2)}</pre>
        </div>
      )}
    </div>
  )
}

function Message({ msg }) {
  const isUser = msg.role === 'user'
  const isSystem = msg.role === 'system'

  if (isSystem) {
    return (
      <div className="chat-system-msg">
        <Sparkles size={13} />
        {msg.content}
      </div>
    )
  }

  return (
    <div className={`chat-message ${isUser ? 'user' : 'assistant'} fade-in`}>
      <div className="msg-avatar">
        {isUser ? <User size={14} /> : <Bot size={14} />}
      </div>
      <div className="msg-body">
        {msg.toolCalls && msg.toolCalls.length > 0 && (
          <div className="tool-calls-list">
            {msg.toolCalls.map((tc, i) => <ToolCallBadge key={i} toolCall={tc} />)}
          </div>
        )}
        {msg.content && (
          <div className="msg-text">
            {msg.content.split('\n').map((line, i) => (
              <span key={i}>{line}{i < msg.content.split('\n').length - 1 && <br />}</span>
            ))}
          </div>
        )}
        <div className="msg-time">{msg.time}</div>
      </div>
    </div>
  )
}

function TypingIndicator() {
  return (
    <div className="chat-message assistant fade-in">
      <div className="msg-avatar"><Bot size={14} /></div>
      <div className="msg-body">
        <div className="typing-indicator">
          <span /><span /><span />
        </div>
      </div>
    </div>
  )
}

export default function ChatInterface() {
  const dispatch = useDispatch()
  const { messages, isTyping, sessionId } = useSelector(s => s.chat)
  const [input, setInput] = useState('')
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  useEffect(() => {
    if (messages.length === 0) {
      dispatch(addMessage({
        role: 'system',
        content: 'AI Agent ready. Describe an HCP interaction or ask me to look up history, suggest follow-ups, or analyze sentiment.',
        time: now()
      }))
    }
  }, [])

  function now() {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const sendMessage = async (text) => {
    const userMsg = text || input.trim()
    if (!userMsg) return

    dispatch(addMessage({ role: 'user', content: userMsg, time: now() }))
    setInput('')
    dispatch(setTyping(true))

    try {
      const res = await axios.post('/api/agent/chat', {
        message: userMsg,
        session_id: sessionId,
      })

      const { response, tool_calls, interaction_id } = res.data

      if (interaction_id) {
        dispatch(setLastInteractionId(interaction_id))
        dispatch(fetchInteractions())
      }

      dispatch(addMessage({
        role: 'assistant',
        content: response,
        toolCalls: tool_calls || [],
        time: now()
      }))

      if (tool_calls?.length) {
        tool_calls.forEach(tc => dispatch(addToolCall(tc)))
      }

    } catch (err) {
      dispatch(addMessage({
        role: 'assistant',
        content: '⚠️ Connection error. Please check the backend server is running.',
        time: now()
      }))
    } finally {
      dispatch(setTyping(false))
    }
  }

  return (
    <div className="chat-wrapper">
      {/* Messages */}
      <div className="chat-messages">
        {messages.map(msg => <Message key={msg.id} msg={msg} />)}
        {isTyping && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick prompts */}
      {messages.length <= 1 && (
        <div className="quick-prompts">
          <div className="quick-prompts-label"><Zap size={12} /> Quick examples</div>
          <div className="quick-prompts-list">
            {QUICK_PROMPTS.map((p, i) => (
              <button key={i} className="quick-prompt-btn" onClick={() => sendMessage(p)}>
                {p.length > 60 ? p.slice(0, 60) + '…' : p}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="chat-input-area">
        <div className="chat-input-wrapper">
          <textarea
            ref={inputRef}
            className="chat-input"
            placeholder='Describe interaction... e.g. "Met Dr. Smith today, discussed Product X efficacy, positive sentiment"'
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                sendMessage()
              }
            }}
            rows={2}
          />
          <div className="chat-input-actions">
            <button className="clear-chat-btn" onClick={() => dispatch({ type: 'chat/clearChat' })} title="Clear chat">
              <Trash2 size={15} />
            </button>
            <button
              className="send-btn"
              onClick={() => sendMessage()}
              disabled={!input.trim() || isTyping}
            >
              <Send size={15} />
              {isTyping ? 'Thinking...' : 'Send'}
            </button>
          </div>
        </div>
        <div className="chat-footer-note">
          <Sparkles size={11} />
          Powered by LangGraph +llama-3.3-70b-versatile · Press Enter to send
        </div>
      </div>
    </div>
  )
}
