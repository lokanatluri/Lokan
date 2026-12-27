import { randomInt } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'

// Series 01: immutable print run. Prices, estimates and expenses are in cents.
const editions = [
  ['Jalen Hayes', 'Basketball', 'Gold Ice', 10, 27500, 1],
  ['Miles Carter', 'Football', 'Blue Storm', 10, 10000, 3],
  ['Rafael Cruz', 'Baseball', 'Silver Prism', 10, 10000, 2],
  ['Darius Banks', 'Football', 'Firestorm', 10, 10000, 2],
  ['Isaiah Reed', 'Basketball', 'Violet Flash', 10, 10000, 2],
  ['Kenji Mori', 'Baseball', 'Blue Wave', 9, 5500, 8],
  ['Tyrese Fox', 'Basketball', 'Red Rush', 9, 5500, 8],
  ['Devin Ellis', 'Football', 'Emerald', 9, 5500, 9],
  ['Luis Vega', 'Baseball', 'Ruby', 9, 3000, 16],
  ['Nolan Shaw', 'Football', 'Yellow Flash', 9, 3000, 16],
  ['Caleb Porter', 'Basketball', 'Cobalt', 9, 3000, 16],
  ['Andre Cole', 'Baseball', 'Aqua', 9, 3000, 17],
]

let serial = 260100
const stock = editions.flatMap(([name, sport, finish, grade, value, count]) =>
  Array.from({ length: count }, () => ({
    id: ++serial, name, sport, finish, grade, value,
    art: name.split(' ')[1].toLowerCase(), offer: value * 80 / 100,
    partnerCost: value * 75 / 100,
  })))
const terms = {
  price: 5000, shipping: 1000, payment: 230, shippingPayment: 70, opening: 200,
  handling: 50, payout: 50, disputes: 50, support: 75, ads: 1000,
}

function summarize(remaining) {
  const tiers = [3000, 5500, 10000, 27500].map(value => ({
    value, count: remaining.filter(card => card.value === value).length,
    offer: value * 80 / 100,
  }))
  const total = remaining.length
  const available = tiers.filter(t => t.count)
  const cards = editions.flatMap(([name]) => {
    const copies = remaining.filter(card => card.name === name)
    return copies.length ? [{ ...copies[0], count: copies.length }] : []
  })
  return {
    tiers, cards, total, size: stock.length,
    floor: available.at(0)?.value, ceiling: available.at(-1)?.value,
    average: total ? Math.round(remaining.reduce((s, c) => s + c.value, 0) / total) : 0,
  }
}

function snapshot(events) {
  const orders = []
  const remaining = new Map(stock.map(c => [c.id, c]))
  let withdrawn = 0
  for (const event of events) {
    if (event.action === 'withdraw') {
      withdrawn -= event.amount
    } else if (event.action === 'buy') {
      orders.push({ id: event.id, card: remaining.get(event.card), status: 'pending', at: event.at })
      remaining.delete(event.card)
    } else {
      const order = orders.find(o => o.card.id === event.card)
      order.status = event.action
    }
  }
  const completed = orders.filter(o => o.status !== 'pending')
  const kept = completed.filter(o => o.status !== 'sell')
  const sold = completed.filter(o => o.status === 'sell')
  const offers = sold.reduce((s, o) => s + o.card.offer, 0)
  const partner = kept.reduce((s, o) => s + o.card.partnerCost, 0)
  const shipped = kept.filter(o => o.status === 'ship').length
  const shipping = shipped * terms.shipping
  const sales = completed.length * terms.price
  const partnerFees = completed.length * terms.opening + sold.length * terms.handling
  const checkoutFees = completed.length * terms.payment + shipped * terms.shippingPayment
  const payoutFees = sold.length * terms.payout
  const other = completed.length * (terms.disputes + terms.support)
  const ads = completed.length ? terms.ads : 0 // One shared demo buyer, not one new buyer per order.
  return {
    revision: events.length, terms, pool: summarize([...remaining.values()]),
    orders: orders.reverse(), history: events.reverse(), balance: offers - withdrawn,
    owner: {
      sales, shipping, partner, offers, withdrawn, partnerFees, checkoutFees, payoutFees, other, ads,
      profit: sales - partner - offers - partnerFees - checkoutFees - payoutFees - other - ads,
    },
  }
}

function check(condition, message) {
  if (!condition) throw Object.assign(new Error(message), { status: 409 })
}

export function openShop(path, draw = randomInt) {
  const db = new DatabaseSync(path)
  db.exec(`
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY,
      action TEXT NOT NULL CHECK(action IN ('buy','vault','ship','sell','withdraw')),
      card INTEGER, amount INTEGER NOT NULL, at INTEGER NOT NULL,
      UNIQUE(action, card)
    );
    CREATE UNIQUE INDEX IF NOT EXISTS one_decision ON events(card)
      WHERE action IN ('vault','sell');
  `)
  const read = db.prepare('SELECT * FROM events ORDER BY id')
  const append = db.prepare('INSERT INTO events (action, card, amount, at) VALUES (?, ?, ?, ?)')
  const state = () => snapshot(read.all())

  function transact({ action, revision, card }) {
    // Lock before checking the quote; any replay or stale tab must reconfirm.
    db.exec('BEGIN IMMEDIATE')
    try {
      const current = state()
      check(revision === current.revision, 'Your shop changed. Check the latest details and try again.')
      const order = current.orders.find(o => o.card.id === card)
      let amount = 0
      switch (action) {
        case 'buy': {
          check(!current.orders.some(o => o.status === 'pending'), 'Finish your last pack first.')
          check(current.pool.total, 'This series is sold out.')
          const sold = new Set(current.orders.map(o => o.card.id))
          const available = stock.filter(c => !sold.has(c.id))
          card = available[draw(available.length)].id
          amount = -terms.price
          break
        }
        case 'vault':
        case 'sell':
          check(order?.status === 'pending', 'This card already has a decision.')
          if (action === 'sell') amount = order.card.offer
          break
        case 'ship':
          check(['pending', 'vault'].includes(order?.status), 'This card cannot be shipped.')
          amount = -terms.shipping
          break
        case 'withdraw':
          check(current.balance > 0, 'No funds to withdraw.')
          card = null
          amount = -current.balance
          break
        default:
          check(false, 'Unknown action.')
      }
      append.run(action, card, amount, Date.now())
      const next = state()
      db.exec('COMMIT')
      return next
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
  return { state, transact, close: () => db.close() }
}
