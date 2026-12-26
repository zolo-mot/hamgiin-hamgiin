import { escape, fitText } from './text.js'

const joinNames = (names) => names.map(escape).join(', ')

const lobby = (s) => `<div class="left">
  <h1 class="fit title" data-max="260">Хамгийн<br>хамгийн</h1>
  <div class="join"><div class="qr"></div><div>
    <p>Утсаараа уншуулаад нэрээ сонгоно уу.</p>
    <p><span id="count"></span></p><p class="url">${escape(s.joinUrl)}</p>
  </div></div></div><ul id="joined"></ul>`

const heading = (s) => `<h1 class="fit title" data-max="200">${escape(s.noms[s.index].text)}</h1>`

const vote = (s) => `<div class="left"><p class="round">${s.index + 1}-р номинаци, нийт ${s.noms.length}</p>${heading(s)}
  <p class="lead" id="count"></p></div>`

function reveal(s) {
  const rows = s.places.filter((p) => p.place > 1).map((p, i) =>
    `<li class="${i === 0 ? 'new' : ''}"><span>${p.place}-р байр</span><strong class="${p.names.length > 2 ? 'many' : ''}">${joinNames(p.names)}</strong></li>`)
  const note = s.placeCount ? 'Санал хаагдлаа' : 'Энэ номинацид санал өгсөн хүн алга.'
  return `<div class="left">${heading(s)}<ul class="runners">${rows.join('') || `<li class="lead" style="display:block">${note}</li>`}</ul></div>`
}

function winner(s, first) {
  return `<div class="winner"><i></i><i></i><i></i><svg class="contours" viewBox="0 0 1000 1000" aria-hidden="true"></svg><div><h1>${escape(s.noms[s.index].text)}</h1>
    <section class="fit" data-max="420">${first.names.map((n) => `<span>${escape(n)}</span>`).join('')}</section>
    <p>${first.names.length > 1 ? 'Тэнцлээ, тус бүр ' : ''}${first.votes} санал</p></div></div>`
}

const final = (s) => `<div class="final"><h1>Хамгийн хамгийнууд</h1><ul class="fitlist" data-max="64">${s.winners
  .map((w, i) => `<li style="--i:${Math.sqrt(i).toFixed(2)}"><span>${escape(w.text)}</span>${w.names.length ? `<strong>${joinNames(w.names)}</strong>` : '<strong class="none">Санал өгөөгүй</strong>'}</li>`)
  .join('')}</ul></div>`

export const getFirst = (s) => (s.phase === 'reveal' ? s.places.find((p) => p.place === 1) : undefined)

export function getStage(s) {
  const first = getFirst(s)
  if (first) return winner(s, first)
  return { lobby, vote, reveal, final }[s.phase](s)
}

export const isEveryoneDone = (s) => s.phase === 'vote' && s.people.some((p) => p.voted) && s.people.every((p) => p.voted || !p.joined)

export function getCount(s) {
  const joined = s.people.filter((p) => p.joined)
  if (s.phase === 'lobby') return `${joined.length} / ${s.people.length} хүн орсон`
  const missing = joined.filter((p) => !p.voted)
  const voted = s.people.filter((p) => p.voted).length
  const names = missing.length <= 3 ? `${joinNames(missing.map((p) => p.text))} үлдлээ` : ''
  const tail = isEveryoneDone(s) ? 'Бүгд саналаа өглөө' : missing.length ? names : ''
  return `<b><i class="tick">${voted}</i> / ${voted + missing.length}</b> санал өгсөн<span class="tail">${tail}</span>`
}

export const fitStage = (stage) =>
  stage.querySelectorAll('[data-max]').forEach((box) => fitText(box, (box.dataset.max * innerHeight) / 1080))
