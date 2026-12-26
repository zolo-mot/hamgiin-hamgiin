import { escape } from './text.js'

const dialog = document.querySelector('#setup')
let run

const row = (item = { id: '', text: '' }, kind) => `<li data-id="${escape(item.id)}">
  <input value="${escape(item.text)}" maxlength="${kind === 'noms' ? 120 : 40}" aria-label="${kind === 'noms' ? 'Номинаци' : 'Нэр'}">
  ${kind === 'noms' ? '<button type="button" data-act="up" aria-label="Дээш зөөх">↑</button><button type="button" data-act="down" aria-label="Доош зөөх">↓</button>' : ''}
  ${item.joined ? '<button type="button" data-act="release">Гаргах</button>' : ''}
  <button type="button" data-act="remove">Устгах</button></li>`

const list = (title, kind, items, add) => `<section><h3>${title}</h3>
  <ol data-list="${kind}">${items.map((item) => row(item, kind)).join('')}</ol>
  <button type="button" data-act="add" data-kind="${kind}">${add}</button></section>`

const read = (kind) =>
  [...dialog.querySelectorAll(`[data-list=${kind}] li`)].map((li) => ({ id: li.dataset.id, text: li.querySelector('input').value }))

function addRow(kind) {
  const ol = dialog.querySelector(`[data-list=${kind}]`)
  ol.insertAdjacentHTML('beforeend', row(undefined, kind))
  ol.lastElementChild.querySelector('input').focus()
}

async function attempt(action, body, onDone) {
  try {
    await run(action, body)
    onDone()
  } catch (error) {
    dialog.querySelector('.error').textContent = error.isAnswer ? error.message : 'Хадгалж чадсангүй. Дахин оролдоно уу.'
  }
}

const acts = {
  up: (li) => li.previousElementSibling?.before(li),
  down: (li) => li.nextElementSibling?.after(li),
  remove: (li) => li.remove(),
  add: (_, button) => addRow(button.dataset.kind),
  close: () => dialog.close(),
  release: (li, button) => attempt('release', { personId: li.dataset.id }, () => button.remove()),
  reset(_, button) {
    if (button.dataset.sure) return attempt('reset', {}, () => dialog.close())
    button.dataset.sure = '1'
    button.textContent = 'Бүх санал устна. Дахин дарж батална уу'
  },
}

dialog.addEventListener('click', (event) => {
  const button = event.target.closest('[data-act]')
  if (!button) return
  acts[button.dataset.act](button.closest('li'), button)
  if (['up', 'down'].includes(button.dataset.act)) button.focus()
})

dialog.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || event.isComposing || !event.target.matches('input')) return
  event.preventDefault()
  addRow(event.target.closest('ol').dataset.list)
})

dialog.addEventListener('submit', (event) => {
  event.preventDefault()
  attempt('save', { noms: read('noms'), people: read('people') }, () => dialog.close())
})

export function openSetup(state, runAction) {
  run = runAction
  dialog.innerHTML = `<form><header><h2>Тохиргоо</h2></header>
    <div class="lists">${list('Номинациуд', 'noms', state.noms, 'Номинаци нэмэх')}${list('Оролцогчид', 'people', state.people, 'Хүн нэмэх')}</div>
    <footer><button type="button" data-act="reset">Эхнээс нь эхлэх</button><p class="error" role="alert"></p>
    <button class="save">Хадгалах</button><button type="button" data-act="close">Болих</button></footer></form>`
  dialog.showModal()
}
