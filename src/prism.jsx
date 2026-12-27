import React, { useEffect, useRef, useSyncExternalStore } from 'react'

const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
const subscribe = notify => {
  motion.addEventListener('change', notify)
  return () => motion.removeEventListener('change', notify)
}
export const useStill = () => useSyncExternalStore(subscribe, () => motion.matches)

// Foil reflections are local to each surface. Let vertical touch gestures scroll normally.
function aim({ currentTarget: node, clientX, clientY }) {
  if (motion.matches) return
  const rect = node.getBoundingClientRect()
  node.style.setProperty('--mx', (clientX - rect.left) / rect.width - .5)
  node.style.setProperty('--my', (clientY - rect.top) / rect.height - .5)
}
function center({ currentTarget: node }) {
  node.style.removeProperty('--mx')
  node.style.removeProperty('--my')
}
export const tilt = { onPointerMove: aim, onPointerDown: aim, onPointerLeave: center, onPointerCancel: center }

const { sin, cos, exp, sqrt, min, max } = Math
const cells = 12
const droplets = [
  [.46, .23, .049], [.44, .34, .019], [.54, .86, .029], [.81, .095, .019],
  [.946, .67, .064], [.97, .54, .018], [.92, .825, .024], [.62, .082, .015],
]

// Sample the curved surface normal of each lens against the actual moving frame.
// The different focal lengths split the highlights into red, green and blue.
function refract({ width, height, data }, scene, time, pointer, narrow) {
  scene.set(data)
  for (const [i, [u, v, scale]] of droplets.entries()) {
    const r = scale * min(height, width * .64)
    const cx = (narrow ? (u - .405) * 1.71 : u) * width + .33*r*cos(time*.7+i)
    const cy = v*height + .036*height*sin(time*.76+i*7)
    const light = -.4 + .16*sin(time + i) + pointer.x*.2
    const stretch = 1 + .12*sin(time*1.06+i)
    for (let y = max(0, Math.floor(cy-r*1.2)); y <= min(height-1, cy+r*1.2); y++) {
      const ny = (y-cy)/r*stretch
      for (let x = max(0, Math.floor(cx-r*1.2)); x <= min(width-1, cx+r*1.2); x++) {
        const nx = (x-cx)/r/stretch + ny*ny*.095
        const radius = nx*nx+ny*ny
        if (radius >= 1) continue
        const z = sqrt(1-radius)
        const target = (y*width+x)*4
        const specular = 240*exp(-32*((nx-light)**2 + 2*(ny+.64)**2))
          + 110*exp(-110*(z-.37)**2)*max(0,ny) + 215*(1-z)**4
        for (let c=0;c<3;c++) {
          const bend = r*(2.5 - 1.65*z + c*.13)
          const sx = min(width-1, max(0, Math.round(cx - nx*bend)))
          const sy = min(height-1, max(0, Math.round(cy - ny*bend)))
          const value = scene[(sy*width+sx)*4+c]
          data[target+c] = specular + value*(.55+.54*z) + (1-z)*(c===2 ? 110 : 45)
        }
      }
    }
  }
}

// A coarse mesh carries the velocity field; interpolate texture coordinates along
// each scan line. This keeps the effect available even without WebGL / on low-end GPUs.
function render(frame, texture, grid, scene, time, pointer, narrow) {
  const { width, height, data } = frame
  const w = texture.width, h = texture.height
  const stride = Math.ceil(width/cells)+1
  const rows = Math.ceil(height/cells)+1
  const px = pointer.x, py = pointer.y
  for (let j=0; j<rows; j++) {
    for (let i=0; i<stride; i++) {
      const u = i*cells/width, v = j*cells/height
      const dx = (u-px)*width/height, dy = v-py
      const dist = sqrt(dx*dx+dy*dy)
      const curl = sin(8*u + 6*v + .73*time) + .53*cos(v*11 - time*.53)
      const ripple = pointer.energy * exp(-3.7*dist) * sin(31*dist - time*7)
      const flowX = sin(9*v+curl-.6*time) + .7*cos(5*u+time*.4)
      const flowY = cos(8*u+curl+.59*time) + .65*sin(6*v-time*.66)
      const x = (narrow ? .37+.60*u : .04+.92*u) + .02*flowX + .12*dy*ripple
      const y = .105+.79*v + .054*flowY - .25*dx*ripple
      const g = (j*stride+i)*3
      grid[g] = min(w-2, max(0, x*w))
      grid[g+1] = min(h-2, max(0, y*h))
      grid[g+2] = .88+.17*sin(8*u-5*v+time*.85)+.26*ripple+.24*pointer.energy*exp(-9*dist)
    }
  }
  const pixels = texture.data
  for (let y=0; y<height; y++) {
    const f = (y%cells)/cells
    const row = Math.floor(y/cells)*stride*3
    let sx = 0, sy = 0, light = 0
    for (let i=0; i<stride; i++) {
      const a = row + i*3, b = a+stride*3
      const ex = grid[a]*(1-f)+grid[b]*f
      const ey = grid[a+1]*(1-f)+grid[b+1]*f
      const end = grid[a+2]*(1-f)+grid[b+2]*f
      if (i) {
        const vx = (ex-sx)/cells, vy = (ey-sy)/cells, vl = (end-light)/cells
        for (let x=(i-1)*cells; x<min(width,i*cells); x++) {
          const k = ((sy|0)*w+(sx|0))*4, at = (y*width+x)*4
          data[at] = pixels[k]*light
          data[at+1] = pixels[k+1]*light
          data[at+2] = pixels[k+2]*light
          data[at+3] = 255
          sx+=vx; sy+=vy; light+=vl
        }
      }
      sx=ex; sy=ey; light=end
    }
  }
  refract(frame, scene, time, pointer, narrow)
}

