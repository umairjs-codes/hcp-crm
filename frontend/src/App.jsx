import React, { useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { fetchInteractions, fetchHCPs } from './store/interactionsSlice'
import Sidebar from './components/Sidebar'
import LogInteractionScreen from './components/LogInteractionScreen'
import HistoryScreen from './components/HistoryScreen'
import DashboardScreen from './components/DashboardScreen'
import EditModal from './components/EditModal'
import Notification from './components/Notification'
import './App.css'

export default function App() {
  const dispatch = useDispatch()
  const { activeView, editModal } = useSelector(s => s.ui)

  useEffect(() => {
    dispatch(fetchInteractions())
    dispatch(fetchHCPs())
  }, [dispatch])

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="app-main">
        {activeView === 'log' && <LogInteractionScreen />}
        {activeView === 'history' && <HistoryScreen />}
        {activeView === 'dashboard' && <DashboardScreen />}
      </main>
      {editModal && <EditModal />}
      <Notification />
    </div>
  )
}
