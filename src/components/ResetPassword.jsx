import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { Lock, AlertCircle, CheckCircle, Eye, EyeOff } from 'lucide-react'
import kkLogoSpin from '../assets/kk-logo-spin.gif'
import rangiku2 from '../assets/rangiku2.png'

function ResetPassword() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  
  const [formData, setFormData] = useState({
    password: '',
    confirmPassword: ''
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [particles, setParticles] = useState([])
  
  const token = searchParams.get('token')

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

    // Check if token exists
    if (!token) {
      setError('Invalid or missing reset token')
    }
  }, [token])

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
    setError('')
  }

  const validateForm = () => {
    if (!formData.password || !formData.confirmPassword) {
      setError('Please fill in all fields')
      return false
    }
    
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters')
      return false
    }
    
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match')
      return false
    }
    
    return true
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }

    if (!token) {
      setError('Invalid reset token')
      return
    }
    
    setLoading(true)

    try {
      // API endpoint URL
      const apiUrl = window.location.hostname === 'localhost' 
        ? 'http://localhost:5002/api/auth/reset-password'
        : 'https://bleachkrownedkueens-backend-d2d0dd60a04a.herokuapp.com/api/auth/reset-password'

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: token,
          password: formData.password
        })
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess(true)
        // Redirect to login after 3 seconds
        setTimeout(() => {
          navigate('/login')
        }, 3000)
      } else {
        setError(data.error || 'Failed to reset password')
      }
    } catch (err) {
      console.error('Reset password error:', err)
      setError('Unable to connect to server. Please try again.')
    } finally {
      setLoading(false)
    }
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
            <p className="text-gray-400 text-sm">Reset Your Password</p>
          </div>

          {/* Reset Password Card */}
          <div className="bg-gray-900/80 backdrop-blur-md rounded-2xl border border-primary/20 shadow-2xl p-8">
            {!success ? (
              <>
                <div className="mb-6">
                  <h2 className="text-2xl font-semibold text-white mb-2">Create New Password</h2>
                  <p className="text-gray-400 text-sm">
                    Enter your new password below. Make sure it's strong and memorable.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  {error && (
                    <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-3 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-red-400 flex-shrink-0" />
                      <span className="text-red-400 text-sm">{error}</span>
                    </div>
                  )}
                  
                  <div className="space-y-2">
                    <label htmlFor="password" className="text-sm text-gray-300 font-medium">
                      New Password
                    </label>
                    <div className="relative group">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-primary transition-colors" />
                      <input
                        id="password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Enter new password"
                        value={formData.password}
                        onChange={handleChange}
                        className="w-full pl-11 pr-11 py-3 bg-gray-800/50 border border-gray-700 rounded-lg focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none text-white placeholder-gray-500"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-300 transition-colors"
                      >
                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="confirmPassword" className="text-sm text-gray-300 font-medium">
                      Confirm New Password
                    </label>
                    <div className="relative group">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-primary transition-colors" />
                      <input
                        id="confirmPassword"
                        name="confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        placeholder="Confirm new password"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        className="w-full pl-11 pr-11 py-3 bg-gray-800/50 border border-gray-700 rounded-lg focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none text-white placeholder-gray-500"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-300 transition-colors"
                      >
                        {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>

                  <div className="text-sm text-gray-400">
                    <p className="mb-1">Password must:</p>
                    <ul className="list-disc list-inside space-y-1 text-xs">
                      <li className={formData.password.length >= 6 ? 'text-green-400' : ''}>
                        Be at least 6 characters long
                      </li>
                      <li className={formData.password && formData.password === formData.confirmPassword ? 'text-green-400' : ''}>
                        Match confirmation password
                      </li>
                    </ul>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !token}
                    className="w-full py-3 px-4 bg-gradient-to-r from-primary to-pink-600 hover:from-primary/90 hover:to-pink-600/90 text-white font-semibold rounded-lg shadow-lg transform transition-all hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <span className="flex items-center justify-center gap-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Resetting...
                      </span>
                    ) : (
                      'Reset Password'
                    )}
                  </button>
                </form>
              </>
            ) : (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-8 h-8 text-green-500" />
                </div>
                <h2 className="text-2xl font-semibold text-white mb-2">Password Reset Successful!</h2>
                <p className="text-gray-400 mb-6">
                  Your password has been successfully reset. You can now login with your new password.
                </p>
                <p className="text-gray-500 text-sm mb-4">
                  Redirecting to login page...
                </p>
                <Link 
                  to="/login" 
                  className="text-primary hover:text-primary/80 font-medium transition-colors"
                >
                  Go to Login Now
                </Link>
              </div>
            )}

            {!success && (
              <div className="mt-6 pt-6 border-t border-gray-700">
                <p className="text-center text-gray-400 text-sm">
                  Remember your password?{' '}
                  <Link 
                    to="/login" 
                    className="text-primary hover:text-primary/80 font-semibold transition-colors"
                  >
                    Login here
                  </Link>
                </p>
              </div>
            )}
          </div>

          {/* Character Image */}
          <div className="absolute bottom-0 left-0 w-32 h-32 opacity-20 pointer-events-none">
            <img 
              src={rangiku2} 
              alt="Rangiku" 
              className="w-full h-full object-contain"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default ResetPassword