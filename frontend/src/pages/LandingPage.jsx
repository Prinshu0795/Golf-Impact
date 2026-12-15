import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import CourseHero from '../components/CourseHero'
import Modal from '../components/ui/Modal'
import { motion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, Flag, HeartHandshake, Trophy, RotateCw, Plus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { charityService, drawService } from '../services'

const benefits = [
  [Flag, 'Track your scores', 'Log one score per playing date.'],
  [Trophy, 'Win monthly prizes', 'Match all the numbers in a draw of three, four, or five.'],
  [HeartHandshake, 'Support a cause', 'Give at least 10% of your winnings.']
]

const questions = [
  ['Which scores count?', 'Enter one Stableford score per playing date, from 1 to 45. Your five most recent rounds provide your draw numbers.'],
  ['How are prizes shared?', 'Monthly plans and one-twelfth of each yearly plan fund the draw. The five-match tier gets 40% of the pool, four matches get 35%, and three get 25%. Winners in the same tier split its share.'],
  ['Can I change my charity?', 'Yes. Open Charity in your dashboard to choose a charity and set your donation between 10% and 100%.'],
  ['What happens if I win?', 'Open Rewards in your dashboard to check your results and upload your scorecard for review.']
]

const money = amount => Number(amount).toLocaleString('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0})
const drawDate = date => new Date(date).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})

function Results({draws}) {
  const [open,setOpen] = useState(false)
  const latest = draws[0]
  if (!latest) return <div className="results empty"><Link to="/#how">Explore the monthly draw <ArrowRight size={18}/></Link></div>
  const legacy = latest.winning_numbers?.some(n=>n>45 || n<1)
  return <section aria-label="Published draw results" className="results">
    <div className="wrap">
      <div className="latest">
        <div className="laurel"><Trophy size={26} strokeWidth={1.6}/></div>
        <div><h2>{legacy ? 'Archived draw' : 'Latest draw'}</h2><time dateTime={latest.draw_date}>{drawDate(latest.draw_date)}</time></div>
      </div>
      <div className="winning" aria-label="Winning numbers">{latest.winning_numbers?.map((n,i)=>
        <span key={n} style={{animationDelay:(i*85)+'ms'}}>{n}</span>)}</div>
      <div className="total"><span>Prize pool</span><strong>{money(latest.prize_pool)}</strong></div>
      <button className="past" onClick={()=>setOpen(true)}>View results <ArrowUpRight size={18}/></button>
    </div>
    <Modal title="Published draws" isOpen={open} onClose={()=>setOpen(false)} maxWidth="560px">
      {legacy && <p className="legacy-note">This archive includes numbers outside the current 1–45 score range.</p>}
      {draws.map(draw=><div key={draw.id} className="past-draw">
        <div><strong>{drawDate(draw.draw_date)}</strong><span>{money(draw.prize_pool)}</span></div>
        <div className="winning">{draw.winning_numbers?.map(n=><span key={n}>{n}</span>)}</div>
      </div>)}
    </Modal>
  </section>
}

function DrawExample() {
  const scores = [12,18,26,32,39]
  const [numbers,setNumbers] = useState([8,18,26,35,39])
  function roll() {
    const next = new Set()
    while (next.size < 5) next.add(1 + Math.floor(Math.random()*45))
    setNumbers([...next].sort((a,b)=>a-b))
  }
  const matches = scores.filter(n=>numbers.includes(n)).length
  return <div className="draw-example">
    <div>Sample scores</div>
    <div className="balls">{scores.map(n=><span className={numbers.includes(n)?'match':''} key={n}>{n}</span>)}</div>
    <div>Example draw</div>
    <div key={numbers.join()} className="balls rolled">{numbers.map((n,i)=><span style={{animationDelay:(i*70)+"ms"}} key={n} className={scores.includes(n)?'match':''}>{n}</span>)}</div>
    <div className="roll"><strong aria-live="polite">{matches} {matches===1?'match':'matches'}</strong>
      <button onClick={roll}><RotateCw size={16}/> Draw again</button></div>
  </div>
}

export default function LandingPage() {
  const { isAuthenticated } = useAuth()
  const [partners,setPartners] = useState([])
  const [draws,setDraws] = useState([])
  useEffect(()=>{
    charityService.getCharities().then(res=>setPartners(res.charities.sort((a,b)=>Number(b.is_featured)-Number(a.is_featured)).slice(0,3))).catch(()=>setPartners([]))
    drawService.getDraws().then(res=>setDraws(res.draws || [])).catch(()=>setDraws([]))
  },[])
  return <>
    <CourseHero/>
    <Results draws={draws}/>
    <div className="wrap story">
      <motion.section id="how" initial={{opacity:0,y:24}} whileInView={{opacity:1,y:0}} viewport={{once:true}}>
        <div><div className="eyebrow">How it works</div><h2>Every round counts.</h2>
          {benefits.map(([Icon,title,body])=><div key={title} className="step">
            <Icon strokeWidth={1.5}/><div><h3>{title}</h3><p>{body}</p></div>
          </div>)}
          <p>With an active plan, your five latest Stableford scores become your draw numbers. Try a sample draw here without changing your scores.</p>
        </div>
        <DrawExample/>
      </motion.section>
      <motion.section initial={{opacity:0,y:24}} whileInView={{opacity:1,y:0}} viewport={{once:true}} id="causes">
        <div><div className="eyebrow">Charities in India</div><h2>Choose your cause</h2><Link className="pill" to="/charities">Explore charities <ArrowRight size={17}/></Link></div>
        <div>{partners.map(c=><Link className="partner" key={c.id} to={'/charities/'+c.id}>{c.name}<ArrowRight size={18}/></Link>)}</div>
      </motion.section>
      <motion.section initial={{opacity:0,y:24}} whileInView={{opacity:1,y:0}} viewport={{once:true}} id="pricing">
        <div><div className="eyebrow">Pricing</div><h2>Join the monthly draw</h2><p>Create an account for free. Choose a plan when you’re ready to enter.</p></div>
        <div className="plans">{[['Monthly','799'],['Yearly','7,999']].map(([plan,price])=><Link key={plan} to={isAuthenticated?'/dashboard/subscription':'/signup'}>{plan}<strong>₹{price}</strong><ArrowRight/></Link>)}</div>
      </motion.section>
      <motion.section initial={{opacity:0,y:24}} whileInView={{opacity:1,y:0}} viewport={{once:true}} id="faq"><div><div className="eyebrow">FAQs</div><h2>Common questions</h2><Link to="/support">Contact support →</Link></div>
        <div>{questions.map(([q,a])=><details key={q}><summary>{q}<Plus size={19}/></summary><p>{a}</p></details>)}</div>
      </motion.section>
    </div>
  </>
}
