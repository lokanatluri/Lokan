import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowRight, Banknote, CreditCard, Landmark, LayoutDashboard, Lock,
  MapPin, ShieldCheck, Truck, Vault, Wallet, X,
} from 'lucide-react'
import { Odds, Row, Slab, chance, grade, money, rarity, useShop } from './common'
import { Opening, Receipt } from './opening'
import { tilt, useStill } from './prism'

function Details({ card, compact = false }) {
  return <div className={compact ? 'summary' : 'detail'} {...tilt}>
    {card ? <Slab card={card} /> : <img src="/pack.webp" alt="" />}
    <div>
      <h3>{card?.name ?? 'All-Star Mix'}</h3>
      <p>{card ? `${rarity(card)} · ${card.sport} · ${card.finish} · ${grade(card)}` : 'Series 01 · 1 graded card'}</p>
    </div>
  </div>
}

function Checkout() {
  const { shop: { pool, terms }, act } = useShop()
  return <>
    <Details compact />
    <Row label="1 × All-Star Mix">{money(terms.price)}</Row>
    <Row label="Tax & fees (demo)">$0</Row>
    <Row label="Total today" total>{money(terms.price, true)}</Row>
    <p className="method"><CreditCard /> Demo card •••• 4242</p>
    <details>
      <summary>Current odds · {pool.total} cards left</summary>
      <Odds />
    </details>
    <p>Random draw, {money(pool.average)} average estimated value. Your card may be worth less than the pack. Keep it free in the vault, add {money(terms.shipping)} for insured shipping, or take an 80% cash offer.</p>
    <button className="primary" onClick={() => act('buy')}><Lock size={16} />Confirm &amp; open • {money(terms.price)}</button>
    <small>Simulation only. You won’t be charged.</small>
  </>
}

function CardDialog({ type, card }) {
  const { shop: { terms, pool }, open } = useShop()
  const reveal = type === 'reveal'
  return <>
    <Details card={card} />
    <Row label="Estimated value">{money(card.value)}</Row>
    {type === 'card' ? <>
      <Row label="Instant cash offer">{money(card.offer)}</Row>
      <Row label={`Copies left: ${card.count} of ${pool.total}`} total>{chance(card.count, pool.total)} chance</Row>
      <p>2026 Ripline • Fictional RGC grade. Example shown; each copy has a unique serial number.</p>
      <a href="#shop" className="primary" onClick={() => open(null)}>Back to pack <ArrowRight size={17} /></a>
    </> : <>
      {reveal && <button className="primary" onClick={() => open('sell', card)}><Banknote size={19} />Take {money(card.offer)} offer</button>}
      {reveal && <button className="outline" onClick={() => open('vault', card)}><Vault size={19} />Keep in vault • Free</button>}
      <button className={reveal ? 'outline' : 'primary'} onClick={() => open('ship', card)}><Truck size={19} />Ship insured • {money(terms.shipping)}</button>
      <small>{reveal ? 'The offer is 80% of estimated value. Keeping or shipping ends the offer.' : `Partner vault • Serial #${card.id}`}</small>
    </>}
  </>
}

function Decision({ type, card }) {
  const { shop: { terms }, act } = useShop()
  return <>
    <Details card={card} compact />
    {type === 'ship' ? <>
      <p className="method"><MapPin /> Sample address • Brooklyn, NY 11201</p>
      <Row label={`Insured up to ${money(card.value)}`}>{money(terms.shipping)}</Row>
      <Row label="Demo card •••• 4242" total>{money(terms.shipping, true)}</Row>
      <p>The partner handles packing, insurance and delivery. Shipping is charged at cost. This final choice ends any open offer. No real charge or shipment.</p>
      <button className="primary" onClick={() => act(type)}>Request shipping • {money(terms.shipping)}</button>
    </> : type === 'sell' ? <>
      <Row label="Estimated value">{money(card.value)}</Row>
      <Row label="Your offer (80%)" total>{money(card.offer)}</Row>
      <p>You’ll get demo cash in your wallet. The partner keeps this card. This decision is final.</p>
      <button className="primary" onClick={() => act(type)}>Accept {money(card.offer)} offer</button>
    </> : <>
      <p>Your card stays in the partner vault for free. You can request insured shipping later for {money(terms.shipping)}. Keeping it permanently closes your {money(card.offer)} offer.</p>
      <button className="primary" onClick={() => act(type)}>Confirm keep</button>
    </>}
  </>
}

function WalletDialog({ confirm }) {
  const { shop: { balance, owner }, open, act } = useShop()
  return <>
    <div className="amount"><span>Available demo cash</span><b>{money(balance, true)}</b></div>
    {confirm ? <>
      <p className="method"><Landmark /> Demo bank •••• 6789</p>
      <Row label="Fee">$0</Row>
      <Row label="Transfer total" total>{money(balance, true)}</Row>
      <p>Entire wallet balance. This is a simulated bank transfer. No real money will move.</p>
      <button className="primary" onClick={() => act('withdraw')}>Confirm withdrawal</button>
    </> : <>
      <Row label="Cash offers accepted">{money(owner.offers)}</Row>
      <Row label="Withdrawn">{money(owner.withdrawn)}</Row>
      <p>Only accepted offers go into this demo wallet. Pack purchases and shipping use the separate demo card.</p>
      <button disabled={!balance} className="primary" onClick={() => open('withdraw')}>Withdraw {money(balance)}</button>
      <a href="#activity" className="outline" onClick={() => open(null)}>View activity</a>
    </>}
  </>
}

