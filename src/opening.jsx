import React from 'react'
import { Check, ChevronsRight, Diamond, Vault, Wallet, Truck, Landmark } from 'lucide-react'
import { Slab, rarity } from './common'
import { Pack, tilt } from './prism'
import './opening.css'

// Use exactly the same jagged boundary for the two torn pieces and the hot seam.
const cut = [[51,0],[49,8],[53,14],[48,19],[52,23],[46,32],[50,34],[47,38],
  [54,43],[49,50],[52,53],[45,61],[49,65],[46,69],[53,77],[48,86],[52,91],[47,100]]
const tear = cut.map(([x,y]) => `${x}% ${y}%`).join(',')

function Foil() {
  return <div className="foil">
    {[0,100].map(edge => <div key={edge} className="piece"
      style={{ clipPath: `polygon(${edge}% 0%, ${tear}, ${edge}% 100%)` }}>
      <Pack />
    </div>)}
    <svg viewBox="0 0 100 100" preserveAspectRatio="none">
      <polyline points={cut.map(p => p.join(',')).join(' ')} pathLength="1" />
    </svg>
  </div>
}

function Shards({ rare }) {
  return <div className="shards">
    {Array.from({ length: rare ? 56 : 32 }, (_, i) =>
      <i key={i} style={{
        '--angle': `${137.51*i}deg`, '--reach': `${20+(i*17)%43}vmin`,
        '--lag': `${(i%8)*45}ms`, '--length': `${4+i%13}px`,
      }} />)}
  </div>
}

export function Opening({ card, finish }) {
  const tier = rarity(card)
  const rare = tier === 'Rare' || tier === 'Legendary'
  return <div className={`cinema${rare ? ' special' : ''}`} data-rarity={tier} {...tilt}>
    <div className="mist" aria-hidden="true" />
    <div className="stage" aria-hidden="true">
      <div className="halo" />
      <div className="charge"><i /><i /><i /></div>
      <div className="impact" />
      {rare && <div className="crown"><i /><i /><i /></div>}
      <div className="flip">
        <div className="cardback"><img src="/mark.svg" alt="" /></div>
        <Slab card={card} />
      </div>
      <Foil />
      <Shards rare={rare} />
      <div className="announcement"><Diamond fill="currentColor" size={16} />{tier}<Diamond fill="currentColor" size={16} /></div>
    </div>
    <span className="sr-only" role="status">Opening your demo pack…</span>
    <button className="skip" onClick={finish}>Skip opening <ChevronsRight size={18} /></button>
  </div>
}

export function Receipt({ action, card }) {
  const Icon = { vault: Vault, ship: Truck, withdraw: Landmark, sell: Wallet }[action]
  return <div className={`receipt ${action}`} aria-hidden="true">
    <span><Icon size={31} /></span>
    {action === 'vault' ? <img src={`/${card.art}.webp`} alt="" /> :
      <div className="credits"><i /><i /><i /></div>}
    <Check size={20} strokeWidth={3} />
  </div>
}
