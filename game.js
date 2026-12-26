const randomUUID = () => crypto.randomUUID()

export class GameError extends Error {}

const withId = (text) => ({ id: randomUUID(), text })

export function createGame(people, noms) {
  return {
    phase: 'lobby',
    index: 0,
    step: 0,
    people: people.map(withId),
    noms: noms.map(withId),
    claims: {},
    votes: {},
  }
}

const nameOf = (game, id) => game.people.find((p) => p.id === id)?.text

export function getPlaces(game, nomId) {
  const counts = {}
  for (const pick of Object.values(game.votes[nomId] ?? {})) counts[pick] = (counts[pick] ?? 0) + 1
  const totals = [...new Set(Object.values(counts))].sort((a, b) => b - a).slice(0, 3)
  return totals.map((votes, i) => ({
    place: i + 1,
    votes,
    names: game.people.filter((p) => counts[p.id] === votes).map((p) => p.text),
  }))
}

export function advance(game) {
  if (game.phase === 'lobby') {
    if (!game.noms.length) throw new GameError('Эхлээд номинаци нэмнэ үү.')
    return Object.assign(game, { phase: 'vote', index: 0, step: 0 })
  }
  if (game.phase === 'vote') return Object.assign(game, { phase: 'reveal', step: 0 })
  if (game.phase !== 'reveal') return game
  if (game.step < getPlaces(game, game.noms[game.index].id).length) game.step++
  else if (game.index + 1 < game.noms.length) Object.assign(game, { phase: 'vote', index: game.index + 1, step: 0 })
  else game.phase = 'final'
  return game
}

function goToResult(game, index) {
  Object.assign(game, { phase: 'reveal', index, step: getPlaces(game, game.noms[index].id).length })
}

export function goBack(game) {
  if (game.phase === 'final') goToResult(game, game.noms.length - 1)
  else if (game.phase === 'reveal' && game.step > 0) game.step--
  else if (game.phase === 'reveal') game.phase = 'vote'
  else if (game.phase === 'vote' && game.index > 0) goToResult(game, game.index - 1)
  else game.phase = 'lobby'
}

export function getVoterId(game, token) {
  return token ? Object.keys(game.claims).find((id) => game.claims[id] === token) : undefined
}

export function joinGame(game, personId) {
  if (!nameOf(game, personId)) throw new GameError('Энэ нэр жагсаалтад алга.')
  if (game.claims[personId]) throw new GameError('Энэ нэрээр өөр хүн орсон байна.')
  return (game.claims[personId] = randomUUID())
}

export function leaveGame(game, token) {
  if (game.phase !== 'lobby') throw new GameError('Санал хураалт эхэлсэн тул нэрээ солих боломжгүй.')
  delete game.claims[getVoterId(game, token)]
}

export function releasePerson(game, personId) {
  delete game.claims[personId]
  if (game.phase === 'vote') delete game.votes[game.noms[game.index].id]?.[personId]
}

export function castVote(game, token, nomId, pickId) {
  const voter = getVoterId(game, token)
  if (!voter) throw new GameError('Эхлээд нэрээ сонгоно уу.')
  if (game.phase !== 'vote' || game.noms[game.index].id !== nomId) throw new GameError('Энэ санал хураалт хаагдсан.')
  if (pickId === voter) throw new GameError('Өөртөө санал өгөх боломжгүй.')
  if (!nameOf(game, pickId)) throw new GameError('Энэ нэр жагсаалтад алга.')
  game.votes[nomId] = { ...game.votes[nomId], [voter]: pickId }
}

function cleanList(list, max) {
  if (!Array.isArray(list) || list.length > 100) throw new GameError('Жагсаалт буруу байна.')
  const rows = list.map((row) => ({ id: String(row?.id || randomUUID()), text: String(row?.text ?? '').trim().slice(0, max) }))
  if (new Set(rows.map((r) => r.id)).size !== rows.length) throw new GameError('Жагсаалт буруу байна.')
  return rows.filter((row) => row.text)
}

export function saveLists(game, people, noms) {
  const nextPeople = cleanList(people, 40)
  const nextNoms = cleanList(noms, 120)
  const currentId = game.noms[game.index]?.id
  const index = nextNoms.findIndex((n) => n.id === currentId)
  if (game.phase !== 'lobby' && index < 0) throw new GameError('Одоо явагдаж буй номинацийг устгах боломжгүй.')
  const keep = new Set(nextPeople.map((p) => p.id))
  const nomIds = new Set(nextNoms.map((n) => n.id))
  Object.assign(game, { people: nextPeople, noms: nextNoms, index: Math.max(index, 0) })
  game.claims = Object.fromEntries(Object.entries(game.claims).filter(([id]) => keep.has(id)))
  game.votes = Object.fromEntries(
    Object.entries(game.votes)
      .filter(([id]) => nomIds.has(id))
      .map(([id, votes]) => [id, Object.fromEntries(Object.entries(votes).filter((pair) => pair.every((p) => keep.has(p))))]),
  )
  if (game.phase === 'reveal') game.step = Math.min(game.step, getPlaces(game, currentId).length)
}

export function resetGame(game) {
  Object.assign(game, { phase: 'lobby', index: 0, step: 0, votes: {} })
}
