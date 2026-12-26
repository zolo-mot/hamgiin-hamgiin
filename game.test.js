import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as g from './game.js'
import { getGuestView, getHostView } from './views.js'

function setup() {
  const game = g.createGame(['A', 'B', 'C', 'D'], ['one', 'two'])
  const ids = game.people.map((p) => p.id)
  const tokens = ids.map((id) => g.joinGame(game, id))
  g.advance(game)
  return { game, ids, tokens, nom: game.noms[0].id }
}

test('one vote each, changeable, never for yourself or a closed round', () => {
  const { game, ids, tokens, nom } = setup()
  g.castVote(game, tokens[0], nom, ids[1])
  g.castVote(game, tokens[0], nom, ids[2])
  assert.deepEqual(g.getPlaces(game, nom), [{ place: 1, votes: 1, names: ['C'] }])
  assert.throws(() => g.castVote(game, tokens[0], nom, ids[0]), g.GameError)
  assert.throws(() => g.castVote(game, 'fake', nom, ids[1]), g.GameError)
  assert.throws(() => g.joinGame(game, ids[0]), g.GameError)
  g.advance(game)
  assert.throws(() => g.castVote(game, tokens[1], nom, ids[2]), g.GameError)
})

test('ties share a place and the reveal runs last place first', () => {
  const { game, ids, tokens, nom } = setup()
  g.castVote(game, tokens[0], nom, ids[1])
  g.castVote(game, tokens[1], nom, ids[0])
  g.castVote(game, tokens[2], nom, ids[1])
  g.castVote(game, tokens[3], nom, ids[0])
  assert.deepEqual(g.getPlaces(game, nom)[0].names, ['A', 'B'])
  g.castVote(game, tokens[3], nom, ids[1])
  assert.equal(JSON.stringify(getHostView(game)).includes('votes'), false)
  g.advance(game)
  assert.deepEqual(getHostView(game).places, [])
  g.advance(game)
  assert.deepEqual(getHostView(game).places.map((p) => p.names), [['A']])
  g.advance(game)
  assert.deepEqual(getHostView(game).places[0].names, ['B'])
  g.advance(game)
  assert.equal(game.index, 1)
  g.goBack(game)
  assert.deepEqual([game.phase, game.index, game.step], ['reveal', 0, 2])
})

test('a round with no votes moves on, and the game ends', () => {
  const { game } = setup()
  for (let i = 0; i < 4; i++) g.advance(game)
  assert.equal(game.phase, 'final')
  assert.deepEqual(getHostView(game).winners.map((w) => w.names), [[], []])
})

test('editing keeps votes, removes deleted people, protects the live round', () => {
  const { game, ids, tokens, nom } = setup()
  g.castVote(game, tokens[0], nom, ids[1])
  g.castVote(game, tokens[1], nom, ids[2])
  const [first, second] = game.noms
  g.saveLists(game, game.people.slice(0, 2), [second, { ...first, text: 'edited' }])
  assert.equal(game.index, 1)
  assert.deepEqual(g.getPlaces(game, nom), [{ place: 1, votes: 1, names: ['B'] }])
  assert.equal(getGuestView(game, tokens[2]).me, null)
  assert.throws(() => g.saveLists(game, game.people, [second]), g.GameError)
})

test('kicking frees the name and drops only the open vote', () => {
  const { game, ids, tokens, nom } = setup()
  g.castVote(game, tokens[0], nom, ids[1])
  g.castVote(game, tokens[1], nom, ids[2])
  g.releasePerson(game, ids[0])
  assert.deepEqual(game.votes[nom], { [ids[1]]: ids[2] })
  assert.throws(() => g.castVote(game, tokens[0], nom, ids[1]), g.GameError)
  assert.ok(g.joinGame(game, ids[0]))
  g.advance(game)
  g.releasePerson(game, ids[1])
  assert.deepEqual(game.votes[nom], { [ids[1]]: ids[2] })
})
