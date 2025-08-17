import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Mail, AlertCircle, ArrowLeft, CheckCircle, Key } from 'lucide-react'
import kkLogoSpin from '../assets/kk-logo-spin.gif'
import rangiku1 from '../assets/rangiku1.png'

function ForgotPassword() {
  const [step, setStep] = useState('email') // 'email', 'otp', 'password'
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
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

  const handleEmailSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    if (!email) {
      setError('Please enter your email address')
      setLoading(false)
      return
    }

    if (!email.includes('@')) {
      setError('Please enter a valid email address')
      setLoading(false)
      return
    }

    try {
      const apiUrl = window.location.hostname === 'localhost' 
        ? 'http://localhost:5002/api/auth/forgot-password'
        : 'https://bleachkrownedkueens-backend-d2d0dd60a04a.herokuapp.com/api/auth/forgot-password'

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email })
      })

      const data = await response.json()

      if (response.ok) {
        setStep('otp')
      } else if (response.status === 429) {
        setError('Please wait 2 minutes before requesting another code')
      } else {
        setError(data.error || 'Failed to send reset code')
      }
    } catch (err) {
      console.error('Forgot password error:', err)
      setError('Unable to connect to server. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleOtpSubmit = async (e) => {
    e.preventDefault()
    setError('')
    
    if (!otp || otp.length !== 6) {
      setError('Please enter a valid 6-digit code')
      return
    }

    setStep('password')
  }

  const handlePasswordReset = async (e) => {
    e.preventDefault()
    setError('')
    
    if (!password || !confirmPassword) {
      setError('Please fill in all fields')
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    setLoading(true)

    try {
      const apiUrl = window.location.hostname === 'localhost' 
        ? 'http://localhost:5002/api/auth/verify-otp'
        : 'https://bleachkrownedkueens-backend-d2d0dd60a04a.herokuapp.com/api/auth/verify-otp'

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          email,
          otp,
          password
        })
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess(true)
        setTimeout(() => {
          navigate('/login')
        }, 3000)
      } else {
        setError(data.error || 'Failed to reset password')
        if (data.error && data.error.includes('expired')) {
          setStep('email')
        }
      }
    } catch (err) {
      console.error('Password reset error:', err)
      setError('Unable to connect to server. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const renderEmailStep = () => (
    <>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-white mb-2">Forgot Password?</h2>
        <p className="text-gray-400 text-sm">
          No worries! Enter your email address and we'll send you a verification code.
        </p>
      </div>

      <form onSubmit={handleEmailSubmit} className="space-y-5">
        {error && (
          <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-3 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-400 flex-shrink-0" />
            <span className="text-red-400 text-sm">{error}</span>
          </div>
        )}
        
        <div className="space-y-2">
          <label htmlFor="email" className="text-sm text-gray-300 font-medium">
            Email Address
          </label>
          <div className="relative group">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-primary transition-colors" />
            <input
              id="email"
              name="email"
              type="email"
              placeholder="Enter your registered email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none text-white placeholder-gray-500"
              required
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 px-4 bg-gradient-to-r from-primary to-pink-600 hover:from-primary/90 hover:to-pink-600/90 text-white font-semibold rounded-lg shadow-lg transform transition-all hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Sending...
            </span>
          ) : (
            'Send Verification Code'
          )}
        </button>
      </form>
    </>
  )

  const renderOtpStep = () => (
    <>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-white mb-2">Enter Verification Code</h2>
        <p className="text-gray-400 text-sm">
          We've sent a 6-digit code to <span className="text-primary">{email}</span>
        </p>
      </div>

      <form onSubmit={handleOtpSubmit} className="space-y-5">
        {error && (
          <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-3 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-400 flex-shrink-0" />
            <span className="text-red-400 text-sm">{error}</span>
          </div>
        )}
        
        <div className="space-y-2">
          <label htmlFor="otp" className="text-sm text-gray-300 font-medium">
            Verification Code
          </label>
          <div className="relative group">
            <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-primary transition-colors" />
            <input
              id="otp"
              name="otp"
              type="text"
              placeholder="Enter 6-digit code"
              value={otp}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '').slice(0, 6)
                setOtp(value)
              }}
              className="w-full pl-11 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none text-white placeholder-gray-500 text-center text-2xl tracking-widest font-mono"
              maxLength="6"
              required
            />
          </div>
          <p className="text-xs text-gray-500 text-center">
            Code expires in 15 minutes
          </p>
        </div>

        <button
          type="submit"
          disabled={loading || otp.length !== 6}
          className="w-full py-3 px-4 bg-gradient-to-r from-primary to-pink-600 hover:from-primary/90 hover:to-pink-600/90 text-white font-semibold rounded-lg shadow-lg transform transition-all hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Verify Code
        </button>

        <button
          type="button"
          onClick={() => {
            setStep('email')
            setOtp('')
            setError('')
          }}
          className="w-full text-gray-400 hover:text-primary transition-colors text-sm"
        >
          Didn't receive code? Send again
        </button>
      </form>
    </>
  )

  const renderPasswordStep = () => (
    <>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-white mb-2">Create New Password</h2>
        <p className="text-gray-400 text-sm">
          Enter your new password below
        </p>
      </div>

      <form onSubmit={handlePasswordReset} className="space-y-5">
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
          <input
            id="password"
            name="password"
            type="password"
            placeholder="Enter new password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none text-white placeholder-gray-500"
            required
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="confirmPassword" className="text-sm text-gray-300 font-medium">
            Confirm Password
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none text-white placeholder-gray-500"
            required
          />
        </div>

        <button
          type="submit"
          disabled={loading}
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
  )

  const renderSuccess = () => (
    <div className="text-center py-8">
      <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
        <CheckCircle className="w-8 h-8 text-green-500" />
      </div>
      <h2 className="text-2xl font-semibold text-white mb-2">Password Reset Successful!</h2>
      <p className="text-gray-400 mb-6">
        Your password has been successfully reset.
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
  )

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
            <p className="text-gray-400 text-sm">Password Recovery</p>
          </div>

          {/* Card */}
          <div className="bg-gray-900/80 backdrop-blur-md rounded-2xl border border-primary/20 shadow-2xl p-8">
            {success ? renderSuccess() : (
              <>
                {step === 'email' && renderEmailStep()}
                {step === 'otp' && renderOtpStep()}
                {step === 'password' && renderPasswordStep()}
              </>
            )}

            {!success && (
              <div className="mt-6 pt-6 border-t border-gray-700">
                <div className="flex items-center justify-between text-sm">
                  <Link 
                    to="/login" 
                    className="text-gray-400 hover:text-primary transition-colors flex items-center gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Login
                  </Link>
                  <Link 
                    to="/register" 
                    className="text-gray-400 hover:text-primary transition-colors"
                  >
                    Create account
                  </Link>
                </div>
              </div>
            )}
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

export default ForgotPassword