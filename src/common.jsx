import React, { createContext, useContext } from 'react'
import { ArrowRight, ChartNoAxesColumn, CheckCircle2 } from 'lucide-react'
import { tilt } from './prism'

export const Shop = createContext(null)
export const useShop = () => useContext(Shop)
export const money = (cents, fixed = false) => ((cents || 0) / 100).toLocaleString('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: fixed || cents % 100 ? 2 : 0,
})
export const date = at => new Date(at).toLocaleString('en-US', {
  timeZone: 'America/New_York', month: 'short', day: 'numeric',
  hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
})
export const statuses = {
  pending: 'Awaiting decision', vault: 'In vault', sell: 'Offer accepted', ship: 'Shipping requested',
}
export const grade = card => `RGC ${card.grade}`
export const rarity = card => ({ 3000: 'Core', 5500: 'Prism', 10000: 'Rare', 27500: 'Legendary' })[card.value]
export const chance = (count, total) => total ? `${Number((count * 100 / total).toFixed(2))}%` : '—'

export function Slab({ card }) {
  if (!card) return null
  return <div className="slab" role="img" aria-label={`${card.name}, ${card.finish}, ${grade(card)}, #${card.id}`}>
    <div className="label" aria-hidden="true">
      <span>2026 RIPLINE • {card.finish}<br /><b>{card.name}</b><i />{card.id}</span>
      <em>RGC</em>
      <strong><small>{card.grade === 10 ? 'GEM MT' : 'MINT'}</small>{card.grade}</strong>
    </div>
    <img alt="" src={`/${card.art}.webp`} />
  </div>
}

export function PurchaseButtons() {
  const { shop: { pool, orders, terms }, open } = useShop()
  const pending = orders.find(o => o.status === 'pending')
  return <div className="actions">
    <button className="primary" disabled={!pending && !pool.total}
      onClick={() => pending ? open('reveal', pending.card) : open('checkout')}>
      {pending ? 'Resume pack' : pool.total ? `Open pack • ${money(terms.price)}` : 'Sold out'}
      <ArrowRight size={19} />
    </button>
    <button className="outline" onClick={() => open('odds')}><ChartNoAxesColumn size={18} />View odds</button>
  </div>
}

export function Cards({ cards, owned = false }) {
  const { open } = useShop()
  return <div className="cards">
    {cards.map(card => <button key={card.id} className={`tile ${card.art}`} {...tilt}
      data-rarity={rarity(card)}
      onClick={() => open(owned ? 'owned' : 'card', card)}>
      <div className="showcase">
        <div className="tags"><span>{rarity(card)}</span><b>{money(card.value)}</b></div>
        <Slab card={card} />
      </div>
      <div className="caption">
        <h3>{card.name}</h3>
        <p>{card.finish} <span>·</span> {grade(card)}</p>
        {owned && <small><CheckCircle2 size={14} /> In vault • #{card.id}</small>}
      </div>
    </button>)}
  </div>
}

export function Odds() {
  const { shop: { pool } } = useShop()
  return <table>
    <thead><tr><th>Est. value</th><th>Offer</th><th>Left</th><th>Odds</th></tr></thead>
    <tbody>{pool.tiers.map(({ value, offer, count }, i) =>
      <tr key={value}>
        <td><i className={`dot tier${i}`} />{money(value)} <small>{rarity({ value })}</small></td>
        <td>{money(offer)}</td><td>{count}</td><td>{chance(count, pool.total)}</td>
      </tr>)}</tbody>
  </table>
}

export function Row({ label, children, total = false }) {
  return <div className={`row ${total ? 'total' : ''}`}><span>{label}</span><b>{children}</b></div>
}
