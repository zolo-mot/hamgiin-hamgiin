import { connectLive } from './live.js'
import { escape } from './text.js'

const app = document.querySelector('#app')
const notice = document.querySelector('#notice')
let state
let shown
let busy = false
let noticeTimer
let version = 0

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const getToken = () => localStorage.getItem('token') ?? ''

function showNotice(text, sticky) {
  clearTimeout(noticeTimer)
  notice.textContent = text
  notice.hidden = !text
  if (text && !sticky) noticeTimer = setTimeout(() => showNotice(''), 3500)
}

const wait = (title, hint, extra = '') => `<div class="wait"><h1>${title}</h1><p class="hint">${hint}</p>${extra}</div>`

const nameList = (people, action, label) =>
  `<ul class="names">${people
    .map((p) => `<li><button data-action="${action}" data-id="${escape(p.id)}" ${p.taken ? 'disabled' : ''}><b>${escape(p.text)}</b>${label(p)}</button></li>`)
    .join('')}</ul>`

function getScreen({ phase, me, people, nom }) {
  if (!me) return `<h1>Та хэн бэ?</h1><p class="hint">Нэрээ сонгоод санал хураалтад орно уу.</p>${nameList(people, 'join', (p) => (p.taken ? '<span>орсон</span>' : ''))}`
  const name = escape(people.find((p) => p.id === me).text)
  if (phase === 'lobby') return wait(`Сайн уу, ${name}`, 'Удахгүй эхэлнэ. Утсаа ойрхон байлгаарай.', '<button class="link" data-action="leave">Нэрээ солих</button>')
  if (phase === 'reveal') return wait('Санал хаагдлаа', 'Дүнг дэлгэцээс хараарай.')
  if (phase === 'final') return wait('Баярлалаа!', 'Бүх ялагч дэлгэц дээр байна.')
  const others = people.filter((p) => p.id !== me)
  return `<h1>${escape(nom.text)}</h1><p class="hint" aria-live="polite" id="hint"></p>${nameList(others, 'vote', () => '<span>таны санал</span>')}`
}

function showPick(pick) {
  document.querySelector('#hint').textContent = pick ? 'Санал тань бүртгэгдлээ. Хаах хүртэл өөрчилж болно.' : 'Нэг хүн сонгоно уу.'
  app.querySelectorAll('[data-action=vote]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === pick))
}

function render(next) {
  const isNewScreen = next.phase !== state?.phase || next.nom?.id !== state?.nom?.id || next.me !== state?.me
  state = next
  const html = getScreen(state)
  if (html !== shown) app.innerHTML = shown = html
  if (state.me && state.nom) showPick(state.pick)
  if (!isNewScreen) return
  scrollTo(0, 0)
  app.getAnimations().forEach((a) => a.cancel())
  app.animate({ opacity: [0, 1], transform: [reducedMotion.matches ? 'none' : 'translateY(10px)', 'none'] }, { duration: 260, easing: 'cubic-bezier(.23, 1, .32, 1)' })
}

async function refresh() {
  if (busy) return
  const started = ++version
  const token = getToken()
  try {
    const res = await fetch('/api/guest', { headers: { 'x-token': token }, signal: AbortSignal.timeout(6000) })
    if (!res.ok) throw new Error(res.status)
    const next = await res.json()
    if (started !== version || token !== getToken()) return
    if (notice.dataset.offline) showNotice((notice.dataset.offline = ''))
    render(next)
  } catch {
    notice.dataset.offline = '1'
    showNotice('Холболт тасарлаа. Дахин холбогдож байна…', true)
  }
}

app.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-action]')
  if (!button || busy) return
  busy = true
  version++
  const { action, id } = button.dataset
  if (action === 'vote') showPick(id)
  else button.classList.add('pending')
  try {
    const res = await fetch(`/api/guest/${action}`, {
      method: 'POST',
      body: JSON.stringify({ token: getToken(), personId: id, pickId: id, nomId: state.nom?.id }),
      signal: AbortSignal.timeout(6000),
    })
    const result = await res.json()
    if (!res.ok) showNotice(result.error)
    if (result.token) localStorage.setItem('token', result.token)
  } catch {
    showNotice('Илгээж чадсангүй. Дахин дарна уу.')
  }
  busy = false
  button.classList.remove('pending')
  refresh()
})

connectLive('guest', refresh)
