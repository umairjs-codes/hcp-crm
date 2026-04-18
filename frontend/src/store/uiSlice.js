import { createSlice } from '@reduxjs/toolkit'

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    activeView: 'log', // 'log' | 'history' | 'dashboard'
    logMode: 'form',   // 'form' | 'chat'
    sidebarOpen: true,
    editModal: null,   // interaction object or null
    notification: null,
  },
  reducers: {
    setActiveView(state, action) { state.activeView = action.payload },
    setLogMode(state, action) { state.logMode = action.payload },
    toggleSidebar(state) { state.sidebarOpen = !state.sidebarOpen },
    openEditModal(state, action) { state.editModal = action.payload },
    closeEditModal(state) { state.editModal = null },
    showNotification(state, action) { state.notification = action.payload },
    clearNotification(state) { state.notification = null },
  },
})

export const {
  setActiveView, setLogMode, toggleSidebar,
  openEditModal, closeEditModal, showNotification, clearNotification
} = uiSlice.actions
export default uiSlice.reducer
