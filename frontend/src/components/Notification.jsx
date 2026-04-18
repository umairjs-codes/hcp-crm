import React, { useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { clearNotification } from '../store/uiSlice'
import { CheckCircle, AlertCircle, X } from 'lucide-react'
import './Notification.css'

export default function Notification() {
  const dispatch = useDispatch()
  const notification = useSelector(s => s.ui.notification)

  useEffect(() => {
    if (notification) {
      const t = setTimeout(() => dispatch(clearNotification()), 3500)
      return () => clearTimeout(t)
    }
  }, [notification])

  if (!notification) return null

  const isSuccess = notification.type === 'success'

  return (
    <div className={`notification ${notification.type} fade-in`}>
      {isSuccess
        ? <CheckCircle size={16} />
        : <AlertCircle size={16} />
      }
      <span>{notification.message}</span>
      <button onClick={() => dispatch(clearNotification())}><X size={14} /></button>
    </div>
  )
}
