"use strict"

// Static-site adaptations of the interaction components in assets/vendor/NOTICES.txt.
const effects = (() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  const fine = matchMedia("(hover: hover) and (pointer: fine)")
  const ease = [.22, 1, .36, 1]
  const canMove = () => !reduced.matches && !!window.Motion

  // Draw each contour once. Only the two groups drift, with no per-frame path updates.
  const waves = document.querySelector("#waves")
  for (let layer = 0; layer < 2; layer++) {
    const group = document.createElementNS(waves.namespaceURI, "g")
    const count = layer ? 22 : 48
    for (let i = 0; i <= count; i++) {
      const t = i / count
      const line = document.createElementNS(waves.namespaceURI, "path")
      const curve = layer ? [
        `M-120 ${320 + 375*t}`,
        `C225 ${675 - 416*t} 401 ${290 + 495*t} 779 ${505 + 114*t}`,
        `S1175 ${780 - 655*t} 1560 ${218 + 485*t}`
      ] : [
        `M-120 ${255 + 405*t}`,
        `C168 ${-115 + 772*t} 275 ${654 - 235*t} 691 ${522 + 237*t}`,
        `S1172 ${-127 + 803*t} 1560 ${251 + 244*t}`
      ]
      line.setAttribute("d", curve.join(" "))
      line.setAttribute("vector-effect", "non-scaling-stroke")
      group.append(line)
      if (!layer && [3, 13, 34].includes(i)) {
        const glow = line.cloneNode()
        glow.setAttribute("pathLength", "100")
        glow.setAttribute("class", "glint")
        glow.style.animationDelay = -i * 1.7 + "s"
        group.append(glow)
      }
    }
    waves.append(group)
  }

  // React Bits Tilted Card with a clipped highlight, plus Motion Primitives Magnetic.
  const portal = document.querySelector(".portal")
  const glass = portal.querySelector(".glass")
  const arrow = portal.querySelector(".round")
  if (window.Motion) {
    function spring(target, property, unit, options) {
      const value = Motion.springValue(0, options)
      value.on("change", n => target.style.setProperty(property, n.toFixed(3) + unit))
      return value
    }
    const tilt = { stiffness: 145, damping: 19, mass: .85 }
    const magnetic = { stiffness: 38, damping: 4.6, mass: .2 }
    const rx = spring(glass, "--rx", "deg", tilt)
    const ry = spring(glass, "--ry", "deg", tilt)
    const dx = spring(arrow, "--dx", "px", magnetic)
    const dy = spring(arrow, "--dy", "px", magnetic)
    const clamp = n => Math.max(-1, Math.min(1, n))

    function reset() {
      for (const value of [rx, ry, dx, dy]) {
        if (reduced.matches || document.hidden) value.jump(0)
        else value.set(0)
      }
    }
    portal.addEventListener("pointermove", event => {
      if (!fine.matches || reduced.matches || event.pointerType === "touch") return
      const rect = glass.parentElement.getBoundingClientRect()
      const x = clamp(2 * (event.clientX - rect.left) / rect.width - 1)
      const y = clamp(2 * (event.clientY - rect.top) / rect.height - 1)
      rx.set(-y * 6)
      ry.set(x * 10)
      glass.style.setProperty("--light-x", 50 + x * 46 + "%")
      glass.style.setProperty("--light-y", 50 + y * 46 + "%")
      const bounds = arrow.getBoundingClientRect()
      const ax = event.clientX - (bounds.left + bounds.width / 2) + dx.get()
      const ay = event.clientY - (bounds.top + bounds.height / 2) + dy.get()
      const pull = .32 * Math.max(0, 1 - Math.hypot(ax, ay) / 105)
      dx.set(ax * pull)
      dy.set(ay * pull)
    })
    portal.addEventListener("pointerleave", reset)
    portal.addEventListener("pointercancel", reset)
    reduced.addEventListener("change", reset)
    window.addEventListener("blur", reset)
    window.addEventListener("hashchange", reset)
  }

  // Aceternity Card Spotlight, scoped to the project cover.
  function spotlight(row, cover) {
    row.addEventListener("pointermove", event => {
      if (!fine.matches || reduced.matches || event.pointerType === "touch") return
      const rect = cover.getBoundingClientRect()
      cover.style.setProperty("--light-x", event.clientX - rect.left + "px")
      cover.style.setProperty("--light-y", event.clientY - rect.top + "px")
    })
  }

  function enter(isHome) {
    if (!canMove()) return
    if (isHome) {
      // React Bits Blur Text, with word groups rather than individual glyphs.
      Motion.animate(".sculpture", {
        opacity: [0, 1], transform: ["translateY(18px) scale(.94)", "translateY(0) scale(1)"]
      }, { duration: .8, ease })
      Motion.animate(".portal-title > *", {
        opacity: [0, 1], filter: ["blur(7px)", "blur(0px)"], translate: ["0 14px", "0 0px"]
      }, { duration: .58, delay: Motion.stagger(.075, { startDelay: .12 }), ease })
    } else {
      // Motion Primitives Animated Group. Leave the video controls responsive during entry.
      Motion.animate(".section-head, #items > article, #empty:not([hidden])", {
        opacity: [0, 1], translate: ["0 16px", "0 0px"]
      }, { duration: .46, delay: i => Math.min(.26, i * .065), ease })
    }
  }

  // Cult UI Direction Aware Tabs: keep the direction, shorten the travel for imagery.
  function slide(target, direction) {
    if (!canMove()) return
    Motion.animate(target, {
      opacity: [.25, 1], filter: ["blur(3px)", "blur(0px)"],
      translate: [18 * direction + "px 0", "0px 0"]
    }, { duration: .32, ease })
  }

  // Animate UI Theme Toggler, with the wipe centred on the theme control.
  function changeTheme(control, update) {
    if (reduced.matches || !document.startViewTransition) return update()
    const { left, top, width, height } = control.getBoundingClientRect()
    const x = left + width / 2
    const y = top + height / 2
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    const transition = document.startViewTransition(update)
    transition.ready.then(() => {
      document.documentElement.animate({
        clipPath: [0, radius].map(r => `circle(${r}px at ${x}px ${y}px)`)
      }, { duration: 470, easing: "cubic-bezier(.4,0,.2,1)", pseudoElement: "::view-transition-new(root)" })
    }).catch(() => {}) // A second navigation may skip the transition.
  }

  return { enter, slide, changeTheme, spotlight }
})()
