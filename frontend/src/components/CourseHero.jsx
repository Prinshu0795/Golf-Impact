import { useMotionPreference } from './useMotionPreference'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useInView } from 'framer-motion'
import { ArrowLeft, ArrowRight, Pause, Play, AudioLines, VolumeX, CirclePlay } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const courses = [
  ['valley', 'Alpine Valley', 'A mountain lake and a sunlit green among the pines'],
  ['links', 'Sunset Links', 'A cliffside green above the sea at sunset'],
  ['fuji', 'Moonlit Fuji', 'Cherry trees framing a moonlit green below Mount Fuji']
]

// Loop a filtered breeze with slow, gentle changes in intensity.
function createBreeze() {
  const audio = new AudioContext()
  const buffer = audio.createBuffer(1, audio.sampleRate * 6, audio.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const wind = audio.createBufferSource()
  wind.buffer = buffer
  wind.loop = true
  const filter = audio.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 820
  const volume = audio.createGain()
  volume.gain.value = 0.095
  const gust = audio.createOscillator()
  gust.frequency.value = 0.12
  const depth = audio.createGain()
  depth.gain.value = 0.04
  gust.connect(depth).connect(volume.gain)
  wind.connect(filter).connect(volume).connect(audio.destination)
  gust.start()
  wind.start()
  return audio
}

function Sound({visible}) {
  const audio = useRef(null)
  const [enabled,setEnabled] = useState(false)
  useEffect(() => () => { audio.current?.close() }, [])
  useEffect(() => {
    const update = () => {
      if (visible && enabled && !document.hidden) audio.current?.resume()
      else audio.current?.suspend()
    }
    update()
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [visible, enabled])
  if (!window.AudioContext) return null
  return <button className="sound" aria-label="Course sound" aria-pressed={enabled} onClick={()=>{
    audio.current ??= createBreeze()
    setEnabled(!enabled)
  }}>
    {enabled ? <AudioLines size={19}/> : <VolumeX size={19}/>}
    <span>Sound {enabled ? 'on' : 'off'}</span>
  </button>
}

function PracticePutt({still}) {
  const [putting,setPutting] = useState(false)
  useEffect(()=>{
    if (!putting) return
    const timer = setTimeout(()=>setPutting(false), still ? 950 : 2300)
    return ()=> clearTimeout(timer)
  },[putting,still])
  return <div className={'putt'+(putting?' putting':'')}>
    <svg className="guide" aria-hidden="true" viewBox="0 0 120 20" preserveAspectRatio="none">
      <path d="M0 0 Q65 19 120 20" fill="none" stroke="white" strokeWidth="1.7" strokeDasharray="3 5"/>
    </svg>
    <button aria-label="Putt the ball" aria-disabled={putting} onClick={()=>setPutting(true)}>
      <span className="golf-ball"/><span className="putt-hint">Tap to putt</span>
    </button>
    <output>{putting ? 'In the cup!' : ''}</output>
  </div>
}

function Atmosphere() {
  return <div className="atmosphere" aria-hidden="true">
    <div className="flock">{[0,1,2,3,4].map(i=>
      <svg key={i} viewBox="0 0 28 12"><path d="M0 2 Q8 0 14 7 Q20 0 28 2 Q19 3 14 11 Q9 3 0 2"/></svg>
    )}</div>
    {Array.from({length:23},(_,i)=><i key={i} style={{
      left:(i*41%99)+'%', top:(i*67%73+21)+'%', animationDelay:-i*1.8+'s',
      animationDuration:(8+i%8)+'s'
    }}/>)}
  </div>
}

export default function CourseHero() {
  const {isAuthenticated} = useAuth()
  const [index,setIndex] = useState(0)
  const reduced = useMotionPreference()
  const [paused,setPaused] = useState(false)
  const hero = useRef(null)
  const visible = useInView(hero)
  const step = delta => setIndex(i=>(i+delta+courses.length)%courses.length)
  return <section ref={hero} aria-label="Golf courses" className={'fairway'+(paused||reduced||!visible?' still':'')}>
    <div className="scenery">
      {courses.map(([slug,,alt],i)=><img key={slug} src={'/'+slug+'.webp'} alt={alt} aria-hidden={i!==index}
        fetchPriority={i===0?'high':'low'} className={i===index?'current':''}/>)}
      <Atmosphere/>
      <PracticePutt key={index} still={paused||reduced}/>
    </div>
    <div className="wrap intro">
      <div className="eyebrow">Golf for good</div>
      <h1>Play with<br/><em>purpose.</em></h1>
      <p>Track your scores, enter monthly prize draws, and support a charity you love.</p>
      <div className="hero-links">
        <Link className="pill" to={isAuthenticated?'/dashboard':'/signup'}>{isAuthenticated?'Dashboard':'Get started'} <ArrowRight size={19}/></Link>
        <Link className="pill ghost" to="/#how"><CirclePlay size={22}/> How it works</Link>
      </div>
    </div>
    <div className="wrap course-controls">
      <div className="scenes">
        <button aria-label="Previous course" onClick={()=>step(-1)}><ArrowLeft size={18}/></button>
        <button aria-label="Next course" onClick={()=>step(1)}><ArrowRight size={18}/></button>
        <span className="scene-number">0{index+1}</span>
        <span className="ticks" aria-hidden="true">{courses.map(([id],i)=><i key={id} className={i===index?'selected':''}/>)}</span>
        <span aria-live="polite"><span key={index} className="scene-name">{courses[index][1]}</span></span>
      </div>
      <div className="ambience">
        <Sound visible={visible}/>
        {!reduced && <button aria-label={paused?'Resume motion':'Pause motion'} onClick={()=>setPaused(!paused)}>
          {paused?<Play size={15} fill="currentColor"/>:<Pause size={15} fill="currentColor"/>}
        </button>}
      </div>
    </div>
  </section>
}
