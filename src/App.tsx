import { useEffect, useRef, useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Heart, Play, Pause, ArrowsClockwise, Trophy, SpeakerHigh, SpeakerSlash, Target, Translate } from '@phosphor-icons/react'
import { motion, AnimatePresence } from 'framer-motion'
import { type Language, getTranslations } from '@/i18n/translations'

interface Block {
  x: number
  y: number
  width: number
  height: number
  color: string
  points: number
  active: boolean
  hasPowerUp?: boolean
  powerUpType?: 'multiball' | 'expandPaddle' | 'shrinkPaddle' | 'speedUp' | 'slowDown'
}

interface Ball {
  x: number
  y: number
  dx: number
  dy: number
  radius: number
  speed: number
  id: number
}

interface Paddle {
  x: number
  y: number
  width: number
  height: number
  normalWidth: number
}

interface Particle {
  x: number
  y: number
  dx: number
  dy: number
  life: number
  color: string
}

interface PowerUp {
  x: number
  y: number
  dy: number
  width: number
  height: number
  type: 'multiball' | 'expandPaddle' | 'shrinkPaddle' | 'speedUp' | 'slowDown'
  active: boolean
  icon: string
  color: string
}

const BLOCK_COLORS = [
  { color: 'oklch(0.85 0.18 95)', points: 50, name: 'yellow' },
  { color: 'oklch(0.6 0.22 300)', points: 30, name: 'purple' },
  { color: 'oklch(0.75 0.20 140)', points: 10, name: 'green' },
]