let source
function loadTexture() {
  source ??= (async () => {
    const image = new Image()
    image.src = '/vapor.webp'
    await image.decode()
    const buffer = document.createElement('canvas')
    buffer.width = 1152
    buffer.height = 576
    const ctx = buffer.getContext('2d')
    ctx.drawImage(image, 0, 0, buffer.width, buffer.height)
    return ctx.getImageData(0, 0, buffer.width, buffer.height)
  })()
  return source
}

export function Vapor({ paused = false }) {
  const ref = useRef(null)
  const still = useStill()
  useEffect(() => {
    const canvas = ref.current
    if (still) { canvas.style.opacity = 0; return }
    if (paused) return
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return
    let frame, scene, texture, grid, animation, visible = false, alive = true, last = 0
    let previous = 0, slowFrames = 0
    const pointer = { x: .6, y: .5, energy: 0 }
    function tick(now) {
      if (!alive || !visible || !texture) return
      animation = requestAnimationFrame(tick)
      // Detect sustained missed frames rather than guessing GPU speed from screen size.
      // Ignore background-tab and first paint delays. Keep the cheaper path for this visit.
      const elapsed = now - previous
      previous = now
      if (elapsed < 400 && slowFrames < 6) {
        slowFrames = max(0, slowFrames + (elapsed > 49 ? 1 : -.35))
        if (slowFrames >= 6) document.documentElement.classList.add('economy')
      }
      if (!frame || now-last < 32) return
      last = now
      pointer.energy *= .948
      render(frame, texture, grid, scene, now*.001, pointer, frame.width/frame.height < 1.95)
      ctx.putImageData(frame, 0, 0)
      canvas.style.opacity = 1
    }
    function disturb(e) {
      const rect = canvas.getBoundingClientRect()
      pointer.x = (e.clientX-rect.x)/rect.width
      pointer.y = (e.clientY-rect.y)/rect.height
      pointer.energy = e.type === 'pointerdown' ? 2.2 : max(1, pointer.energy)
    }
    const size = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (!width || !height) return
      const budget = navigator.hardwareConcurrency <= 4 ? 136000 : 240000
      const scale = min(devicePixelRatio, sqrt(budget/(width*height)))
      canvas.width = Math.ceil(width*scale)
      canvas.height = Math.ceil(height*scale)
      frame = ctx.createImageData(canvas.width, canvas.height)
      scene = new Uint8ClampedArray(frame.data.length)
      grid = new Float32Array((Math.ceil(frame.width/cells)+1)*(Math.ceil(frame.height/cells)+1)*3)
    })
    size.observe(canvas)
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      cancelAnimationFrame(animation)
      if (visible) tick(performance.now())
    })
    observer.observe(canvas)
    loadTexture().then(image => {
      if (!alive) return
      texture = image
      tick(performance.now())
    }).catch(() => { /* Keep the static backdrop. */ })
    const area = canvas.parentElement
    area.addEventListener('pointermove', disturb)
    area.addEventListener('pointerdown', disturb)
    return () => {
      alive = false
      size.disconnect()
      observer.disconnect()
      cancelAnimationFrame(animation)
      area.removeEventListener('pointermove', disturb)
      area.removeEventListener('pointerdown', disturb)
    }
  }, [paused, still])
  return <canvas ref={ref} className="vapor" aria-hidden="true" />
}

export function Pack() {
  return <div className="wrapper" aria-hidden="true"><img src="/pack.webp" alt="" /></div>
}
