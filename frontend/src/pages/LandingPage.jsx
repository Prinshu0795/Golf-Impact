import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CirclePlay, Flag, HeartHandshake, Trophy, RotateCw, Plus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { charityService, drawService } from '../services'

const benefits = [
  [Flag, 'Track your scores', 'Log your last five rounds.'],
  [Trophy, 'Win monthly prizes', 'Match your scores in the draw.'],
  [HeartHandshake, 'Support a cause', 'Give at least 10% of your winnings.']
]

const questions = [
  ['Which scores count?', 'Enter one Stableford score per playing date, from 1 to 45. Your five most recent rounds provide your draw numbers.'],
  ['How are prizes shared?', 'Monthly plans and one-twelfth of each yearly plan fund the draw. The five-match tier gets 40% of the pool, four matches get 35%, and three get 25%. Winners in the same tier split its share.'],
  ['Can I change my charity?', 'Yes. Open Charity in your dashboard to choose a partner and set your donation between 10% and 100%.'],
  ['What happens if I win?', 'Open Rewards in your dashboard to check your results and upload your scorecard for review.']
]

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
    <div className="balls">{numbers.map(n=><span key={n} className={scores.includes(n)?'match':''}>{n}</span>)}</div>
    <div className="roll"><strong aria-live="polite">{matches} {matches===1?'match':'matches'}</strong>
      <button onClick={roll}><RotateCw size={16}/> Draw again</button></div>
  </div>
}

export default function LandingPage() {
  const { isAuthenticated } = useAuth()
  const [partners,setPartners] = useState([])
  const [draw,setDraw] = useState(null)
  useEffect(()=>{
    charityService.getCharities({featured:true}).then(res=>setPartners(res.charities.slice(0,3))).catch(()=>setPartners([]))
    drawService.getDraws().then(res=>setDraw(res.draws[0])).catch(()=>setDraw(null))
  },[])
  return <>
    <section className="fairway">
      <div className="wrap">
        <div className="eyebrow">Golf for good</div>
        <h1>Play golf.<br/><em>Give back.</em></h1>
        <p>Track your scores, enter monthly prize draws, and support the charities you care about.</p>
        <div className="hero-links">
          <Link className="pill" to={isAuthenticated?'/dashboard':'/signup'}>{isAuthenticated?'Dashboard':'Get started'} <ArrowRight size={19}/></Link>
          <Link className="pill ghost" to="/#how"><CirclePlay size={21}/> How it works</Link>
        </div>
      </div>
    </section>
    <div className="benefits"><div className="wrap">
      {benefits.map(([Icon,title,body])=><div key={title}><i><Icon size={27} strokeWidth={1.7}/></i><div><h3>{title}</h3><p>{body}</p></div></div>)}
    </div></div>
    <div className="wrap story">
      <section id="how">
        <div><div className="eyebrow">How it works</div><h2>From scorecard to draw</h2>
          <p>Choose a charity and activate a plan. Your latest five Stableford scores become your numbers in the monthly draw. Match three or more to qualify for a prize.</p>
          <p>Try a sample draw to see which numbers match. Your own scores stay unchanged.</p>
          {draw && <strong>Latest published pool · ₹{Number(draw.prize_pool).toLocaleString('en-IN')}</strong>}
        </div>
        <DrawExample/>
      </section>
      <section id="causes">
        <div><div className="eyebrow">Partner charities</div><h2>Choose your cause</h2><Link className="pill" to="/charities">Explore charities <ArrowRight size={17}/></Link></div>
        <div>{partners.map(c=><Link className="partner" key={c.id} to={'/charities/'+c.id}>{c.name}<ArrowRight size={18}/></Link>)}</div>
      </section>
      <section id="pricing">
        <div><div className="eyebrow">Pricing</div><h2>Join the monthly draw</h2><p>Create an account for free. Choose a plan when you’re ready to enter.</p></div>
        <div className="plans">{[['Monthly','799'],['Yearly','7,999']].map(([plan,price])=><Link key={plan} to={isAuthenticated?'/dashboard/subscription':'/signup'}>{plan}<strong>₹{price}</strong><ArrowRight/></Link>)}</div>
      </section>
      <section id="faq"><div><div className="eyebrow">FAQs</div><h2>Common questions</h2><Link to="/support">Contact support →</Link></div>
        <div>{questions.map(([q,a])=><details key={q}><summary>{q}<Plus size={19}/></summary><p>{a}</p></details>)}</div>
      </section>
    </div>
  </>
}
