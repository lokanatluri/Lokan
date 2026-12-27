import { test, expect } from '@playwright/test'

for (const width of [390, 1366]) {
  test(`pack, vault, shipping, offer, withdrawal, history and owner at ${width}px`, async ({ page, request }) => {
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.setViewportSize({ width, height: 844 })
    const state = async () => (await request.get('/api/shop')).json()
    const initial = await state()
    const button = name => page.getByRole('button', { name })
    const link = name => page.getByRole('link', { name })
    const dialog = page.getByRole('dialog')
    const fit = async () => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
    const purchase = async () => {
      await button(/Open pack/).click()
      await expect(dialog).toContainText('$50.00')
      await dialog.locator('summary').click()
      await expect(dialog.locator('tbody tr')).toHaveCount(4)
      await button(/Confirm & open/).click()
      await expect(dialog.locator('.slab')).toBeVisible()
      await fit()
      return (await state()).orders[0].card
    }

    await page.goto('/')
    await expect(page.locator('.kicker')).toContainText(`${initial.pool.total} packs left`)
    await fit()
    await button('View odds').click()
    await expect(dialog).toContainText('80')
    await link('See remaining cards').click()
    await button('Football').click()
    await page.locator('.tile').first().click()
    await expect(dialog).toContainText('Football')
    await link('Back to pack').click()
    const first = await purchase()
    await page.reload()
    await button('Resume pack').click()
    await expect(dialog).toContainText(first.name)
    await button(/Keep in vault/).click()
    await button('Confirm keep').click()
    await link('View my vault').click()
    await page.reload()
    await page.locator('.tile').filter({ hasText: `#${first.id}` }).click()
    await expect(button(/Take .* offer/)).toHaveCount(0)
    await button(/Ship insured/).click()
    await button(/Request shipping/).click()
    await link('View activity').click()
    await expect(page.locator('.events')).toContainText('Insured shipping requested')
    await link('Pack shop').click()
    const second = await purchase()
    await button(/Take .* offer/).click()
    await button(/Accept .* offer/).click()
    await button('Open wallet').click()
    const before = await state()
    expect(before.balance).toBe(second.offer)
    await button(/Withdraw \$/).click()
    await button('Confirm withdrawal').click()
    await expect(dialog).toContainText('Withdrawal complete')
    await link('View activity').click()
    await expect(page.locator('.events')).toContainText(second.name)
    await fit()
    const after = await state()
    expect(after.balance).toBe(0)
    expect(after.owner.profit).toBe(before.owner.profit)
    expect(after.pool.total).toBe(initial.pool.total - 2)
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    if (width === 390) {
      const owner = await link('Owner view').boundingBox()
      expect(owner.y + owner.height).toBeLessThanOrEqual((await page.locator('nav').boundingBox()).y)
    }
    await link('Owner view').click()
    await expect(page.locator('.overview')).toContainText(`${after.pool.total} / 100`)
    await expect(page.locator('.ledger')).toContainText('Withdrawn')
    await fit()
    expect(errors).toEqual([])
  })
}

test('direct insured shipping on a small touch screen', async ({ browser, request }) => {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true })
  await page.goto('http://127.0.0.1:3049')
  const tap = name => page.getByRole('button', { name }).tap()
  await tap(/Open pack/)
  await tap(/Confirm & open/)
  await tap(/Ship insured/)
  await tap('Back')
  await tap(/Ship insured/)
  await tap(/Request shipping/)
  await page.getByRole('link', { name: 'View activity' }).tap()
  await expect(page.locator('.event').first()).toContainText('Insured shipping requested')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  const data = await (await request.get('/api/shop')).json()
  expect(data.orders[0].status).toBe('ship')
  expect(data.history[0].amount).toBe(-1000)
  await page.close()
})

test('concurrent requests cannot duplicate a sale, offer or withdrawal', async ({ request }) => {
  let data = await (await request.get('/api/shop')).json()
  for (const action of ['buy', 'sell', 'withdraw']) {
    const post = () => request.post('/api/shop', {
      data: { action, revision: data.revision, card: data.orders[0]?.card.id },
    })
    const responses = await Promise.all([post(), post(), post()])
    expect(responses.map(r => r.status()).sort()).toEqual([200, 409, 409])
    data = await responses.find(r => r.ok()).json()
  }
  expect(data.balance).toBe(0)
})
