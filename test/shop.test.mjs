import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openShop } from '../shop.mjs'

function fixture(t, draw = () => 0) {
  const db = openShop(':memory:', draw)
  t.after(db.close)
  const run = (action, card) => db.transact({ revision: db.state().revision, action, card })
  return { db, run }
}

test('100 unique pulls, changing odds, exact offer and partner economics, exhaustion', t => {
  const { db, run } = fixture(t, size => size - 1)
  const { pool } = db.state()
  assert.deepEqual(pool.tiers.map(t => [t.count, t.value, t.offer]),
    [[65,3000,2400],[25,5500,4400],[9,10000,8000],[1,27500,22000]])
  assert.equal(pool.average, 4500)
  const ids = new Set()
  for (let i = 1; i <= 100; i++) {
    const { pool, orders } = run('buy')
    ids.add(orders[0].card.id)
    assert.equal(pool.total, 100 - i)
    assert.equal(pool.tiers.reduce((s,t) => s + t.count, 0), pool.total)
    if (i === 1) {
      assert.equal(pool.tiers[0].count, 64)
      assert.equal(pool.average, 4515)
    }
    run('vault', orders[0].card.id)
  }
  assert.equal(ids.size, 100)
  assert.equal(db.state().owner.partner, 337500)
  assert.equal(db.state().owner.profit, 106000)
  assert.equal(db.state().owner.ads, 1000)
  assert.throws(() => run('buy'), /sold out/)
})

test('an accepted offer is final, withdrawal is only a transfer', t => {
  const { db, run } = fixture(t)
  const purchase = run('buy')
  assert.equal(purchase.owner.profit, 0)
  assert.equal(purchase.pool.ceiling, 10000)
  assert.throws(() => run('buy'), /Finish/)
  const { id } = purchase.orders[0].card
  const sale = run('sell', id)
  assert.equal(sale.balance, 22000)
  assert.equal(sale.owner.partner, 0)
  assert.equal(sale.owner.profit, -18655)
  assert.equal(sale.owner.partnerFees, 250)
  assert.equal(sale.owner.checkoutFees, 230)
  assert.equal(sale.owner.payoutFees, 50)
  for (const action of ['ship','vault','sell']) assert.throws(() => run(action,id))
  const payout = run('withdraw')
  assert.equal(payout.balance, 0)
  assert.equal(payout.owner.profit, sale.owner.profit)
  assert.equal(payout.owner.withdrawn, 22000)
  assert.throws(() => run('withdraw'))
  assert.throws(() => db.transact({ action: 'withdraw', revision: sale.revision }), /changed/)
  assert.equal(db.state().history.length, 3)
})

test('both shipping routes pass through postage with a separate processing fee', t => {
  const { run } = fixture(t, size => size - 1)
  const first = run('buy').orders[0].card.id
  run('vault', first)
  assert.throws(() => run('sell', first))
  const one = run('ship', first)
  assert.equal(one.owner.profit, 1125)
  assert.throws(() => run('ship', first))
  const second = run('buy').orders[0].card.id
  const two = run('ship', second)
  assert.equal(two.owner.profit, 3250)
  assert.equal(two.owner.partner, 4500)
  assert.equal(two.owner.shipping, 2000)
  assert.equal(two.owner.checkoutFees, 600)
  assert.throws(() => run('sell', second))
})

test('stale quotes rejected across connections; pending decisions survive reopening', t => {
  const dir = mkdtempSync(join(tmpdir(), 'ripline-test-'))
  t.after(() => rmSync(dir, { recursive: true }))
  const path = join(dir, 'test.sqlite')
  const a = openShop(path)
  const b = openShop(path)
  const buy = { action: 'buy', revision: 0 }
  const result = a.transact(buy)
  assert.throws(() => b.transact(buy), /changed/)
  a.close()
  b.close()
  const reopened = openShop(path)
  assert.deepEqual(reopened.state(), result)
  reopened.close()
})
