import { escape } from './text.js'

export function drawPeople(list, people) {
  const key = JSON.stringify(people.map((p) => [p.id, p.text]))
  if (list.dataset.key !== key) {
    list.dataset.key = key
    list.innerHTML = people
      .map((p) => `<li><button data-kick="${escape(p.id)}">${escape(p.text)}<span aria-hidden="true">×</span></button></li>`)
      .join('')
  }
  people.forEach((p, i) => {
    const button = list.children[i].firstElementChild
    button.disabled = !p.joined
    button.setAttribute('aria-label', p.joined ? `${p.text}: гаргах` : `${p.text}: ороогүй`)
  })
}
