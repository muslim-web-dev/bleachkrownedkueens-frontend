import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { 
  Video, 
  VideoOff, 
  Mic, 
  MicOff, 
  Phone, 
  PhoneOff, 
  Users,
  Settings,
  Monitor,
  Search,
  SkipForward,
  MessageCircle,
  Heart,
  AlertTriangle
} from 'lucide-react'
import { io } from 'socket.io-client'
import rangiku1 from './assets/rangiku1.png'
import kkLogoSpin from './assets/kk-logo-spin.gif'
import './App.css'

// STUN servers for NAT traversal
const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ]
}

// Socket.IO connection
// const BACKEND_URL ="https://bleachkrownedkueens-backend-d2d0dd60a04a.herokuapp.com/"
const BACKEND_URL = window.location.hostname === 'localhost' ? 'http://localhost:5000' : ''
let socket = null

function App() {
  // State management
  const [localStream, setLocalStream] = useState(null)
  const [remoteStream, setRemoteStream] = useState(null)
  const [peerConnection, setPeerConnection] = useState(null)
  const [isConnected, setIsConnected] = useState(false)
  const [isVideoEnabled, setIsVideoEnabled] = useState(true)
  const [isAudioEnabled, setIsAudioEnabled] = useState(true)
  const [connectionStatus, setConnectionStatus] = useState('disconnected')
  
  // Socket and WebRTC state
  const [socketConnected, setSocketConnected] = useState(false)
  const [userId, setUserId] = useState('')
  const [currentRoom, setCurrentRoom] = useState(null)
  const [partnerId, setPartnerId] = useState('')
  
  // Random chat features
  const [isSearching, setIsSearching] = useState(false)
  const [onlineUsers, setOnlineUsers] = useState(0)
  const [currentPartner, setCurrentPartner] = useState(null)
  const [chatMessages, setChatMessages] = useState([])
  const [messageInput, setMessageInput] = useState('')
  const [interests, setInterests] = useState('')
  const [matchingWithInterests, setMatchingWithInterests] = useState(false)
  
  // Device selection state
  const [availableDevices, setAvailableDevices] = useState({
    videoInputs: [],
    audioInputs: []
  })
  const [selectedVideoDevice, setSelectedVideoDevice] = useState('')
  const [selectedAudioDevice, setSelectedAudioDevice] = useState('')
  const [showDeviceSettings, setShowDeviceSettings] = useState(false)

  // Refs for video elements
  const localVideoRef = useRef(null)
  const remoteVideoRef = useRef(null)
  const chatContainerRef = useRef(null)

  // Floating particles effect
  const [particles, setParticles] = useState([])

  useEffect(() => {
    // Generate floating particles
    const newParticles = []
    for (let i = 0; i < 20; i++) {
      newParticles.push({
        id: i,
        left: Math.random() * 100,
        top: Math.random() * 100,
        delay: Math.random() * 6
      })
    }
    setParticles(newParticles)

    // Initialize socket connection
    initializeSocket()

    // Enumerate devices on mount
    enumerateDevices()

    return () => {
      if (socket) {
        socket.disconnect()
      }
      if (localStream) {
        localStream.getTracks().forEach(track => track.stop())
      }
      if (peerConnection) {
        peerConnection.close()
      }
    }
  }, [])

  // Auto-scroll chat messages
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight
    }
  }, [chatMessages])

  // Initialize Socket.IO connection
  const initializeSocket = () => {
    socket = io(BACKEND_URL, {
      transports: ['polling', 'websocket'],
      upgrade: true,
      timeout: 20000,
      forceNew: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
      maxReconnectionAttempts: 5
    })

    socket.on('connect', () => {
      console.log('Connected to signaling server')
      setSocketConnected(true)
      
      // Generate user ID and join platform
      const newUserId = 'user_' + Math.random().toString(36).substr(2, 9)
      setUserId(newUserId)
      
      socket.emit('join_platform', {
        user_id: newUserId,
        interests: []
      })
    })

    socket.on('disconnect', () => {
      console.log('Disconnected from signaling server')
      setSocketConnected(false)
      setConnectionStatus('disconnected')
    })

    socket.on('joined_platform', (data) => {
      console.log('Joined platform:', data)
      setOnlineUsers(data.online_count)
    })

    socket.on('user_count_update', (data) => {
      setOnlineUsers(data.count)
    })

    socket.on('searching', () => {
      setIsSearching(true)
      setConnectionStatus('searching')
    })

    socket.on('match_found', async (data) => {
      console.log('Match found:', data)
      setIsSearching(false)
      setCurrentRoom(data.room_id)
      setPartnerId(data.partner.user_id)
      setCurrentPartner({
        name: data.partner.user_id,
        interests: data.partner.interests || [],
        connectedAt: new Date()
      })
      setConnectionStatus('connecting')
      
      // Initialize WebRTC connection
      await initializeWebRTC(data.room_id, true) // true = initiator
    })

    socket.on('webrtc_offer', async (data) => {
      console.log('Received WebRTC offer')
      if (peerConnection) {
        await peerConnection.setRemoteDescription(data.offer)
        const answer = await peerConnection.createAnswer()
        await peerConnection.setLocalDescription(answer)
        
        socket.emit('webrtc_answer', {
          room_id: currentRoom,
          answer: answer
        })
      }
    })

    socket.on('webrtc_answer', async (data) => {
      console.log('Received WebRTC answer')
      if (peerConnection) {
        await peerConnection.setRemoteDescription(data.answer)
      }
    })

    socket.on('webrtc_ice_candidate', async (data) => {
      console.log('Received ICE candidate')
      if (peerConnection && data.candidate) {
        await peerConnection.addIceCandidate(data.candidate)
      }
    })

    socket.on('receive_message', (data) => {
      setChatMessages(prev => [...prev, {
        ...data,
        sender: 'stranger'
      }])
    })

    socket.on('message_sent', (data) => {
      setChatMessages(prev => [...prev, {
        ...data,
        sender: 'you'
      }])
    })

    socket.on('partner_disconnected', () => {
      handlePartnerDisconnected()
    })

    socket.on('partner_skipped', () => {
      handlePartnerDisconnected()
    })

    socket.on('chat_ended', () => {
      handlePartnerDisconnected()
    })

    socket.on('banned', (data) => {
      alert('You have been banned: ' + data.reason)
      setConnectionStatus('banned')
    })

    socket.on('error', (data) => {
      console.error('Socket error:', data)
      setConnectionStatus('error')
    })
  }

  // Initialize WebRTC connection
  const initializeWebRTC = async (roomId, isInitiator) => {
    try {
      // Get local media stream
      if (!localStream) {
        await initializeMedia()
      }

      // Create peer connection
      const pc = new RTCPeerConnection(ICE_SERVERS)
      setPeerConnection(pc)

      // Add local stream to peer connection
      if (localStream) {
        localStream.getTracks().forEach(track => {
          pc.addTrack(track, localStream)
        })
      }

      // Handle remote stream
      pc.ontrack = (event) => {
        console.log('Received remote stream')
        setRemoteStream(event.streams[0])
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = event.streams[0]
        }
        setIsConnected(true)
        setConnectionStatus('connected')
      }

      // Handle ICE candidates
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('webrtc_ice_candidate', {
            room_id: roomId,
            candidate: event.candidate
          })
        }
      }

      // Handle connection state changes
      pc.onconnectionstatechange = () => {
        console.log('Connection state:', pc.connectionState)
        if (pc.connectionState === 'connected') {
          setIsConnected(true)
          setConnectionStatus('connected')
        } else if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
          setIsConnected(false)
          setConnectionStatus('disconnected')
        }
      }

      // If initiator, create offer
      if (isInitiator) {
        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)
        
        socket.emit('webrtc_offer', {
          room_id: roomId,
          offer: offer
        })
      }

    } catch (error) {
      console.error('Error initializing WebRTC:', error)
      setConnectionStatus('error')
    }
  }

  // Handle partner disconnection
  const handlePartnerDisconnected = () => {
    setIsConnected(false)
    setCurrentPartner(null)
    setCurrentRoom(null)
    setPartnerId('')
    setChatMessages([])
    setConnectionStatus('disconnected')
    setIsSearching(false)
    setMatchingWithInterests(false)
    
    if (remoteStream) {
      remoteStream.getTracks().forEach(track => track.stop())
      setRemoteStream(null)
    }
    
    if (peerConnection) {
      peerConnection.close()
      setPeerConnection(null)
    }
  }

  // Device management functions
  const enumerateDevices = async () => {
    try {
      // Request permissions first
      await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
        .then(stream => {
          // Stop the temporary stream
          stream.getTracks().forEach(track => track.stop())
        })
        .catch(err => console.log('Permission denied:', err))

      const devices = await navigator.mediaDevices.enumerateDevices()
      const videoInputs = devices.filter(device => device.kind === 'videoinput')
      const audioInputs = devices.filter(device => device.kind === 'audioinput')
      
      console.log('Video devices:', videoInputs)
      console.log('Audio devices:', audioInputs)
      
      setAvailableDevices({
        videoInputs,
        audioInputs
      })

      // Set default devices if none selected
      if (!selectedVideoDevice && videoInputs.length > 0) {
        setSelectedVideoDevice(videoInputs[0].deviceId)
      }
      if (!selectedAudioDevice && audioInputs.length > 0) {
        setSelectedAudioDevice(audioInputs[0].deviceId)
      }
    } catch (error) {
      console.error('Error enumerating devices:', error)
    }
  }

  const switchDevice = async (deviceId, deviceType) => {
    try {
      if (localStream) {
        // Stop current stream
        localStream.getTracks().forEach(track => track.stop())
      }

      // Get new stream with selected devices
      const constraints = {
        video: deviceType === 'video' ? 
          { deviceId: { exact: deviceId } } : 
          (selectedVideoDevice ? { deviceId: { exact: selectedVideoDevice } } : true),
        audio: deviceType === 'audio' ? 
          { deviceId: { exact: deviceId } } : 
          (selectedAudioDevice ? { deviceId: { exact: selectedAudioDevice } } : true)
      }

      const newStream = await navigator.mediaDevices.getUserMedia(constraints)
      setLocalStream(newStream)

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = newStream
      }

      // Update peer connection if active
      if (peerConnection && isConnected) {
        const videoTrack = newStream.getVideoTracks()[0]
        const audioTrack = newStream.getAudioTracks()[0]
        
        const videoSender = peerConnection.getSenders().find(s => 
          s.track && s.track.kind === 'video'
        )
        const audioSender = peerConnection.getSenders().find(s => 
          s.track && s.track.kind === 'audio'
        )

        if (videoSender && videoTrack) {
          await videoSender.replaceTrack(videoTrack)
        }
        if (audioSender && audioTrack) {
          await audioSender.replaceTrack(audioTrack)
        }
      }

      // Update selected device
      if (deviceType === 'video') {
        setSelectedVideoDevice(deviceId)
      } else {
        setSelectedAudioDevice(deviceId)
      }
    } catch (error) {
      console.error('Error switching device:', error)
      setConnectionStatus('error')
    }
  }

  // Initialize media stream
  const initializeMedia = async () => {
    try {
      setConnectionStatus('connecting')
      
      const constraints = {
        video: selectedVideoDevice ? 
          { deviceId: { exact: selectedVideoDevice } } : true,
        audio: selectedAudioDevice ? 
          { deviceId: { exact: selectedAudioDevice } } : true
      }
      
      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      setLocalStream(stream)
      
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream
      }
      
      setConnectionStatus('ready')
      return stream
    } catch (error) {
      console.error('Error accessing media devices:', error)
      setConnectionStatus('error')
      throw error
    }
  }

  // Start random chat
  const startRandomChat = async () => {
    if (!socketConnected) {
      alert('Not connected to server. Please refresh the page.')
      return
    }

    await initializeMedia()
    setMatchingWithInterests(false)
    socket.emit('find_match', { interests: [] })
  }

  // Start with interests
  const startWithInterests = async () => {
    if (!interests.trim()) return
    if (!socketConnected) {
      alert('Not connected to server. Please refresh the page.')
      return
    }

    await initializeMedia()
    setMatchingWithInterests(true)
    const interestList = interests.split(',').map(i => i.trim()).filter(i => i)
    socket.emit('find_match', { interests: interestList })
  }

  // Cancel search
  const cancelSearch = () => {
    if (socket) {
      socket.emit('cancel_search')
    }
    setIsSearching(false)
    setConnectionStatus('disconnected')
  }

  // Skip to next person
  const skipPartner = () => {
    if (currentRoom && socket) {
      socket.emit('skip_partner', { room_id: currentRoom })
    }
  }

  // Send chat message
  const sendMessage = () => {
    if (!messageInput.trim() || !isConnected || !currentRoom) return
    
    socket.emit('send_message', {
      room_id: currentRoom,
      message: messageInput
    })
    
    setMessageInput('')
  }

  // Toggle video
  const toggleVideo = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0]
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled
        setIsVideoEnabled(videoTrack.enabled)
      }
    }
  }

  // Toggle audio
  const toggleAudio = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0]
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled
        setIsAudioEnabled(audioTrack.enabled)
      }
    }
  }

  // End chat
  const endChat = () => {
    if (currentRoom && socket) {
      socket.emit('end_chat', { room_id: currentRoom })
    }
    
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop())
      setLocalStream(null)
    }
    
    handlePartnerDisconnected()
  }

  // Report user
  const reportUser = () => {
    if (partnerId && socket) {
      const reason = prompt('Please specify the reason for reporting this user:')
      if (reason) {
        fetch('/api/report', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            reporter_id: userId,
            reported_id: partnerId,
            reason: reason
          })
        })
        .then(response => response.json())
        .then(data => {
          alert('User reported successfully. Thank you for helping keep our platform safe.')
        })
        .catch(error => {
          console.error('Error reporting user:', error)
        })
      }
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

      <div className="container mx-auto px-4 py-8 relative z-10">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-6xl font-bold mb-4 kk-title-gradient">
            BLEACH: KROWNED KUEENS
          </h1>
          <p className="text-xl text-gray-300 mb-4">Random Video Chat</p>
          <div className="flex justify-center gap-4 flex-wrap">
            <Badge variant="outline" className="border-primary text-primary">
              <Monitor className="w-4 h-4 mr-2" />
              WebRTC Signaling Server
            </Badge>
            <Badge 
              variant={socketConnected ? 'default' : 'destructive'}
              className={socketConnected ? 'bg-green-600' : ''}
            >
              {socketConnected ? 'Connected' : 'Disconnected'}
            </Badge>
          </div>
        </div>

        {/* Connection Status */}
        <div className="text-center mb-6">
          <div className="flex justify-center items-center gap-4 mb-4 flex-wrap">
            <Badge 
              variant={connectionStatus === 'connected' ? 'default' : 'secondary'}
              className={connectionStatus === 'connected' ? 'bg-green-600' : ''}
            >
              Status: {connectionStatus.charAt(0).toUpperCase() + connectionStatus.slice(1).replace('_', ' ')}
            </Badge>
            
            <Badge variant="outline" className="border-green-500 text-green-400">
              <Users className="w-4 h-4 mr-1" />
              {onlineUsers} Online
            </Badge>

            {currentPartner && (
              <Badge variant="outline" className="border-blue-500 text-blue-400">
                <Heart className="w-4 h-4 mr-1" />
                Connected to {currentPartner.name}
              </Badge>
            )}
          </div>
        </div>

        {/* Interest Matching Section */}
        {!isConnected && !isSearching && (
          <Card className="kk-card mb-8">
            <CardHeader>
              <CardTitle className="text-primary flex items-center gap-2">
                <Search className="w-5 h-5" />
                Start Random Video Chat
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Button 
                  onClick={startRandomChat} 
                  className="kk-button h-12"
                  disabled={!socketConnected}
                >
                  <Video className="w-4 h-4 mr-2" />
                  Start Random Chat
                </Button>
                
                <div className="space-y-2">
                  <Input
                    value={interests}
                    onChange={(e) => setInterests(e.target.value)}
                    placeholder="Enter interests (e.g., anime, music, gaming...)"
                    className="bg-secondary"
                  />
                  <Button 
                    onClick={startWithInterests} 
                    className="kk-button w-full"
                    disabled={!interests.trim() || !socketConnected}
                  >
                    <Search className="w-4 h-4 mr-2" />
                    Find by Interests
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Searching Animation */}
        {isSearching && (
          <Card className="kk-card mb-8">
            <CardContent className="py-8">
              <div className="text-center">
                <div className="animate-spin w-12 h-12 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
                <p className="text-xl text-gray-300 mb-2">
                  {matchingWithInterests ? 'Finding someone with similar interests...' : 'Looking for a random chat partner...'}
                </p>
                <p className="text-sm text-gray-400">This may take a few moments</p>
                <Button 
                  onClick={cancelSearch} 
                  variant="destructive"
                  className="mt-4"
                >
                  Cancel Search
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Video Chat Interface */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Local Video */}
          <Card className="kk-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-primary">
                <Users className="w-5 h-5" />
                You
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="kk-video-container aspect-video relative">
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
                {/* Rangiku Matsumoto overlay */}
                <div className="absolute top-2 right-2 w-16 h-16 z-10">
                  <img 
                    src={rangiku1} 
                    alt="Rangiku Matsumoto" 
                    className="w-full h-full object-contain drop-shadow-lg"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Remote Video */}
          <Card className="kk-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-primary">
                <Users className="w-5 h-5" />
                {currentPartner ? currentPartner.name : 'Stranger'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="kk-video-container aspect-video relative">
                {isConnected ? (
                  <>
                    <video
                      ref={remoteVideoRef}
                      autoPlay
                      playsInline
                      className="w-full h-full object-cover"
                    />
                    {/* KK Logo overlay */}
                    <div className="absolute top-2 right-2 w-16 h-16 z-10">
                      <img 
                        src={kkLogoSpin} 
                        alt="KK Logo" 
                        className="w-full h-full object-contain drop-shadow-lg"
                      />
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gray-800 text-gray-400">
                    Waiting for connection...
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Chat Panel */}
          <Card className="kk-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-primary">
                <MessageCircle className="w-5 h-5" />
                Chat
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div 
                ref={chatContainerRef}
                className="h-64 overflow-y-auto p-4 space-y-2 bg-gray-900/50"
              >
                {chatMessages.length === 0 ? (
                  <p className="text-gray-400 text-center">No messages yet...</p>
                ) : (
                  chatMessages.map(msg => (
                    <div 
                      key={msg.id} 
                      className={`p-2 rounded max-w-xs ${
                        msg.sender === 'you' 
                          ? 'bg-primary text-white ml-auto' 
                          : msg.sender === 'system'
                          ? 'bg-blue-600 text-white mx-auto text-center text-sm'
                          : 'bg-gray-700 text-white'
                      }`}
                    >
                      <div className="text-xs opacity-75 mb-1">
                        {msg.sender === 'you' ? 'You:' : 'Stranger:'}
                      </div>
                      <p className="text-sm">{msg.message}</p>
                    </div>
                  ))
                )}
              </div>
              <div className="p-4 border-t border-gray-700">
                <div className="flex gap-2">
                  <Input
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    placeholder="Type a message..."
                    className="bg-secondary"
                    disabled={!isConnected}
                    onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  />
                  <Button 
                    onClick={sendMessage}
                    disabled={!isConnected || !messageInput.trim()}
                    className="kk-button"
                  >
                    Send
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Controls */}
        <div className="flex justify-center gap-4 mb-8 flex-wrap">
          <Button
            onClick={toggleVideo}
            variant={isVideoEnabled ? "default" : "secondary"}
            size="lg"
            className={`kk-button ${!isVideoEnabled ? 'opacity-50' : ''}`}
          >
            {isVideoEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
          </Button>
          
          <Button
            onClick={toggleAudio}
            variant={isAudioEnabled ? "default" : "secondary"}
            size="lg"
            className={`kk-button ${!isAudioEnabled ? 'opacity-50' : ''}`}
          >
            {isAudioEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </Button>

          <Button
            onClick={() => setShowDeviceSettings(!showDeviceSettings)}
            variant="outline"
            size="lg"
            className="border-primary text-primary hover:bg-primary hover:text-white"
          >
            <Settings className="w-5 h-5" />
          </Button>

          {isConnected && (
            <>
              <Button
                onClick={skipPartner}
                variant="outline"
                size="lg"
                className="border-yellow-500 text-yellow-500 hover:bg-yellow-500 hover:text-white"
              >
                <SkipForward className="w-5 h-5" />
              </Button>
              
              <Button
                onClick={reportUser}
                variant="outline"
                size="lg"
                className="border-red-500 text-red-500 hover:bg-red-500 hover:text-white"
              >
                <AlertTriangle className="w-5 h-5" />
              </Button>
              
              <Button
                onClick={endChat}
                variant="destructive"
                size="lg"
              >
                <PhoneOff className="w-5 h-5" />
              </Button>
            </>
          )}
        </div>

        {/* Device Settings Panel */}
        {showDeviceSettings && (
          <Card className="kk-card mb-8">
            <CardHeader>
              <CardTitle className="text-primary flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Device Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Camera Selection */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-300">
                  Camera:
                </label>
                <select
                  value={selectedVideoDevice}
                  onChange={(e) => switchDevice(e.target.value, 'video')}
                  className="w-full p-2 bg-secondary border border-gray-600 rounded-md text-white"
                >
                  {availableDevices.videoInputs.length === 0 ? (
                    <option value="">No cameras found</option>
                  ) : (
                    availableDevices.videoInputs.map(device => (
                      <option key={device.deviceId} value={device.deviceId}>
                        {device.label || `Camera ${device.deviceId.slice(0, 8)}...`}
                      </option>
                    ))
                  )}
                </select>
              </div>

              {/* Microphone Selection */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-300">
                  Microphone:
                </label>
                <select
                  value={selectedAudioDevice}
                  onChange={(e) => switchDevice(e.target.value, 'audio')}
                  className="w-full p-2 bg-secondary border border-gray-600 rounded-md text-white"
                >
                  {availableDevices.audioInputs.length === 0 ? (
                    <option value="">No microphones found</option>
                  ) : (
                    availableDevices.audioInputs.map(device => (
                      <option key={device.deviceId} value={device.deviceId}>
                        {device.label || `Microphone ${device.deviceId.slice(0, 8)}...`}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="flex justify-between">
                <Button
                  onClick={enumerateDevices}
                  variant="outline"
                  className="border-primary text-primary"
                >
                  Refresh Devices
                </Button>
                <Button
                  onClick={() => setShowDeviceSettings(false)}
                  variant="outline"
                  className="border-primary text-primary"
                >
                  Close
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* How it Works */}
        <Card className="kk-card">
          <CardHeader>
            <CardTitle className="text-primary flex items-center gap-2">
              <Monitor className="w-5 h-5" />
              How Random Video Chat Works
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center mx-auto mb-3">
                  <Search className="w-6 h-6 text-white" />
                </div>
                <h4 className="font-semibold text-primary mb-2">1. Start Chatting</h4>
                <p className="text-sm text-gray-300">
                  Click "Start Random Chat" or enter interests to find someone with similar hobbies
                </p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center mx-auto mb-3">
                  <Video className="w-6 h-6 text-white" />
                </div>
                <h4 className="font-semibold text-primary mb-2">2. Get Matched</h4>
                <p className="text-sm text-gray-300">
                  Our WebRTC signaling server connects you with someone online for real video chat
                </p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center mx-auto mb-3">
                  <SkipForward className="w-6 h-6 text-white" />
                </div>
                <h4 className="font-semibold text-primary mb-2">3. Skip or Chat</h4>
                <p className="text-sm text-gray-300">
                  Enjoy the conversation or skip to the next person anytime you want
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default App

