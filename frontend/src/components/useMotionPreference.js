import { useSyncExternalStore } from 'react'

const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
const read = () => preference.matches
function subscribe(onChange) {
  preference.addEventListener('change', onChange)
  return () => preference.removeEventListener('change', onChange)
}

export function useMotionPreference() {
  return useSyncExternalStore(subscribe, read)
}
