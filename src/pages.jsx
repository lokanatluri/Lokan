import React, { useState } from 'react'
import {
  ArrowLeft, ArrowRight, ArrowUpRight, Banknote, Box, ChevronRight, CreditCard,
  History, Landmark, PackageOpen, ShieldCheck, Star, Truck, Vault,
} from 'lucide-react'
import { Cards, Odds, PurchaseButtons, Row, Slab, date, grade, money, statuses, useShop } from './common'
import { Pack, Vapor, tilt } from './prism'

function Product({ cards }) {
  return <div className="product" aria-hidden="true" {...tilt}>
    <div className="orbit" />
    <div className="orbit second" />
    <div className="fan">
      <Slab card={cards[0]} />
      <Slab card={cards[1]} />
      <Pack />
    </div>
    <div className="flints">{Array.from({ length: 18 }, (_, i) => <i key={i} style={{
      left: `${(i*43)%102}%`, top: `${(i*71+9)%98}%`, animationDelay: `${-.41*i}s`,
    }} />)}</div>
  </div>
}

export function Storefront() {
  const { shop: { pool }, open, modal } = useShop()
  return <>
    <section className="hero">
      <Vapor paused={!!modal} />
      <div className="wrap banner">
        <div className="pitch">
          <div className="kicker"><span><Star size={13} fill="currentColor" /> Series 01</span>
            <i />{pool.total} {pool.total === 1 ? 'pack' : 'packs'} left</div>
          <h1>All-Star <span>Mix</span></h1>
          <p>One graded card per pack. Basketball, football &amp; baseball.</p>
          <div className="metrics">
            {[[pool.floor, 'Floor'], [pool.average, 'Avg. value'], [pool.ceiling, 'Ceiling']].map(([value, label]) =>
              <div key={label}><b>{pool.total ? money(value) : '—'}</b><span>{label}</span></div>)}
          </div>
          <PurchaseButtons />
        </div>
        <Product cards={pool.cards} />
      </div>
    </section>
    <section className="wrap pulls">
      <div className="section-title">
        <h2>Top pulls</h2>
        {pool.total > 0 && <a href="#cards">View all cards <ArrowRight size={17} /></a>}
      </div>
      {pool.total ? <Cards cards={pool.cards.slice(0, 5)} /> : <p>All 100 cards have been pulled.</p>}
    </section>
    <section className="wrap steps">
      <div className="section-title"><h2>How it works</h2></div>
      <div>
        <article><PackageOpen /><h3>Open a pack</h3><p>Check the odds, then draw one card at random from the remaining partner stock.</p></article>
        <article><ShieldCheck /><h3>Keep it or ship it</h3><p>Store it free in the partner vault or request insured shipping at cost, now or later.</p></article>
        <article><Banknote /><h3>Or take an offer</h3><p>Before keeping it, take 80% of its estimated value as withdrawable demo cash.</p></article>
      </div>
      <button className="link" onClick={() => open('help')}>About this demo <ChevronRight size={16} /></button>
    </section>
  </>
}

export function Catalogue() {
  const { shop: { pool } } = useShop()
  const [sport, setSport] = useState('All')
  const cards = pool.cards.filter(c => sport === 'All' || c.sport === sport)
  return <section className="wrap page">
    <a href="#shop"><ArrowLeft size={16} /> Pack shop</a>
    <h2>All-Star Mix</h2>
    <p>{pool.total} of {pool.size} cards remaining • Select a design for its odds and offer.</p>
    <div className="filters">
      {['All', 'Basketball', 'Football', 'Baseball'].map(s =>
        <button key={s} aria-pressed={sport === s} onClick={() => setSport(s)}>{s}</button>)}
    </div>
    {cards.length ? <Cards cards={cards} /> : <p>No cards left in this category.</p>}
  </section>
}

function Pending() {
  const { shop: { orders }, open } = useShop()
  const pending = orders.find(o => o.status === 'pending')
  return pending && <button className="resume" onClick={() => open('reveal', pending.card)}>
    <PackageOpen size={21} /> Finish your last pack <ArrowRight size={18} />
  </button>
}

function Empty({ Icon, title, text }) {
  return <div className="empty panel">
    <Icon size={38} /><h3>{title}</h3><p>{text}</p>
    <a href="#shop" className="primary">Explore packs <ArrowRight size={17} /></a>
  </div>
}

export function Collection() {
  const { shop: { orders } } = useShop()
  const cards = orders.filter(o => o.status === 'vault').map(o => o.card)
  return <section className="wrap page">
    <h2>My vault</h2>
    <p>{cards.length} stored • {money(cards.reduce((s, c) => s + c.value, 0))} estimated value</p>
    <Pending />
    {cards.length ? <Cards cards={cards} owned /> :
      <Empty Icon={Vault} title="Your vault is empty" text="Keep a card after the reveal and it’ll be stored here for free." />}
  </section>
}

const labels = {
  buy: ['Pack opened', PackageOpen, 'Demo card'],
  sell: ['Cash offer accepted', Banknote, 'Wallet'],
  vault: ['Saved in vault', Vault, 'Free'],
  ship: ['Insured shipping requested', Truck, 'Demo card'],
  withdraw: ['Withdrawal complete', Landmark, 'Wallet'],
}

function Events({ events }) {
  const { shop: { orders } } = useShop()
  return <div className="events">{events.map(e => {
    const [label, Icon, method] = labels[e.action]
    const order = orders.find(o => o.card.id === e.card)
    return <div key={e.id} className="event">
      <Icon size={20} />
      <div><b>{label}</b><small>{order ? `${order.card.name} #${e.card}` : 'Demo bank •• 6789'} · {date(e.at)}</small></div>
      <div>{e.amount !== 0 && <b className={e.amount > 0 ? 'green' : ''}>{e.amount > 0 && '+'}{money(e.amount)}</b>}<small>{method}</small></div>
    </div>
  })}</div>
}

