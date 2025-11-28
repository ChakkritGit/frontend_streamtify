import { useState, useRef } from 'react'

// --- Types ---
interface PlayerState {
  song_title: string
  artist: string
  is_playing: boolean
  progress_ms: number
  duration_ms: number
  current_index: number
  total_songs: number
}

type Command = 'Play' | 'Pause' | 'Next' | 'Prev' | 'Restart'

// --- Icons (Minimal Stroke) ---
const Icons = {
  Play: () => (
    <svg
      width='24'
      height='24'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='2.5'
      strokeLinecap='round'
      strokeLinejoin='round'
      className='translate-x-0.5'
    >
      <polygon points='5 3 19 12 5 21 5 3'></polygon>
    </svg>
  ),
  Pause: () => (
    <svg
      width='24'
      height='24'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='2.5'
      strokeLinecap='round'
      strokeLinejoin='round'
    >
      <line x1='10' y1='15' x2='10' y2='9'></line>
      <line x1='14' y1='15' x2='14' y2='9'></line>
    </svg>
  ),
  Next: () => (
    <svg
      width='24'
      height='24'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
      strokeLinejoin='round'
    >
      <polygon points='5 4 15 12 5 20 5 4'></polygon>
      <line x1='19' y1='5' x2='19' y2='19'></line>
    </svg>
  ),
  Prev: () => (
    <svg
      width='24'
      height='24'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
      strokeLinejoin='round'
    >
      <polygon points='19 20 9 12 19 4 19 20'></polygon>
      <line x1='5' y1='19' x2='5' y2='5'></line>
    </svg>
  ),
  Restart: () => (
    <svg
      width='20'
      height='20'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
      strokeLinejoin='round'
    >
      <path d='M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8'></path>
      <path d='M3 3v5h5'></path>
    </svg>
  ),
  MusicNote: () => (
    <svg
      width='64'
      height='64'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='1'
      strokeLinecap='round'
      strokeLinejoin='round'
      className='text-zinc-300'
    >
      <path d='M9 18V5l12-2v13'></path>
      <circle cx='6' cy='18' r='3'></circle>
      <circle cx='18' cy='16' r='3'></circle>
    </svg>
  ),
  ArrowRight: () => (
    <svg
      width='20'
      height='20'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
      strokeLinejoin='round'
    >
      <line x1='5' y1='12' x2='19' y2='12'></line>
      <polyline points='12 5 19 12 12 19'></polyline>
    </svg>
  )
}

