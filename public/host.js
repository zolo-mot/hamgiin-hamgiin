import { callHost } from './api.js'
import { drawIsland } from './island.js'
import { connectLive } from './live.js'
import { drawPeople } from './lobby.js'
import { openSetup } from './setup.js'
import { fitStage, getCount, getFirst, getStage, isEveryoneDone } from './stage.js'

const $ = (selector) => document.querySelector(selector)
const stage = $('#stage')
const notice = $('#notice')
const next = $('[data-do=advance]')
let state
let shown
let qr = { url: '', svg: '' }
let locked = false
let version = 0
let countHtml
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

function getNextLabel(s) {
  if (s.phase === 'lobby') return 'Эхлүүлэх'
  if (s.phase === 'vote') return 'Санал хаах'
  const left = s.placeCount - s.step
  if (left > 1) return `${left}-р байр`
  if (left === 1) return 'Ялагчийг зарлах'
  return s.index + 1 < s.noms.length ? 'Дараагийн номинаци' : 'Бүх ялагч'
}

async function drawQr() {
  if (qr.url !== state.joinUrl) qr = { url: state.joinUrl, svg: (await callHost('qr')).svg }
  const box = $('.qr')
  if (box) box.innerHTML = qr.svg
}

function paint() {
  const s = state
  const html = getStage(s)
  document.body.dataset.phase = s.phase
  document.body.classList.toggle('won', Boolean(getFirst(s)))
  if (html !== shown) {
    shown = html
    countHtml = ''
    stage.innerHTML = html
    fitStage(stage)
    if ($('.contours')) drawIsland($('.contours'), 11, 0)
    if (s.phase === 'lobby') drawQr().catch(showError)
  }
  const joined = s.people.filter((p) => p.joined).length
  const voted = s.people.filter((p) => p.voted).length
  const waiting = s.people.filter((p) => p.joined && !p.voted).length
  if (s.phase === 'lobby') drawIsland($('#island'), s.people.length, joined)
  else drawIsland($('#island'), voted + waiting, voted)
  if ($('#count') && countHtml !== getCount(s)) $('#count').innerHTML = countHtml = getCount(s)
  if ($('#joined')) drawPeople($('#joined'), s.people)
  document.body.classList.toggle('ready', isEveryoneDone(s))
  next.hidden = s.phase === 'final'
  next.textContent = getNextLabel(s)
  $('[data-do=back]').hidden = s.phase === 'lobby'
}

function render(s) {
  const wasWon = document.body.classList.contains('won')
  state = s
  const isStill = !shown || getStage(s) === shown || getFirst(s) || document.hidden
  if (isStill || !document.startViewTransition || reducedMotion.matches) return paint()
  document.documentElement.dataset.change = wasWon ? 'sink' : 'fade'
  document.startViewTransition(paint).ready.catch(() => {})
}

function showError(error) {
  notice.textContent = error.isAnswer ? error.message : 'Сервертэй холбогдож чадсангүй. Дахин оролдож байна…'
  notice.hidden = false
}

async function run(action, body = {}) {
  const started = ++version
  const result = await callHost(action, body)
  if (started !== version) return refresh()
  notice.hidden = true
  render(result)
}

async function step(action) {
  if (locked) return
  locked = true
  await run(action).catch(showError)
  setTimeout(() => (locked = false), 500)
}

const commands = {
  advance: () => step('advance'),
  back: () => step('back'),
  full: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()),
  setup: () => state && openSetup(state, run),
}

$('#controls').addEventListener('click', (event) => {
  const button = event.target.closest('button')
  if (!button) return
  button.blur()
  commands[button.dataset.do]()
})

stage.addEventListener('click', (event) => {
  const button = event.target.closest('[data-kick]')
  if (!button) return
  button.blur()
  run('release', { personId: button.dataset.kick }).catch(showError)
})

document.addEventListener('keydown', (event) => {
  if (event.repeat || $('#setup').open || event.target.closest('button')) return
  const action = { ' ': 'advance', ArrowRight: 'advance', PageDown: 'advance', ArrowLeft: 'back', PageUp: 'back' }[event.key]
  if (!action) return
  event.preventDefault()
  if (action === 'advance' && next.hidden) return
  commands[action]()
})

async function refresh() {
  const started = ++version
  try {
    const s = await callHost()
    if (started !== version) return
    notice.hidden = true
    render(s)
  } catch (error) {
    showError(error)
  }
}

addEventListener('resize', () => fitStage(stage))
document.fonts.load('900 20px Geologica', 'AЯӨ').finally(() => connectLive('host', refresh))