export function Activity() {
  const { shop, open } = useShop()
  return <section className="wrap page narrow">
    <div className="section-title"><h2>Activity</h2>
      <button className="link" onClick={() => open('wallet')}>Wallet <ArrowUpRight size={16} /></button>
    </div>
    <p>Demo purchases, card decisions, shipping requests and withdrawals.</p>
    <Pending />
    {shop.history.length ? <div className="panel"><Events events={shop.history} /></div> :
      <Empty Icon={History} title="No activity yet" text="Your demo transactions will appear here." />}
  </section>
}

export function Owner() {
  const { shop: { owner, orders, pool, history, balance, terms } } = useShop()
  const sold = orders.filter(o => o.status === 'sell').length
  const pending = orders.filter(o => o.status === 'pending').length
  const shipped = orders.filter(o => o.status === 'ship').length
  const payouts = history.filter(e => ['withdraw', 'sell'].includes(e.action))
  return <section className="wrap page owner">
    <a href="#shop"><ArrowLeft size={16} /> Back to shop</a>
    <h2>Owner view</h2>
    <p>Series 01 • Simulated partner, orders and costs. All figures in USD.</p>
    <div className="overview">
      <div><span>Orders</span><b>{orders.length}</b></div>
      <div><span>Reserved stock</span><b>{pool.total} / {pool.size}</b></div>
      <div><span>Wallet owed</span><b>{money(balance)}</b></div>
      <div><span>Profit after ads</span><b>{money(owner.profit, true)}</b></div>
    </div>
    <div className="ledger">
      <article className="panel">
        <h3><CreditCard /> Profit breakdown</h3>
        <Row label="Completed pack sales">{money(owner.sales)}</Row>
        <Row label="Insured shipping collected">{money(owner.shipping)}</Row>
        <Row label="Shipping at cost">{money(-owner.shipping)}</Row>
        <Row label="Partner card costs">{money(-owner.partner)}</Row>
        <Row label="Accepted offers">{money(-owner.offers)}</Row>
        <Row label="Partner fees">{money(-owner.partnerFees)}</Row>
        <Row label="Pack & shipping payment fees">{money(-owner.checkoutFees)}</Row>
        <Row label="Payout fees">{money(-owner.payoutFees)}</Row>
        <Row label="Support & dispute allowance">{money(-owner.other)}</Row>
        <Row label="Ads (one demo buyer)">{money(-owner.ads)}</Row>
        <Row label="Profit after costs & ads" total>{money(owner.profit, true)}</Row>
        <p>Excludes {pending} undecided {pending === 1 ? 'pack' : 'packs'} ({money(pending * terms.price)} collected). No tax or fixed overhead modeled.</p>
      </article>
      <article className="panel">
        <h3><Box /> Partner stock</h3>
        <Odds />
        <Row label="Kept in partner vault">{orders.length - sold - pending - shipped}</Row>
        <Row label="Insured shipments requested">{shipped}</Row>
        <Row label="Retained by partner after offer">{sold}</Row>
        <Row label="Awaiting a decision">{pending}</Row>
        <p>The simulated partner supplies and stores every card, packs and ships orders. Pulled cards never reenter this series.</p>
      </article>
      <article className="panel">
        <h3><Banknote /> Payouts</h3>
        <Row label="Offers credited">{money(owner.offers)}</Row>
        <Row label="Withdrawn">{money(owner.withdrawn)}</Row>
        <Row label="Wallet balance owed" total>{money(balance)}</Row>
        <p>Withdrawals transfer existing credit. They are not a second expense.</p>
        <Events events={payouts} />
      </article>
      <article className="panel">
        <h3><Landmark /> Example terms</h3>
        <p>For each kept card, including vault storage, pay the partner 75% of its estimated value once. If the customer takes cash, fund the 80% offer instead. The partner keeps that card.</p>
        <Row label="Processing per pack (4% + 30¢)">{money(terms.payment)}</Row>
        <Row label="Partner fee per opening">{money(terms.opening)}</Row>
        <Row label="Partner fee per accepted offer">{money(terms.handling)}</Row>
        <Row label="Payout fee per accepted offer">{money(terms.payout)}</Row>
        <Row label="Support & disputes per pack">{money(terms.support + terms.disputes)}</Row>
        <Row label="Advertising per new buyer">{money(terms.ads)}</Row>
        <Row label="Insured shipping at cost">{money(terms.shipping)}</Row>
        <Row label="Processing per shipment">{money(terms.shippingPayment)}</Row>
        <p>Illustrative costs, based on the calculator defaults. This demo uses one buyer’s choices, not monthly averages.</p>
        <a href="https://cursor.com/canvas/store-8267644e-9c45-4c0c-9332-74ee3aa6a99a/7d26b5ae-20d3-4cc5-b43f-3f60629b5c79" target="_blank" rel="noreferrer">Profit calculator <ArrowUpRight size={16} /></a>
      </article>
    </div>
    <article className="panel">
      <h3><Truck /> Orders</h3>
      {!orders.length && <p>No demo orders yet.</p>}
      {orders.map(({ id, card, at, status }) =>
        <div key={id} className="event">
          <img alt="" src={`/${card.art}.webp`} />
          <div><b>#{id} · {card.name}</b><small>{grade(card)} #{card.id} · {date(at)}</small></div>
          <div><b>{statuses[status]}</b><small>{status === 'pending' ? 'Cost pending' :
            status === 'sell' ? `Offer ${money(card.offer)}` : `Partner ${money(card.partnerCost)}`}</small></div>
        </div>)}
    </article>
  </section>
}
