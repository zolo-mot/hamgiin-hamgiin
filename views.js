import { getPlaces, getVoterId } from './game.js'

export function getGuestView(game, token) {
  const me = getVoterId(game, token)
  const nom = game.phase === 'vote' ? game.noms[game.index] : null
  return {
    phase: game.phase,
    me: me ?? null,
    people: game.people.map((p) => ({ ...p, taken: !me && Boolean(game.claims[p.id]) })),
    nom,
    pick: (nom && me && game.votes[nom.id]?.[me]) ?? null,
  }
}

export function getHostView(game) {
  const nom = game.noms[game.index]
  const votes = game.votes[nom?.id] ?? {}
  const places = game.phase === 'reveal' ? getPlaces(game, nom.id) : []
  return {
    phase: game.phase,
    index: game.index,
    step: game.step,
    people: game.people.map((p) => ({ ...p, joined: Boolean(game.claims[p.id]), voted: Boolean(votes[p.id]) })),
    noms: game.noms,
    placeCount: places.length,
    places: places.slice(places.length - game.step),
    winners: game.phase === 'final' ? game.noms.map((n) => ({ text: n.text, names: getPlaces(game, n.id)[0]?.names ?? [] })) : [],
  }
}
