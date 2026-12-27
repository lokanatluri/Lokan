# Ripline — Lokan card shop demo

A mobile-first, local simulation of one outsourced sports card series. The athletes,
RGC labels, valuations, dealer, address, payments, deliveries and payouts are
fictional. No third-party checkout, fulfillment, bank or account is connected.

## Run locally

Use Node 22.13+ with npm. Run `npm ci` and `npm start`, then visit
http://127.0.0.1:3000. The start command builds the interface and serves it on
loopback only. All browser tabs share one buyer, one owner view and one SQLite
database (`ripline.sqlite`, ignored by Git). This demo has **no authentication**.
To try a separate batch without touching the saved one, use
`SHOP_DB=example.sqlite PORT=3001 npm start`.

- **Pack shop:** check the remaining odds or browse the card designs by sport.
  Confirm a $50 demo card charge to draw a unique serial. Closing the reveal or
  refreshing leaves a **Resume pack** action; there is no reroll.
- **My vault:** keep a card for free and request insured shipping later, or
  request it right away for $10 to the sample destination. Choosing either option
  ends the offer permanently. A request stops at the simulated partner.
- **Wallet:** accept the 80% offer instead of keeping the card. Withdraw the full
  available demo balance to the sample bank. **Activity** records each step.
- **Owner view:** select the JD menu or footer link. Review orders, unpaid
  wallet balances, withdrawals, stock and estimated profit. The calculator link
  is a separate planning tool; changing its inputs does not change the demo.

## Glass and motion

Move a pointer or drag across the pack to bend the vapor, tilt the stack and
move the foil highlights. The canvas warps an original texture through a flow
field and samples it through moving lenses. The app stops drawing the hero
when it is offscreen or a dialog is open. After repeated slow frames it sheds
extra shadows and layers for the rest of the visit.

After a confirmed purchase, the foil tears open and the card turns over. Core
($30), Prism ($55), Rare ($100) and Legendary ($275) are visual names for the
existing value groups. The golden effects on the last two tiers are driven by
the assigned card, never the other way around. **Skip opening** or Escape
shows the same card immediately. The device's reduced-motion setting bypasses
the film, continuous movement and tilt entirely.

## Inventory and money

Series 01 has 100 unique serials across 12 original card designs. The starting
mix is 65 × $30, 25 × $55, 9 × $100 and 1 × $275 (average $45). Every remaining
copy is equally likely. The server uses `crypto.randomInt` and records each draw
once. SQLite serializes updates, checks the expected revision under a write lock
and rejects stale requests. Unique events and state checks prevent a second sale,
shipment or withdrawal. Pending orders reduce available stock immediately, but
their proceeds and costs are deferred until the decision.

The owner summary uses cents and actual demo choices, not projected acceptance
rates. On each completed pack:

- Pay 75% of the card estimate to the partner if kept, including vault. Otherwise
  credit 80% to the buyer, let the partner retain the card and charge no card
  cost. An accepted offer incurs a $0.50 partner fee and $0.50 payout allowance.
  Moving the balance to the bank does not expense it again.
- Budget $2 for partner service, $2.30 for checkout (4% + $0.30), $0.50 for
  disputes and $0.75 for support. Advertising is $10 once per new buyer;
  subsequent openings by this same demo buyer incur no additional ad spend.
- Shipping revenue and postage offset, with $0.70 extra payment processing per
  shipment. Profit is after ads but before monthly overhead and taxes.

These are hypothetical terms, not partner quotes or verified market values.
This is not a real-money system and should not be exposed publicly.

## Verify

`npm test` runs the full 100-card batch and checks all decisions, balances,
duplicate actions, changing odds, sale exhaustion and restart recovery.
`npm run e2e` uses installed Google Chrome with Playwright and an isolated
in-memory server on port 3049. It exercises desktop and mobile flows, reduced
motion, a fixed rare-card animation fixture and concurrent requests without
touching demo stock.