const getPowerUpTypes = (language: Language) => {
  const t = getTranslations(language)
  return [
    { type: 'multiball' as const, icon: '●●●', color: 'oklch(0.75 0.20 140)', name: t.powerUp.multiball },
    { type: 'expandPaddle' as const, icon: '◄═►', color: 'oklch(0.7 0.15 200)', name: t.powerUp.expandPaddle },
    { type: 'shrinkPaddle' as const, icon: '◄─►', color: 'oklch(0.55 0.22 20)', name: t.powerUp.shrinkPaddle },
    { type: 'speedUp' as const, icon: '►►', color: 'oklch(0.85 0.18 95)', name: t.powerUp.speedUp },
    { type: 'slowDown' as const, icon: '◄◄', color: 'oklch(0.6 0.22 300)', name: t.powerUp.slowDown },
  ]
}

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [score, setScore] = useState(0)
  const [lives, setLives] = useState(3)
  const [level, setLevel] = useState(1)
  const [highScore, setHighScore] = useKV<number>('breakout-high-score', 0)
  const [highestLevel, setHighestLevel] = useKV<number>('breakout-highest-level', 1)
  const [gameState, setGameState] = useState<'ready' | 'playing' | 'paused' | 'gameOver' | 'won' | 'levelComplete'>('ready')
  const [showScorePopup, setShowScorePopup] = useState(false)
  const [popupScore, setPopupScore] = useState(0)
  const [isMuted, setIsMuted] = useKV<boolean>('breakout-muted', false)
  const [language, setLanguage] = useKV<Language>('breakout-language', 'ja')
  const [activePowerUp, setActivePowerUp] = useState<string | null>(null)
  const ballIdCounter = useRef(0)
  
  const t = getTranslations(language)
  
  const audioContextRef = useRef<AudioContext | null>(null)
  const backgroundMusicRef = useRef<{ oscillator: OscillatorNode; gainNode: GainNode } | null>(null)
  
  const gameRef = useRef({
    paddle: null as Paddle | null,
    balls: [] as Ball[],
    blocks: [] as Block[],
    particles: [] as Particle[],
    powerUps: [] as PowerUp[],
    mouseX: 0,
    animationId: 0,
    ballStuckCounter: 0,
    lastBallY: 0,
    paddleEffectTimeout: null as NodeJS.Timeout | null,
  })

  const getAudioContext = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext()
    }
    return audioContextRef.current
  }

  const playSound = (type: 'paddle' | 'block' | 'wall' | 'lose' | 'win' | 'powerup') => {
    if (isMuted) return
    
    const audioContext = getAudioContext()
    const oscillator = audioContext.createOscillator()
    const gainNode = audioContext.createGain()
    
    oscillator.connect(gainNode)
    gainNode.connect(audioContext.destination)
    
    switch (type) {
      case 'paddle':
        oscillator.frequency.setValueAtTime(440, audioContext.currentTime)
        oscillator.frequency.exponentialRampToValueAtTime(220, audioContext.currentTime + 0.1)
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1)
        oscillator.type = 'sine'
        break
      
      case 'block':
        oscillator.frequency.setValueAtTime(800, audioContext.currentTime)
        oscillator.frequency.exponentialRampToValueAtTime(400, audioContext.currentTime + 0.15)
        gainNode.gain.setValueAtTime(0.25, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15)
        oscillator.type = 'square'
        break
      
      case 'wall':
        oscillator.frequency.setValueAtTime(300, audioContext.currentTime)
        oscillator.frequency.exponentialRampToValueAtTime(200, audioContext.currentTime + 0.08)
        gainNode.gain.setValueAtTime(0.2, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.08)
        oscillator.type = 'triangle'
        break
      
      case 'lose':
        oscillator.frequency.setValueAtTime(440, audioContext.currentTime)
        oscillator.frequency.exponentialRampToValueAtTime(110, audioContext.currentTime + 0.5)
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)
        oscillator.type = 'sawtooth'
        break
      
      case 'win':
        oscillator.frequency.setValueAtTime(523, audioContext.currentTime)
        oscillator.frequency.setValueAtTime(659, audioContext.currentTime + 0.1)
        oscillator.frequency.setValueAtTime(784, audioContext.currentTime + 0.2)
        oscillator.frequency.setValueAtTime(1047, audioContext.currentTime + 0.3)
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.6)
        oscillator.type = 'sine'
        break
      
      case 'powerup':
        oscillator.frequency.setValueAtTime(600, audioContext.currentTime)
        oscillator.frequency.exponentialRampToValueAtTime(1200, audioContext.currentTime + 0.2)
        gainNode.gain.setValueAtTime(0.25, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2)
        oscillator.type = 'sine'
        break
    }
    
    oscillator.start(audioContext.currentTime)
    oscillator.stop(audioContext.currentTime + (type === 'win' ? 0.6 : type === 'lose' ? 0.5 : type === 'powerup' ? 0.2 : 0.2))
  }

  const startBackgroundMusic = () => {
    if (isMuted) return
    if (backgroundMusicRef.current) return
    
    const audioContext = getAudioContext()
    const oscillator = audioContext.createOscillator()
    const gainNode = audioContext.createGain()
    
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(220, audioContext.currentTime)
    
    const lfo = audioContext.createOscillator()
    const lfoGain = audioContext.createGain()
    lfo.frequency.setValueAtTime(0.5, audioContext.currentTime)
    lfoGain.gain.setValueAtTime(20, audioContext.currentTime)
    
    lfo.connect(lfoGain)
    lfoGain.connect(oscillator.frequency)
    
    oscillator.connect(gainNode)
    gainNode.connect(audioContext.destination)
    gainNode.gain.setValueAtTime(0.05, audioContext.currentTime)
    
    oscillator.start()
    lfo.start()
    
    backgroundMusicRef.current = { oscillator, gainNode }
  }

  const stopBackgroundMusic = () => {
    if (backgroundMusicRef.current) {
      backgroundMusicRef.current.gainNode.gain.exponentialRampToValueAtTime(
        0.001,
        getAudioContext().currentTime + 0.3
      )
      setTimeout(() => {
        if (backgroundMusicRef.current) {
          backgroundMusicRef.current.oscillator.stop()
          backgroundMusicRef.current = null
        }
      }, 300)
    }
  }

  const toggleMute = () => {
    setIsMuted((current) => {
      const newMuted = !current
      if (newMuted) {
        stopBackgroundMusic()
      } else if (gameState === 'playing') {
        startBackgroundMusic()
      }
      return newMuted
    })
  }

  const toggleLanguage = () => {
    setLanguage((current) => current === 'ja' ? 'en' : 'ja')
  }

  const generateLevelPattern = (currentLevel: number, canvas: HTMLCanvasElement): Block[] => {
    const blocks: Block[] = []
    const blockCols = 10
    const blockWidth = (canvas.width - 40) / blockCols
    const blockHeight = 30
    const powerUpChance = Math.min(0.15 + (currentLevel - 1) * 0.02, 0.3)

    const patterns = [
      (row: number, col: number) => true,
      (row: number, col: number) => (row + col) % 2 === 0,
      (row: number, col: number) => col % 2 === 0,
      (row: number, col: number) => row % 2 === 0,
      (row: number, col: number) => (row === 0 || row === 5 || col === 0 || col === 9),
      (row: number, col: number) => Math.abs(col - 4.5) <= row / 2,
      (row: number, col: number) => Math.abs(col - 4.5) <= (5 - row) / 2,
      (row: number, col: number) => (col >= 3 && col <= 6) || row === 0 || row === 5,
      (row: number, col: number) => {
        const centerX = 4.5
        const centerY = 2.5
        const dist = Math.sqrt(Math.pow(col - centerX, 2) + Math.pow(row - centerY, 2))
        return dist <= 3.5 && dist >= 1.5
      },
      (row: number, col: number) => (row + col) % 3 !== 1,
    ]

    const patternIndex = (currentLevel - 1) % patterns.length
    const pattern = patterns[patternIndex]
    const blockRows = Math.min(6 + Math.floor((currentLevel - 1) / 3), 8)

    for (let row = 0; row < blockRows; row++) {
      const colorIndex = Math.floor(row / 2) % BLOCK_COLORS.length
      const { color, points } = BLOCK_COLORS[colorIndex]
      const bonusPoints = Math.floor((currentLevel - 1) * 5)
      
      for (let col = 0; col < blockCols; col++) {
        if (pattern(row, col)) {
          const hasPowerUp = Math.random() < powerUpChance
          const powerUpTypes = getPowerUpTypes(language)
          const powerUpType = hasPowerUp ? powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)].type : undefined
          
          blocks.push({
            x: 20 + col * blockWidth,
            y: 60 + row * (blockHeight + 5),
            width: blockWidth - 5,
            height: blockHeight,
            color,
            points: points + bonusPoints,
            active: true,
            hasPowerUp,
            powerUpType,
          })
        }
      }
    }

    return blocks
  }

  const initGame = (currentLevel: number = level) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const paddleWidth = 120
    const paddleHeight = 20
    const ballRadius = 8
    const baseSpeed = 5
    const speedIncrease = Math.min((currentLevel - 1) * 0.3, 3)

    gameRef.current.paddle = {
      x: canvas.width / 2 - paddleWidth / 2,
      y: canvas.height - 40,
      width: paddleWidth,
      height: paddleHeight,
      normalWidth: paddleWidth,
    }

    ballIdCounter.current = 0
    gameRef.current.balls = [{
      x: canvas.width / 2,
      y: canvas.height - 60,
      dx: 0,
      dy: 0,
      radius: ballRadius,
      speed: baseSpeed + speedIncrease,
      id: ballIdCounter.current++,
    }]

    gameRef.current.blocks = generateLevelPattern(currentLevel, canvas)
    gameRef.current.particles = []
    gameRef.current.powerUps = []
  }

  const launchBall = (ball?: Ball) => {
    const targetBall = ball || gameRef.current.balls[0]
    if (!targetBall) return
    const angle = (Math.random() - 0.5) * Math.PI / 3 - Math.PI / 2
    targetBall.dx = Math.sin(angle) * targetBall.speed
    targetBall.dy = Math.cos(angle) * targetBall.speed
  }

  const createParticles = (x: number, y: number, color: string) => {
    const particles: Particle[] = []
    for (let i = 0; i < 15; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = Math.random() * 3 + 1
      particles.push({
        x,
        y,
        dx: Math.cos(angle) * speed,
        dy: Math.sin(angle) * speed,
        life: 1,
        color,
      })
    }
    gameRef.current.particles.push(...particles)
  }

  const showScore = (points: number) => {
    setPopupScore(points)
    setShowScorePopup(true)
    setTimeout(() => setShowScorePopup(false), 800)
  }

  const applyPowerUp = (type: 'multiball' | 'expandPaddle' | 'shrinkPaddle' | 'speedUp' | 'slowDown') => {
    const canvas = canvasRef.current
    const { paddle, balls } = gameRef.current
    if (!canvas || !paddle) return

    playSound('powerup')
    const powerUpTypes = getPowerUpTypes(language)
    const powerUpInfo = powerUpTypes.find(p => p.type === type)
    setActivePowerUp(powerUpInfo?.name || null)
    setTimeout(() => setActivePowerUp(null), 2000)

    if (gameRef.current.paddleEffectTimeout) {
      clearTimeout(gameRef.current.paddleEffectTimeout)
    }

    switch (type) {
      case 'multiball':
        const primaryBall = balls[0]
        if (primaryBall && (primaryBall.dx !== 0 || primaryBall.dy !== 0)) {
          for (let i = 0; i < 2; i++) {
            const angle = (Math.random() - 0.5) * Math.PI / 2 - Math.PI / 2
            const newBall: Ball = {
              x: primaryBall.x,
              y: primaryBall.y,
              dx: Math.sin(angle) * primaryBall.speed,
              dy: Math.cos(angle) * primaryBall.speed,
              radius: primaryBall.radius,
              speed: primaryBall.speed,
              id: ballIdCounter.current++,
            }
            balls.push(newBall)
          }
        }
        break

      case 'expandPaddle':
        paddle.width = Math.min(paddle.normalWidth * 1.5, canvas.width * 0.3)
        gameRef.current.paddleEffectTimeout = setTimeout(() => {
          if (paddle) paddle.width = paddle.normalWidth
        }, 10000)
        break

      case 'shrinkPaddle':
        paddle.width = Math.max(paddle.normalWidth * 0.6, 60)
        gameRef.current.paddleEffectTimeout = setTimeout(() => {
          if (paddle) paddle.width = paddle.normalWidth
        }, 8000)
        break

      case 'speedUp':
        balls.forEach(ball => {
          if (ball.dx !== 0 || ball.dy !== 0) {
            ball.speed = Math.min(ball.speed * 1.3, 12)
            const currentSpeed = Math.sqrt(ball.dx * ball.dx + ball.dy * ball.dy)
            const ratio = ball.speed / currentSpeed
            ball.dx *= ratio
            ball.dy *= ratio
          }
        })
        break

      case 'slowDown':
        balls.forEach(ball => {
          if (ball.dx !== 0 || ball.dy !== 0) {
            ball.speed = Math.max(ball.speed * 0.7, 3)
            const currentSpeed = Math.sqrt(ball.dx * ball.dx + ball.dy * ball.dy)
            const ratio = ball.speed / currentSpeed
            ball.dx *= ratio
            ball.dy *= ratio
          }
        })
        break
    }
  }

  const createPowerUp = (block: Block) => {
    if (!block.hasPowerUp || !block.powerUpType) return

    const powerUpTypes = getPowerUpTypes(language)
    const powerUpInfo = powerUpTypes.find(p => p.type === block.powerUpType)
    if (!powerUpInfo) return

    gameRef.current.powerUps.push({
      x: block.x + block.width / 2 - 15,
      y: block.y,
      dy: 2,
      width: 30,
      height: 30,
      type: block.powerUpType,
      active: true,
      icon: powerUpInfo.icon,
      color: powerUpInfo.color,
    })
  }

  const gameLoop = () => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || !gameRef.current.paddle) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)

    const { paddle, balls, blocks, particles, powerUps } = gameRef.current

    for (let i = balls.length - 1; i >= 0; i--) {
      const ball = balls[i]

      if (ball.dx !== 0 || ball.dy !== 0) {
        ball.x += ball.dx
        ball.y += ball.dy

        if (ball.x - ball.radius < 0 || ball.x + ball.radius > canvas.width) {
          ball.dx = -ball.dx
          playSound('wall')
        }
        if (ball.y - ball.radius < 0) {
          ball.dy = -ball.dy
          playSound('wall')
        }

        if (i === 0) {
          if (Math.abs(ball.y - gameRef.current.lastBallY) < 0.1) {
            gameRef.current.ballStuckCounter++
            if (gameRef.current.ballStuckCounter > 180) {
              ball.dx += (Math.random() - 0.5) * 0.5
              gameRef.current.ballStuckCounter = 0
            }
          } else {
            gameRef.current.ballStuckCounter = 0
          }
          gameRef.current.lastBallY = ball.y
        }

        if (
          ball.y + ball.radius > paddle.y &&
          ball.y - ball.radius < paddle.y + paddle.height &&
          ball.x > paddle.x &&
          ball.x < paddle.x + paddle.width
        ) {
          const hitPos = (ball.x - paddle.x) / paddle.width - 0.5
          ball.dx = hitPos * 8
          ball.dy = -Math.abs(ball.dy)
          
          const currentSpeed = Math.sqrt(ball.dx * ball.dx + ball.dy * ball.dy)
          const targetSpeed = Math.min(ball.speed * 1.1, 10)
          const ratio = targetSpeed / currentSpeed
          ball.dx *= ratio
          ball.dy *= ratio
          
          playSound('paddle')
        }

        for (const block of blocks) {
          if (!block.active) continue

          if (
            ball.x + ball.radius > block.x &&
            ball.x - ball.radius < block.x + block.width &&
            ball.y + ball.radius > block.y &&
            ball.y - ball.radius < block.y + block.height
          ) {
            block.active = false
            ball.dy = -ball.dy
            playSound('block')
            setScore((prev) => {
              const newScore = prev + block.points
              if (newScore > (highScore || 0)) {
                setHighScore(newScore)
              }
              return newScore
            })
            showScore(block.points)
            createParticles(block.x + block.width / 2, block.y + block.height / 2, block.color)
            createPowerUp(block)
            break
          }
        }

        if (ball.y - ball.radius > canvas.height) {
          if (balls.length === 1) {
            playSound('lose')
            setLives((prev) => {
              const newLives = prev - 1
              if (newLives <= 0) {
                setGameState('gameOver')
                stopBackgroundMusic()
                return 0
              }
              return newLives
            })
            ball.x = canvas.width / 2
            ball.y = canvas.height - 60
            ball.dx = 0
            ball.dy = 0
            if (lives > 1) {
              setGameState('ready')
            }
          } else {
            balls.splice(i, 1)
          }
        }

        const activeBlocks = blocks.filter((b) => b.active).length
        if (activeBlocks === 0) {
          playSound('win')
          setGameState('levelComplete')
          stopBackgroundMusic()
        }
      } else if (i === 0) {
        ball.x = paddle.x + paddle.width / 2
        ball.y = paddle.y - ball.radius - 2
      }
    }

    for (let i = powerUps.length - 1; i >= 0; i--) {
      const powerUp = powerUps[i]
      if (!powerUp.active) continue

      powerUp.y += powerUp.dy

      if (
        powerUp.y + powerUp.height > paddle.y &&
        powerUp.y < paddle.y + paddle.height &&
        powerUp.x + powerUp.width > paddle.x &&
        powerUp.x < paddle.x + paddle.width
      ) {
        powerUp.active = false
        applyPowerUp(powerUp.type)
        powerUps.splice(i, 1)
      } else if (powerUp.y > canvas.height) {
        powerUps.splice(i, 1)
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]
      p.x += p.dx
      p.y += p.dy
      p.dy += 0.2
      p.life -= 0.02
      if (p.life <= 0) {
        particles.splice(i, 1)
      }
    }

    for (const p of particles) {
      ctx.fillStyle = p.color
      ctx.globalAlpha = p.life
      ctx.fillRect(p.x - 3, p.y - 3, 6, 6)
    }
    ctx.globalAlpha = 1

    for (const block of blocks) {
      if (!block.active) continue
      ctx.fillStyle = block.color
      ctx.shadowColor = block.color
      ctx.shadowBlur = 10
      ctx.fillRect(block.x, block.y, block.width, block.height)
      
      if (block.hasPowerUp) {
        ctx.shadowBlur = 0
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)'
        ctx.fillRect(block.x + block.width / 2 - 3, block.y + block.height / 2 - 3, 6, 6)
      }
      ctx.shadowBlur = 0
    }

    for (const powerUp of powerUps) {
      if (!powerUp.active) continue
      ctx.fillStyle = powerUp.color
      ctx.shadowColor = powerUp.color
      ctx.shadowBlur = 15
      ctx.fillRect(powerUp.x, powerUp.y, powerUp.width, powerUp.height)
      ctx.shadowBlur = 0
      
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 16px monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(powerUp.icon, powerUp.x + powerUp.width / 2, powerUp.y + powerUp.height / 2)
    }

    ctx.fillStyle = 'oklch(0.7 0.15 200)'
    ctx.shadowColor = 'oklch(0.7 0.15 200)'
    ctx.shadowBlur = 15
    ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height)
    ctx.shadowBlur = 0

    for (const ball of balls) {
      ctx.fillStyle = '#ffffff'
      ctx.shadowColor = '#ffffff'
      ctx.shadowBlur = 20
      ctx.beginPath()
      ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowBlur = 0
    }

    if (gameState === 'playing') {
      gameRef.current.animationId = requestAnimationFrame(gameLoop)
    }
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas || !gameRef.current.paddle) return
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const mouseX = (e.clientX - rect.left) * scaleX
    gameRef.current.paddle.x = Math.max(
      0,
      Math.min(mouseX - gameRef.current.paddle.width / 2, canvas.width - gameRef.current.paddle.width)
    )
  }

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    const canvas = canvasRef.current
    if (!canvas || !gameRef.current.paddle) return
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const touchX = (e.touches[0].clientX - rect.left) * scaleX
    gameRef.current.paddle.x = Math.max(
      0,
      Math.min(touchX - gameRef.current.paddle.width / 2, canvas.width - gameRef.current.paddle.width)
    )
  }

  const handleClick = () => {
    if (gameState === 'ready') {
      startGame()
    }
  }

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    if (gameState === 'ready') {
      startGame()
    }
  }

  const startGame = () => {
    if (gameState === 'ready') {
      launchBall()
      setGameState('playing')
      startBackgroundMusic()
    }
  }

  const togglePause = () => {
    if (gameState === 'playing') {
      setGameState('paused')
      cancelAnimationFrame(gameRef.current.animationId)
      stopBackgroundMusic()
    } else if (gameState === 'paused') {
      setGameState('playing')
      startBackgroundMusic()
    }
  }

  const resetGame = () => {
    setScore(0)
    setLives(3)
    setLevel(1)
    setGameState('ready')
    setActivePowerUp(null)
    if (gameRef.current.paddleEffectTimeout) {
      clearTimeout(gameRef.current.paddleEffectTimeout)
    }
    initGame(1)
    stopBackgroundMusic()
  }

  const nextLevel = () => {
    const newLevel = level + 1
    setLevel(newLevel)
    setLives((currentLives) => Math.min(currentLives + 1, 3))
    setGameState('ready')
    setActivePowerUp(null)
    if (gameRef.current.paddleEffectTimeout) {
      clearTimeout(gameRef.current.paddleEffectTimeout)
    }
    if (newLevel > (highestLevel || 1)) {
      setHighestLevel(newLevel)
    }
    initGame(newLevel)
    stopBackgroundMusic()
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const updateCanvasSize = () => {
      const maxWidth = Math.min(800, window.innerWidth - 32)
      const maxHeight = Math.min(600, window.innerHeight - 200)
      canvas.width = maxWidth
      canvas.height = maxHeight
      initGame(level)
    }

    updateCanvasSize()
    window.addEventListener('resize', updateCanvasSize)

    return () => {
      window.removeEventListener('resize', updateCanvasSize)
      cancelAnimationFrame(gameRef.current.animationId)
      stopBackgroundMusic()
      if (audioContextRef.current) {
        audioContextRef.current.close()
      }
    }
  }, [])

  useEffect(() => {
    if (gameState === 'playing') {
      gameRef.current.animationId = requestAnimationFrame(gameLoop)
    }
    return () => {
      cancelAnimationFrame(gameRef.current.animationId)
    }
  }, [gameState])

  useEffect(() => {
    document.title = language === 'ja' ? 'ネオン・ブロック崩し' : 'Neon Block Breaker'
  }, [language])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        if (gameState === 'ready') {
          startGame()
        } else if (gameState === 'playing' || gameState === 'paused') {
          togglePause()
        } else if (gameState === 'levelComplete') {
          nextLevel()
        }
      }
      if ((e.key === 'r' || e.key === 'R') && gameState === 'gameOver') {
        resetGame()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [gameState, level])

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 overflow-hidden">
      <div className="relative w-full max-w-4xl">
        <div className="absolute top-0 left-0 right-0 flex flex-wrap justify-between items-center gap-4 mb-4 px-2 md:px-4 -translate-y-16 md:-translate-y-20">
          <div className="flex items-center gap-3 md:gap-6">
            <div className="text-foreground">
              <div className="text-xs md:text-sm tracking-wide opacity-70">{t.ui.score}</div>
              <div className="text-3xl md:text-5xl font-bold tracking-tight" style={{ textShadow: '0 0 20px oklch(0.7 0.15 200)' }}>
                {score}
              </div>
            </div>
            <div className="text-foreground">
              <div className="text-xs md:text-sm tracking-wide opacity-70 flex items-center gap-1">
                <Target weight="fill" size={14} className="md:hidden" />
                <Target weight="fill" size={16} className="hidden md:block" />
                {t.ui.level}
              </div>
              <div className="text-2xl md:text-3xl font-bold tracking-tight" style={{ textShadow: '0 0 15px oklch(0.65 0.25 350)' }}>
                {level}
              </div>
            </div>
            <div className="flex gap-1 md:gap-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Heart
                  key={i}
                  weight={i < lives ? 'fill' : 'regular'}
                  size={24}
                  className={`md:w-8 md:h-8 ${i < lives ? 'text-secondary' : 'text-muted'}`}
                  style={i < lives ? { filter: 'drop-shadow(0 0 8px oklch(0.65 0.25 350))' } : {}}
                />
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 md:gap-4">
            <div className="text-right text-foreground hidden md:block">
              <div className="text-sm tracking-wide opacity-70 flex items-center gap-1 justify-end">
                <Trophy weight="fill" size={16} />
                {t.ui.highScore}
              </div>
              <div className="text-2xl font-semibold">{highScore}</div>
            </div>
            <div className="text-right text-foreground hidden md:block">
              <div className="text-sm tracking-wide opacity-70">{t.ui.highestLevel}</div>
              <div className="text-2xl font-semibold">{highestLevel}</div>
            </div>
            <Button
              onClick={toggleLanguage}
              size="icon"
              variant="outline"
              className="shadow-lg w-8 h-8 md:w-10 md:h-10"
              style={{ boxShadow: '0 0 20px oklch(0.7 0.15 200 / 0.5)' }}
              title={language === 'ja' ? 'Switch to English' : '日本語に切り替え'}
            >
              <span className="text-xs md:text-sm font-bold">{language === 'ja' ? 'EN' : 'JA'}</span>
            </Button>
            <Button
              onClick={toggleMute}
              size="icon"
              variant="outline"
              className="shadow-lg w-8 h-8 md:w-10 md:h-10"
              style={{ boxShadow: '0 0 20px oklch(0.7 0.15 200 / 0.5)' }}
            >
              {isMuted ? <SpeakerSlash weight="fill" size={16} className="md:w-5 md:h-5" /> : <SpeakerHigh weight="fill" size={16} className="md:w-5 md:h-5" />}
            </Button>
            {(gameState === 'playing' || gameState === 'paused') && (
              <Button
                onClick={togglePause}
                size="icon"
                className="shadow-lg w-8 h-8 md:w-10 md:h-10"
                style={{ boxShadow: '0 0 20px oklch(0.7 0.15 200 / 0.5)' }}
              >
                {gameState === 'playing' ? <Pause weight="fill" size={16} className="md:w-5 md:h-5" /> : <Play weight="fill" size={16} className="md:w-5 md:h-5" />}
              </Button>
            )}
          </div>
        </div>

        <div className="relative">
          <canvas
            ref={canvasRef}
            onMouseMove={handleMouseMove}
            onTouchMove={handleTouchMove}
            onTouchStart={handleTouchStart}
            onClick={handleClick}
            className="border-2 border-primary rounded-lg shadow-2xl touch-none"
            style={{
              boxShadow: '0 0 40px oklch(0.7 0.15 200 / 0.3), inset 0 0 60px oklch(0.7 0.15 200 / 0.1)',
              background: 'radial-gradient(circle at 50% 50%, oklch(0.18 0.03 250), oklch(0.12 0.02 250))',
              cursor: gameState === 'playing' || gameState === 'paused' ? 'none' : 'pointer',
            }}
          />

          <AnimatePresence>
            {showScorePopup && (
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.5 }}
                animate={{ opacity: 1, y: -40, scale: 1 }}
                exit={{ opacity: 0, scale: 0.5 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="absolute top-1/3 left-1/2 -translate-x-1/2 pointer-events-none"
              >
                <div
                  className="text-6xl font-bold text-secondary"
                  style={{ textShadow: '0 0 30px oklch(0.65 0.25 350), 0 0 60px oklch(0.65 0.25 350)' }}
                >
                  +{popupScore}
                </div>
              </motion.div>
            )}

            {activePowerUp && (
              <motion.div
                initial={{ opacity: 0, y: -20, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.3 }}
                className="absolute top-10 left-1/2 -translate-x-1/2 pointer-events-none"
              >
                <div
                  className="text-3xl font-bold text-primary px-6 py-3 rounded-lg"
                  style={{ 
                    textShadow: '0 0 20px oklch(0.7 0.15 200)', 
                    background: 'oklch(0.20 0.03 250)',
                    border: '2px solid oklch(0.7 0.15 200)',
                    boxShadow: '0 0 30px oklch(0.7 0.15 200 / 0.5)'
                  }}
                >
                  {activePowerUp}!
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {gameState === 'ready' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm rounded-lg"
              >
                <Card className="p-6 md:p-8 text-center border-primary shadow-2xl mx-4" style={{ boxShadow: '0 0 40px oklch(0.7 0.15 200 / 0.5)' }}>
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Target weight="fill" size={28} className="text-primary md:w-8 md:h-8" />
                    <h3 className="text-xl md:text-2xl font-bold text-primary">{t.ui.level} {level}</h3>
                  </div>
                  <h2 className="text-3xl md:text-4xl font-bold mb-4 text-foreground" style={{ textShadow: '0 0 20px oklch(0.7 0.15 200)' }}>
                    {level === 1 ? t.game.ready.title : t.game.ready.nextLevel}
                  </h2>
                  <p className="text-sm md:text-base text-muted-foreground mb-6">{t.game.ready.instruction}</p>
                  <Button onClick={startGame} size="lg" className="shadow-lg">
                    <Play weight="fill" size={20} />
                    {level === 1 ? t.game.ready.start : t.game.ready.levelStart}
                  </Button>
                </Card>
              </motion.div>
            )}

            {gameState === 'paused' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm rounded-lg"
              >
                <Card className="p-6 md:p-8 text-center border-primary shadow-2xl mx-4" style={{ boxShadow: '0 0 40px oklch(0.7 0.15 200 / 0.5)' }}>
                  <h2 className="text-3xl md:text-4xl font-bold mb-4 text-foreground" style={{ textShadow: '0 0 20px oklch(0.7 0.15 200)' }}>
                    {t.game.paused.title}
                  </h2>
                  <Button onClick={togglePause} size="lg" className="shadow-lg">
                    <Play weight="fill" size={20} />
                    {t.game.paused.resume}
                  </Button>
                </Card>
              </motion.div>
            )}

            {gameState === 'levelComplete' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="absolute inset-0 flex items-center justify-center bg-background/90 backdrop-blur-sm rounded-lg"
              >
                <Card className="p-6 md:p-8 text-center border-secondary shadow-2xl mx-4" style={{ boxShadow: '0 0 40px oklch(0.65 0.25 350 / 0.5)' }}>
                  <motion.div
                    initial={{ scale: 0.5, rotate: -10 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', bounce: 0.5 }}
                  >
                    <Target weight="fill" size={48} className="md:w-16 md:h-16 text-secondary mx-auto mb-4" style={{ filter: 'drop-shadow(0 0 20px oklch(0.65 0.25 350))' }} />
                  </motion.div>
                  <h2 className="text-4xl md:text-6xl font-bold mb-2 text-secondary" style={{ textShadow: '0 0 30px oklch(0.65 0.25 350)' }}>
                    {t.ui.level} {level} {t.game.levelComplete.title}
                  </h2>
                  <p className="text-lg md:text-xl text-muted-foreground mb-4">{t.game.levelComplete.bonus}</p>
                  <p className="text-xl md:text-2xl text-foreground mb-6">{t.game.levelComplete.score}: {score}</p>
                  <Button onClick={nextLevel} size="lg" variant="secondary" className="shadow-lg">
                    <Play weight="fill" size={20} />
                    {t.game.levelComplete.nextLevel}
                  </Button>
                </Card>
              </motion.div>
            )}

            {gameState === 'gameOver' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="absolute inset-0 flex items-center justify-center bg-background/90 backdrop-blur-sm rounded-lg"
              >
                <Card className="p-6 md:p-8 text-center border-destructive shadow-2xl mx-4" style={{ boxShadow: '0 0 40px oklch(0.55 0.22 20 / 0.5)' }}>
                  <h2 className="text-4xl md:text-6xl font-bold mb-4 text-destructive" style={{ textShadow: '0 0 30px oklch(0.55 0.22 20)' }}>
                    {t.game.gameOver.title}
                  </h2>
                  <p className="text-lg md:text-2xl text-muted-foreground mb-2">{t.game.gameOver.finalLevel}: {level}</p>
                  <p className="text-lg md:text-2xl text-muted-foreground mb-2">{t.game.gameOver.finalScore}</p>
                  <p className="text-4xl md:text-5xl font-bold text-foreground mb-6">{score}</p>
                  <Button onClick={resetGame} size="lg" className="shadow-lg">
                    <ArrowsClockwise weight="bold" size={20} />
                    {t.game.gameOver.playAgain}
                  </Button>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}

export default App
