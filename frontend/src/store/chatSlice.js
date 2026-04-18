import { createSlice } from '@reduxjs/toolkit'

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    messages: [],
    isTyping: false,
    sessionId: `session_${Date.now()}`,
    lastInteractionId: null,
    toolCallHistory: [],
  },
  reducers: {
    addMessage(state, action) {
      state.messages.push({ id: Date.now(), ...action.payload })
    },
    setTyping(state, action) {
      state.isTyping = action.payload
    },
    setLastInteractionId(state, action) {
      state.lastInteractionId = action.payload
    },
    addToolCall(state, action) {
      state.toolCallHistory.push(action.payload)
    },
    clearChat(state) {
      state.messages = []
      state.toolCallHistory = []
      state.lastInteractionId = null
    },
  },
})

export const { addMessage, setTyping, setLastInteractionId, addToolCall, clearChat } = chatSlice.actions
export default chatSlice.reducer
