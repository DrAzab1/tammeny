import { Component, StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { clear } from './storage'

/** A crash in front of an audience shows a way back, never a white page. */
class Safety extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return <main className="wrap"><div className="card center"><h1>حدثت مشكلة في العرض</h1><p lang="en">Something went wrong in the demo</p>
      <button type="button" className="btn fill" onClick={() => { clear(); location.reload() }}>ابدأ من الأول · Start over</button></div></main>
  }
}
createRoot(document.getElementById('root')!).render(<StrictMode><Safety><App /></Safety></StrictMode>)

// Only for the published link: the APK and the one-file version are already offline.
if (location.protocol === 'https:' && location.hostname !== 'localhost' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(async () => {
    // The first visit loads its files before the worker starts, so keep them now.
    const used = performance.getEntriesByType('resource').map((e) => e.name).filter((u) => u.startsWith(location.origin) && !u.endsWith('/sw.js'))
    await (await caches.open('tammeny')).addAll([...new Set([new URL('./', location.href).href, ...used])])
    // The list of real facilities is kept for offline use later, well after the first screen.
    setTimeout(() => void import('./ref').then((x) => x.loadRef()).catch(() => {}), 8000)
  }).catch(() => {})
}
