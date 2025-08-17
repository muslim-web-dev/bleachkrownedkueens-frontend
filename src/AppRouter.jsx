import { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import App from './App'
import Login from './components/Login'
import Register from './components/Register'
import ForgotPassword from './components/ForgotPassword'
import ResetPassword from './components/ResetPassword'

function AppRouter() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check if user is already logged in (including guest users)
    const storedUser = localStorage.getItem('user')
    const token = localStorage.getItem('token')
    const isGuest = localStorage.getItem('isGuest')
    
    if (storedUser && (token || isGuest)) {
      // Set user (either authenticated or guest)
      setUser(JSON.parse(storedUser))
    }
    setLoading(false)
  }, [])

  const handleLogin = (userData) => {
    setUser(userData)
  }

  const handleGuestLogin = (guestData) => {
    setUser(guestData)
  }

  const handleLogout = () => {
    localStorage.removeItem('user')
    localStorage.removeItem('token')
    localStorage.removeItem('isGuest')
    setUser(null)
  }

  if (loading) {
    return (
      <div className="min-h-screen kk-gradient-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-300">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <Router>
      <Routes>
        <Route 
          path="/login" 
          element={
            user ? <Navigate to="/" replace /> : <Login onLogin={handleLogin} onGuestLogin={handleGuestLogin} />
          } 
        />
        <Route 
          path="/register" 
          element={
            user ? <Navigate to="/" replace /> : <Register onLogin={handleLogin} onGuestLogin={handleGuestLogin} />
          } 
        />
        <Route 
          path="/forgot-password" 
          element={
            user ? <Navigate to="/" replace /> : <ForgotPassword />
          } 
        />
        <Route 
          path="/reset-password" 
          element={
            user ? <Navigate to="/" replace /> : <ResetPassword />
          } 
        />
        <Route 
          path="/" 
          element={
            user ? <App user={user} onLogout={handleLogout} /> : <Navigate to="/login" replace />
          } 
        />
      </Routes>
    </Router>
  )
}

export default AppRouter