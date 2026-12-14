import { Sun, Moon } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

export default function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme()
  return <button type="button" className="theme-switch" onClick={toggleTheme} aria-label="Toggle theme">
    {isDark ? <Sun size={19}/> : <Moon size={19}/>}
  </button>
}
