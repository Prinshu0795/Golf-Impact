import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import BrandLogo from './BrandLogo'
import ThemeToggle from './FloatingThemeToggle'

const links = [['Home','/'], ['How it works','/#how'], ['Charities','/charities'], ['Pricing','/#pricing'], ['FAQs','/#faq'], ['Support','/support']]

export default function Navbar() {
  const { isAuthenticated } = useAuth()
  const [open, setOpen] = useState(false)
  const { pathname, hash, key } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else window.scrollTo(0,0)
  }, [key,hash])
  return <header className="mast" onKeyDown={e => e.key === 'Escape' && setOpen(false)}>
    <div className="wrap bar" onClick={e => e.target.closest('a') && setOpen(false)}>
      <Link to="/"><BrandLogo/></Link>
      <nav className={open ? 'expanded' : ''}>
        {links.map(([label,href]) => <Link key={href} aria-current={pathname + hash === href ? 'page' : undefined} to={href}>{label}</Link>)}
      </nav>
      <div className="actions">
        <ThemeToggle/>
        {!isAuthenticated && <Link to="/login">Log in</Link>}
        <Link className="pill" to={isAuthenticated ? '/dashboard' : '/signup'}>{isAuthenticated ? 'Dashboard' : 'Get started'} <ArrowUpRight size={17}/></Link>
        <button className="hamburger" aria-label="Menu" aria-expanded={open} onClick={()=>setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
      </div>
    </div>
  </header>
}
