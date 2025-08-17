import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { User, Lock, AlertCircle, Sparkles, Users } from 'lucide-react'
import kkLogoSpin from '../assets/kk-logo-spin.gif'
import rangiku1 from '../assets/rangiku1.png'

function Login({ onLogin, onGuestLogin }) {
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [particles, setParticles] = useState([])
  const navigate = useNavigate()

  useEffect(() => {
    // Generate floating particles
    const newParticles = []
    for (let i = 0; i < 15; i++) {
      newParticles.push({
        id: i,
        left: Math.random() * 100,
        top: Math.random() * 100,
        delay: Math.random() * 6
      })
    }
    setParticles(newParticles)
  }, [])

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      // API endpoint URL
      const apiUrl = window.location.hostname === 'localhost' 
        ? 'http://localhost:5002/api/auth/login'
        : 'https://bleachkrownedkueens-backend-d2d0dd60a04a.herokuapp.com/api/auth/login'

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: formData.username,
          password: formData.password
        })
      })

      const data = await response.json()

      if (response.ok) {
        // Store user info and token
        localStorage.setItem('user', JSON.stringify(data.user))
        localStorage.setItem('token', data.token)
        
        onLogin(data.user)
        navigate('/')
      } else {
        setError(data.error || 'Login failed')
      }
    } catch (err) {
      console.error('Login error:', err)
      setError('Unable to connect to server. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleGuestLogin = () => {
    // Create a guest user object
    const guestUser = {
      id: `guest_${Date.now()}`,
      username: `Guest_${Math.floor(Math.random() * 10000)}`,
      isGuest: true
    }
    
    // Store guest info
    localStorage.setItem('user', JSON.stringify(guestUser))
    localStorage.setItem('isGuest', 'true')
    
    onGuestLogin(guestUser)
    navigate('/')
  }

  return (
    <div className="min-h-screen kk-gradient-bg relative overflow-hidden">
      {/* Floating Particles */}
      <div className="kk-particles">
        {particles.map(particle => (
          <div
            key={particle.id}
            className="kk-particle"
            style={{
              left: `${particle.left}%`,
              top: `${particle.top}%`,
              animationDelay: `${particle.delay}s`
            }}
          />
        ))}
      </div>

      <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          {/* Logo and Title */}
          <div className="text-center mb-8">
            <div className="w-24 h-24 mx-auto mb-4 relative">
              <img 
                src={kkLogoSpin} 
                alt="KK Logo" 
                className="w-full h-full object-contain animate-pulse"
              />
            </div>
            <h1 className="text-5xl font-bold mb-2 kk-title-gradient">
              KROWNED KUEENS
            </h1>
            <p className="text-gray-400 text-sm">BLEACH Video Chat Platform</p>
          </div>

          {/* Login Card */}
          <div className="bg-gray-900/80 backdrop-blur-md rounded-2xl border border-primary/20 shadow-2xl p-8">
            <div className="flex items-center gap-2 mb-6">
              <Sparkles className="w-5 h-5 text-primary" />
              <h2 className="text-2xl font-semibold text-white">Welcome Back</h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-3 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-red-400 flex-shrink-0" />
                  <span className="text-red-400 text-sm">{error}</span>
                </div>
              )}
              
              <div className="space-y-2">
                <label htmlFor="username" className="text-sm text-gray-300 font-medium">
                  Username
                </label>
                <div className="relative group">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-primary transition-colors" />
                  <input
                    id="username"
                    name="username"
                    type="text"
                    placeholder="Enter your username"
                    value={formData.username}
                    onChange={handleChange}
                    className="w-full pl-11 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none text-white placeholder-gray-500"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="password" className="text-sm text-gray-300 font-medium">
                  Password
                </label>
                <div className="relative group">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-primary transition-colors" />
                  <input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleChange}
                    className="w-full pl-11 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none text-white placeholder-gray-500"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center gap-2 text-gray-400 cursor-pointer">
                  <input type="checkbox" className="rounded border-gray-600 bg-gray-800" />
                  <span>Remember me</span>
                </label>
                <Link to="/forgot-password" className="text-primary hover:text-primary/80 transition-colors">
                  Forgot password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-gradient-to-r from-primary to-pink-600 hover:from-primary/90 hover:to-pink-600/90 text-white font-semibold rounded-lg shadow-lg transform transition-all hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Logging in...
                  </span>
                ) : (
                  'Login'
                )}
              </button>
            </form>

            <div className="mt-4">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-700"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-gray-900/80 text-gray-400">or</span>
                </div>
              </div>

              <button
                onClick={handleGuestLogin}
                className="mt-4 w-full py-3 px-4 bg-gray-800/50 hover:bg-gray-700/50 border border-gray-600 hover:border-gray-500 text-white font-semibold rounded-lg shadow-lg transform transition-all hover:scale-[1.02] flex items-center justify-center gap-2"
              >
                <Users className="h-5 w-5" />
                Continue as Guest
              </button>
            </div>

            <div className="mt-6 pt-6 border-t border-gray-700">
              <p className="text-center text-gray-400 text-sm">
                Don't have an account?{' '}
                <Link 
                  to="/register" 
                  className="text-primary hover:text-primary/80 font-semibold transition-colors"
                >
                  Sign up now
                </Link>
              </p>
            </div>
          </div>

          {/* Character Image */}
          <div className="absolute bottom-0 right-0 w-32 h-32 opacity-20 pointer-events-none">
            <img 
              src={rangiku1} 
              alt="Rangiku" 
              className="w-full h-full object-contain"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login