function App () {
  const [room, setRoom] = useState<string>('')
  const [joined, setJoined] = useState(false)
  const [state, setState] = useState<PlayerState | null>(null)
  const ws = useRef<WebSocket | null>(null)

  const joinRoom = () => {
    if (!room.trim()) return
    const socket = new WebSocket(`ws://localhost:9000/ws/${room}`)

    socket.onopen = () => {
      console.log('Connected to room:', room)
      setJoined(true)
    }

    socket.onmessage = event => {
      try {
        const data = JSON.parse(event.data)
        if (data.StateUpdate) setState(data.StateUpdate)
      } catch (e) {
        console.error(e)
      }
    }

    socket.onclose = () => {
      setJoined(false)
      setState(null)
    }
    ws.current = socket
  }

  const sendCommand = (cmd: Command) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ Command: cmd }))
    }
  }

  const formatTime = (ms: number) => {
    const totalSec = Math.floor(ms / 1000)
    const m = Math.floor(totalSec / 60)
    const s = totalSec % 60
    return `${m}:${s < 10 ? '0' : ''}${s}`
  }

  // --- UI: Login (Light Mode) ---
  if (!joined) {
    return (
      <div className='min-h-screen bg-[#fafafa] text-zinc-900 flex items-center justify-center font-sans'>
        <div className='w-full max-w-sm px-8'>
          <div className='text-center mb-10'>
            {/* Logo Concept */}
            <div className='inline-flex items-center justify-center w-12 h-12 rounded-xl bg-white border border-zinc-200 shadow-sm mb-6'>
              <div className='w-2 h-2 bg-zinc-900 rounded-full animate-pulse'></div>
            </div>
            <h1 className='text-2xl font-semibold tracking-tight text-zinc-900 mb-2'>
              Join a Room
            </h1>
            <p className='text-zinc-500 text-sm'>
              Enter a room name to sync music.
            </p>
          </div>

          <div className='relative group'>
            <input
              type='text'
              placeholder='e.g. MyRoom'
              value={room}
              onChange={e => setRoom(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && joinRoom()}
              className='w-full bg-white border border-zinc-200 rounded-2xl py-4 pl-6 pr-12 text-lg text-zinc-800 placeholder-zinc-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-zinc-900/5 focus:border-zinc-300 transition-all'
            />
            <button
              onClick={joinRoom}
              className='absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-zinc-900 text-white rounded-xl hover:bg-zinc-700 transition-colors shadow-md'
            >
              <Icons.ArrowRight />
            </button>
          </div>
        </div>
      </div>
    )
  }

  // --- UI: Loading ---
  if (!state)
    return (
      <div className='min-h-screen bg-[#fafafa] flex items-center justify-center'>
        <div className='w-2 h-2 bg-zinc-900 rounded-full animate-ping'></div>
      </div>
    )

  const progressPercent = (state.progress_ms / state.duration_ms) * 100

  // --- UI: Player (Light Mode - Paper style) ---
  return (
    <div className='min-h-screen bg-[#fafafa] text-zinc-900 font-sans flex flex-col items-center justify-center p-6 relative overflow-hidden'>
      {/* Background Decor (Subtle) */}
      <div className='absolute top-0 left-0 w-full h-64 bg-gradient-to-b from-zinc-100 to-transparent pointer-events-none'></div>

      <div className='w-full max-w-md z-10 flex flex-col h-full justify-between py-6 sm:py-10'>
        {/* Header */}
        <div className='flex justify-between items-center px-2'>
          <div className='flex flex-col'>
            <span className='text-[10px] font-bold tracking-widest uppercase text-zinc-400'>
              Now Playing
            </span>
            <span className='text-xs font-semibold text-zinc-800 flex items-center gap-1.5'>
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  state.is_playing ? 'bg-green-500' : 'bg-zinc-300'
                }`}
              ></span>
              {room}
            </span>
          </div>
          <button
            onClick={() => sendCommand('Restart')}
            className='p-2 text-zinc-400 hover:text-zinc-900 transition-colors bg-white border border-zinc-100 rounded-full shadow-sm'
          >
            <Icons.Restart />
          </button>
        </div>

        {/* Album Art Card */}
        <div className='flex-1 flex items-center justify-center my-8'>
          <div
            className={`
            relative w-72 h-72 sm:w-80 sm:h-80 bg-white rounded-[2rem] shadow-[0_20px_50px_-12px_rgba(0,0,0,0.08)] flex items-center justify-center border border-zinc-100
            transition-all duration-700 ease-out
            ${state.is_playing ? 'scale-100' : 'scale-95 grayscale opacity-90'}
          `}
          >
            {/* Inner circle decor */}
            <div className='absolute w-32 h-32 bg-zinc-50 rounded-full flex items-center justify-center'>
              <Icons.MusicNote />
            </div>
          </div>
        </div>

        {/* Metadata & Controls */}
        <div className='space-y-10 px-4'>
          {/* Title & Artist */}
          <div className='text-center space-y-1'>
            <h2 className='text-2xl font-semibold tracking-tight text-zinc-900 truncate'>
              {state.song_title}
            </h2>
            <p className='text-zinc-500 font-medium'>{state.artist}</p>
          </div>

          {/* Progress Bar */}
          <div className='space-y-3'>
            <div className='relative h-1.5 w-full bg-zinc-200 rounded-full overflow-hidden'>
              <div
                className='absolute top-0 left-0 h-full bg-zinc-900 transition-all duration-1000 ease-linear rounded-full'
                style={{ width: `${progressPercent}%` }}
              ></div>
            </div>
            <div className='flex justify-between text-xs font-medium text-zinc-400 tabular-nums'>
              <span>{formatTime(state.progress_ms)}</span>
              <span>{formatTime(state.duration_ms)}</span>
            </div>
          </div>

          {/* Buttons */}
          <div className='flex items-center justify-center gap-10'>
            <button
              onClick={() => sendCommand('Prev')}
              className='text-zinc-400 hover:text-zinc-900 transition-colors active:scale-95 p-2'
            >
              <Icons.Prev />
            </button>

            <button
              onClick={() => sendCommand(state.is_playing ? 'Pause' : 'Play')}
              className='w-20 h-20 bg-zinc-900 text-white rounded-full flex items-center justify-center hover:bg-black hover:scale-105 active:scale-95 transition-all shadow-xl shadow-zinc-900/20'
            >
              {state.is_playing ? <Icons.Pause /> : <Icons.Play />}
            </button>

            <button
              onClick={() => sendCommand('Next')}
              className='text-zinc-400 hover:text-zinc-900 transition-colors active:scale-95 p-2'
            >
              <Icons.Next />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
