import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ChevronDown, History, Layers, LayoutDashboard, Vault, Wallet } from 'lucide-react'
import '@fontsource-variable/inter'
import '@fontsource/barlow-condensed/latin-800-italic.css'
import '@fontsource/barlow-condensed/latin-900-italic.css'
import { Shop, money, useShop } from './common'
import { Activity, Catalogue, Collection, Owner, Storefront } from './pages'
import { Dialog } from './dialogs'
import './styles.css'

const pages = { shop: Storefront, cards: Catalogue, vault: Collection, activity: Activity, owner: Owner }
const route = () => Object.hasOwn(pages, location.hash.slice(1)) ? location.hash.slice(1) : 'shop'

function Header({ page }) {
  const { shop, open } = useShop()
  return <header className="mast">
    <div className="wrap">
      <a className="brand" href="#shop"><img src="/mark.svg" alt="" />Ripline</a>
      <span className="demo">Demo</span>
      <nav>
        {[
          ['shop', 'Pack shop', Layers], ['vault', 'My vault', Vault], ['activity', 'Activity', History],
        ].map(([key, title, Icon]) => <a href={`#${key}`} key={key}
          aria-current={(page === 'cards' ? 'shop' : page) === key ? 'page' : undefined}>
          <Icon size={18} /> {title}
        </a>)}
      </nav>
      <button className="balance" aria-label={`Wallet ${money(shop.balance, true)}`} onClick={() => open('wallet')}>
        <Wallet size={18} /> {money(shop.balance, true)}
      </button>
      <button className="avatar" aria-label="Account menu" onClick={() => open('menu')}>
        <span>JD</span><ChevronDown size={16} />
      </button>
    </div>
  </header>
}

function App() {
  const [shop, setShop] = useState(null)
  const [page, setPage] = useState(route)
  const [modal, setModal] = useState(null)
  const [busy, setBusy] = useState(false)
  const [offline, setOffline] = useState(false)
  const lock = useRef(false)

  useEffect(() => {
    function navigate() {
      setPage(route())
      if (!lock.current) setModal(null)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  useEffect(() => {
    if (modal) return
    const controller = new AbortController()
    async function refresh() {
      try {
        const res = await fetch('/api/shop', { signal: controller.signal })
        if (!res.ok) throw new Error()
        const data = await res.json()
        if (!controller.signal.aborted) {
          setShop(prev => prev && data.revision <= prev.revision ? prev : data)
          setOffline(false)
        }
      } catch {
        if (!controller.signal.aborted) setOffline(true)
      }
    }
    refresh()
    window.addEventListener('focus', refresh)
    return () => { controller.abort(); window.removeEventListener('focus', refresh) }
  }, [modal, page])

  function open(type, card, result) {
    if (!lock.current) setModal(type ? { type, card, result } : null)
  }

  async function act(action) {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    try {
      const res = await fetch('/api/shop', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ revision: shop.revision, action, card: modal.card?.id }),
      })
      const data = await res.json()
      if (!res.ok) {
        if (data.shop) setShop(data.shop)
        setModal({ type: 'error', result: data.message })
        return
      }
      setShop(data)
      setModal(action === 'buy' ? { type: 'reveal', card: data.orders[0].card, opening: true } :
        { type: 'success', result: action, card: modal.card })
    } catch {
      setModal({ type: 'error', result: 'We couldn’t verify the result. Refresh and check Activity before trying again.' })
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  if (offline) return <div className="empty"><p>The demo shop is offline.</p>
    <button className="primary" onClick={() => location.reload()}>Try again</button></div>
  if (!shop) return <div className="empty">Loading shop…</div>
  const Page = pages[page]
  return <Shop.Provider value={{ shop, modal, open, act, busy }}>
    <Header page={page} />
    <main><Page /></main>
    <footer className="wrap">
      <span>Ripline demo · No real money or shipments</span>
      <a href="#owner"><LayoutDashboard size={16} /> Owner view</a>
    </footer>
    {modal && <Dialog key={modal.type} />}
  </Shop.Provider>
}

createRoot(document.getElementById('root')).render(<App />)