function Success({ action, card }) {
  const { open, shop: { balance, history } } = useShop()
  const [title, message, href, label] = {
    vault: ['Saved in your vault', `${card?.name} is in partner storage. Request shipping anytime.`, 'vault', 'View my vault'],
    ship: ['Shipping requested', `Demo request #${history[0].id} for ${card?.name} is with the partner. No real shipment will be sent.`, 'activity', 'View activity'],
    sell: ['Offer accepted', `Your wallet now has ${money(balance)} in demo cash. The partner kept the card.`, null, 'Open wallet'],
    withdraw: ['Withdrawal complete', `${money(-history[0].amount)} moved to your demo bank. No real funds were transferred.`, 'activity', 'View activity'],
  }[action]
  return <div className="success">
    <Receipt action={action} card={card} />
    <h3>{title}</h3><p>{message}</p>
    {href ? <a className="primary" href={`#${href}`} onClick={() => open(null)}>{label}</a> :
      <button className="primary" onClick={() => open('wallet')}>{label}</button>}
    <a className="outline" href="#shop" onClick={() => open(null)}>Back to shop</a>
  </div>
}

const titles = {
  odds: 'Pack odds', checkout: 'Checkout', reveal: 'Your pull', card: 'Card details',
  sell: 'Accept offer?', ship: 'Insured shipping', vault: 'Keep this card?', owned: 'Vault card',
  wallet: 'My wallet', withdraw: 'Withdraw cash', menu: 'Demo account', help: 'About Ripline',
  success: 'Confirmed', error: 'Check your activity',
}

export function Dialog() {
  const { modal: { type, card, result, opening }, shop: { pool, orders }, open, busy } = useShop()
  const ref = useRef(null)
  const still = useStill()
  const [playing, setPlaying] = useState(!!opening && !still)
  useEffect(() => {
    const node = ref.current
    node.showModal()
    return () => node.close()
  }, [])
  useEffect(() => {
    if (!playing) return
    if (still) { setPlaying(false); return }
    const timer = setTimeout(() => setPlaying(false), 4100)
    return () => clearTimeout(timer)
  }, [playing, still])
  const back = ['sell', 'vault', 'ship'].includes(type)
    ? (orders.some(o => o.card.id === card.id && o.status === 'vault') ? 'owned' : 'reveal')
    : type === 'withdraw' ? 'wallet' : null
  return <dialog aria-label={playing ? 'Opening pack' : titles[type]} ref={ref}
    className={playing ? 'projector' : ''} data-rarity={card && rarity(card)}
    onCancel={e => { e.preventDefault(); if (playing) setPlaying(false); else if (!busy) open(null) }}
    onClick={e => { if (e.target === ref.current && !busy) open(null) }}>
    {playing ? <Opening card={card} finish={() => setPlaying(false)} /> :
    <div className={`sheet ${type}`} aria-busy={busy} {...tilt}>
      <header>
        {back && <button aria-label="Back" onClick={() => open(back, card)}><ArrowLeft /></button>}
        <h2>{titles[type]}</h2>
        {type === 'reveal' && <span className="tier">{rarity(card)}</span>}
        <button aria-label="Close" onClick={() => open(null)}><X size={21} /></button>
      </header>
      {type === 'odds' && <>
        <p>One random card from {pool.total} remaining in Series 01. Every copy has an equal chance. Odds update after every pack.</p>
        <Odds />
        <Row label="Average estimated value" total>{pool.total ? money(pool.average) : '—'}</Row>
        <p>Initial mix: 65 × $30, 25 × $55, 9 × $100 and 1 × $275. Initial average: $45. Percentages rounded; values, grades and offers simulated.</p>
        <a href="#cards" className="outline" onClick={() => open(null)}>See remaining cards <ArrowRight size={17} /></a>
      </>}
      {type === 'checkout' && <Checkout />}
      {['card', 'owned', 'reveal'].includes(type) && <CardDialog type={type} card={card} />}
      {['sell', 'ship', 'vault'].includes(type) && <Decision type={type} card={card} />}
      {['wallet', 'withdraw'].includes(type) && <WalletDialog confirm={type === 'withdraw'} />}
      {type === 'success' && <Success action={result} card={card} />}
      {type === 'menu' && <>
        <p>Shared local demo • No real transactions</p>
        <button className="outline" onClick={() => open('wallet')}><Wallet size={18} /> My wallet</button>
        <a href="#owner" className="outline" onClick={() => open(null)}><LayoutDashboard size={18} /> Owner view</a>
        <button className="outline" onClick={() => open('help')}><ShieldCheck size={18} /> About this demo</button>
      </>}
      {type === 'help' && <>
        <p>Ripline is a single-account simulation. Athletes, cards, RGC grades, valuations and bank details are fictional. No money, inventory or deliveries are real.</p>
        <p>A simulated partner reserves the entire series, stores vaulted cards and handles insured delivery. No card is drawn twice. Resume any unfinished decision from the shop or Activity.</p>
        <p>Everyone using this local demo shares the same collection and can see the owner view.</p>
      </>}
      {type === 'error' && <><p role="alert">{result}</p><button className="primary" onClick={() => location.reload()}>Refresh shop</button></>}
    </div>}
  </dialog>
}
