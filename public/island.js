const STOPS = [[111, 168, 91], [190, 190, 80], [255, 198, 41], [232, 112, 42], [156, 47, 20]]

function getColor(t) {
  const at = t * (STOPS.length - 1)
  const i = Math.min(Math.floor(at), STOPS.length - 2)
  return `rgb(${STOPS[i].map((c, k) => Math.round(c + (STOPS[i + 1][k] - c) * (at - i)))})`
}

function getRing(t) {
  const radius = 440 - 385 * t
  const points = Array.from({ length: 90 }, (_, i) => {
    const a = (i / 90) * Math.PI * 2
    const r = radius * (1 + 0.1 * Math.sin(2 * a + 0.6 + t * 0.7) + 0.065 * Math.sin(3 * a + 2) + 0.03 * Math.sin(5 * a + 1 + t))
    return `${(500 + 36 * t + r * Math.cos(a)).toFixed(1)},${(505 - 44 * t + r * Math.sin(a)).toFixed(1)}`
  })
  return `M${points.join('L')}Z`
}

export function drawIsland(svg, total, filled) {
  const count = Math.max(total, 1)
  if (svg.childElementCount !== count) {
    svg.innerHTML = Array.from({ length: count }, (_, i) => {
      const t = count === 1 ? 0 : i / (count - 1)
      return `<path d="${getRing(t)}" style="--land:${getColor(t)};--i:${i}"/>`
    }).join('')
  }
  const before = svg.querySelectorAll('.on').length
  ;[...svg.children].forEach((ring, i) => {
    ring.style.transitionDelay = `${Math.max(i - before, 0) * 60}ms`
    ring.classList.toggle('on', i < filled)
  })
}
