export const escape = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

export function fitText(box, max) {
  let low = 12
  let high = max
  while (high - low > 1) {
    const size = (low + high) / 2
    box.style.fontSize = `${size}px`
    if (box.scrollWidth <= box.clientWidth && box.scrollHeight <= box.clientHeight) low = size
    else high = size
  }
  box.style.fontSize = `${low}px`
}
