import { Link } from 'react-router-dom'
import BrandLogo from './BrandLogo'

export default function Footer() {
  return <footer><div className="wrap">
    <Link to="/"><BrandLogo/></Link>
    <Link to="/charities">Charities</Link><Link to="/#faq">FAQs</Link><Link to="/support">Contact support</Link>
    <small>© {new Date().getFullYear()} Golf Impact</small>
  </div></footer>
}
