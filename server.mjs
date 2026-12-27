import express from 'express'
import { openShop } from './shop.mjs'

const app = express()
const shop = openShop(process.env.SHOP_DB || 'ripline.sqlite')
app.disable('x-powered-by')
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})
app.get('/api/shop', (req, res) => res.json(shop.state()))
app.post('/api/shop', express.json({ limit: '1kb' }), (req, res) => {
  if (!req.is('application/json')) return res.sendStatus(415)
  res.json(shop.transact(req.body || {}))
})
app.use((err, req, res, next) => {
  if (err.status === 409) return res.status(409).json({ message: err.message, shop: shop.state() })
  console.error(err)
  res.status(err.status || 500).json({ message: 'Unable to confirm this action. Refresh to check activity.' })
})
app.use(express.static('dist'))
app.listen(process.env.PORT || 3000, '127.0.0.1', () => {
  console.log(`Ripline demo: http://127.0.0.1:${process.env.PORT || 3000}`)
})
