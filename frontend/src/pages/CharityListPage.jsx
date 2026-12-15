import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { charityService } from '../services';
import { Search, Heart, ArrowUpRight, Leaf, GraduationCap, HeartPulse, Flag, Star } from 'lucide-react';
import Spinner from '../components/ui/Spinner';

function causeIcon(category) {
  if (/youth|education/i.test(category)) return GraduationCap
  if (/environment|nature/i.test(category)) return Leaf
  if (/health/i.test(category)) return HeartPulse
  if (/sport/i.test(category)) return Flag
  return Heart
}

export default function CharityListPage() {
  const [charities, setCharities] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('');

  const [failure, setFailure] = useState('');
  useEffect(() => {
    charityService.getCategories().then(res => setCategories(res.categories || [])).catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    let current = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setFailure('');
      try {
        const res = await charityService.getCharities({search: search || undefined, category: activeCategory || undefined});
        if (current) setCharities(res.charities || []);
      } catch (err) {
        if (current) setFailure(err.message);
      } finally {
        if (current) setLoading(false);
      }
    }, 180);
    return () => { current = false; clearTimeout(timer); };
  }, [search, activeCategory]);

  return <div className="directory">
    <header className="directory-cover">
      <div className="wrap">
        <div className="eyebrow">Charities in India</div>
        <h1>Choose your cause.</h1>
        <p>Choose where at least 10% of your winnings will go.</p>
        <label className="search-box">
          <Search size={19}/>
          <input type="search" value={search} onChange={e=>setSearch(e.target.value)}
            aria-label="Search charities" placeholder="Search charities..."/>
        </label>
      </div>
    </header>
    <div className="wrap">
      <div className="filters">
        {['',...categories].map(category=>
          <button key={category} aria-pressed={category===activeCategory} onClick={()=>setActiveCategory(category)}>
            {category || 'All'}
          </button>
        )}
      </div>
      {loading ? <Spinner size={36}/> : failure ? <p role="alert">{failure}</p> :
        charities.length===0 ? <p role="status">No charities found. Try a different search.</p> :
        <div className="charity-cards">{charities.map((charity,i)=>{
          const Icon = causeIcon(charity.category)
          return <motion.article key={charity.id} className="card cause"
            initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{delay:Math.min(i,6)*.055}}>
            <div className="cause-head">
              <i><Icon size={25} strokeWidth={1.6}/></i>
              {charity.is_featured && <span><Star size={14}/> Featured</span>}
            </div>
            <small>{charity.category}</small>
            <h2>{charity.name}</h2>
            <p>{charity.short_description}</p>
            <div className="cause-foot">
              <span>₹{Number(charity.total_raised||0).toLocaleString('en-IN')} raised</span>
              <Link to={'/charities/'+charity.id} aria-label={'View Profile of '+charity.name}>View Profile <ArrowUpRight size={16}/></Link>
            </div>
          </motion.article>
        })}</div>}
    </div>
  </div>
}
