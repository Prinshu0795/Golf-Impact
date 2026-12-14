import { useMotionPreference } from './useMotionPreference'
import { useState } from 'react'
import { motion } from 'framer-motion'

const dateLabel = value => new Date(value).toLocaleDateString('en-GB', {
  day:'numeric', month:'short', timeZone:'UTC'
})

export default function ScoreChart({scores}) {
  const [selection,setSelection] = useState(null)
  const reduced = useMotionPreference()
  if (!scores.length) return null
  const rounds = scores.slice(0,5).reverse()
  const current = rounds.find(round=>round.id===selection) || rounds.at(-1)
  const average = rounds.reduce((total,round)=>total+Number(round.score),0)/rounds.length
  const max = Math.max(45,...rounds.map(round=>round.score))
  return <section className="round-chart" aria-label="Recent rounds">
    <div className="round-summary">
      <span className="eyebrow">Round average</span>
      <strong>{average.toFixed(1)}</strong>
      <p>Across {rounds.length} saved {rounds.length===1?'round':'rounds'}</p>
      <output>{dateLabel(current.score_date)} · {current.score} points{current.notes && ' · '+current.notes}</output>
    </div>
    <div className="round-bars">
      {rounds.map((round,i)=>
        <button key={round.id} aria-pressed={current.id===round.id}
          aria-label={dateLabel(round.score_date)+', '+round.score+' points'}
          onClick={()=>setSelection(round.id)}>
          <span>{round.score}</span>
          <motion.i initial={reduced ? false : {height:0}} animate={{height:(round.score/max*72)+'%'}}
            transition={{duration:reduced?0:.6,delay:reduced?0:i*.07}}/>
          <small>{dateLabel(round.score_date)}</small>
        </button>
      )}
    </div>
  </section>
}
