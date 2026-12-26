import { DurableObject } from 'cloudflare:workers'
import QRCode from 'qrcode'
import * as rules from './game.js'
import { NOMINATIONS, PEOPLE } from './seed.js'
import { getGuestView, getHostView } from './views.js'

const reply = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

async function readBody(request) {
  const raw = await request.text()
  if (raw.length > 100_000) throw new rules.GameError('Хэт их өгөгдөл.')
  try {
    return JSON.parse(raw || '{}') ?? {}
  } catch {
    throw new rules.GameError('Буруу хүсэлт.')
  }
}

const guestActions = {
  join: (game, { personId }) => ({ token: rules.joinGame(game, personId) }),
  leave: (game, { token }) => rules.leaveGame(game, token),
  vote: (game, { token, nomId, pickId }) => rules.castVote(game, token, nomId, pickId),
}

const hostActions = {
  advance: rules.advance,
  back: rules.goBack,
  save: (game, { people, noms }) => rules.saveLists(game, people, noms),
  release: (game, { personId }) => rules.releasePerson(game, personId),
  reset: rules.resetGame,
}

export class Game extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    ctx.blockConcurrencyWhile(async () => {
      this.game = (await ctx.storage.get('game')) ?? rules.createGame(PEOPLE, NOMINATIONS)
      await ctx.storage.put('game', this.game)
    })
  }

  async fetch(request) {
    try {
      return await this.handle(request)
    } catch (error) {
      if (error instanceof rules.GameError) return reply({ error: error.message }, 400)
      console.error(error)
      return reply({ error: 'Алдаа гарлаа.' }, 500)
    }
  }

  notify(area) {
    for (const socket of this.ctx.getWebSockets(area)) {
      try {
        socket.send('changed')
      } catch {
        socket.close()
      }
    }
  }

  async handle(request) {
    const { pathname, origin } = new URL(request.url)
    const [, , area, action] = pathname.split('/')
    const isHost = area === 'host'
    if (!isHost && area !== 'guest') return reply({ error: 'Олдсонгүй.' }, 404)
    if (action === 'live' && request.headers.get('upgrade') === 'websocket') {
      const [client, server] = Object.values(new WebSocketPair())
      this.ctx.acceptWebSocket(server, [area])
      return new Response(null, { status: 101, webSocket: client })
    }
    if (isHost && (!this.env.HOST_KEY || request.headers.get('x-key') !== this.env.HOST_KEY)) {
      return reply({ error: 'Хөтлөгчийн холбоос буруу байна.' }, 403)
    }
    if (request.method === 'GET') {
      if (!isHost) return reply(getGuestView(this.game, request.headers.get('x-token')))
      if (action === 'qr') return reply({ svg: await QRCode.toString(origin, { type: 'svg', margin: 0 }) })
      return reply({ ...getHostView(this.game), joinUrl: origin })
    }
    const actions = isHost ? hostActions : guestActions
    if (request.method !== 'POST' || !Object.hasOwn(actions, action)) return reply({ error: 'Олдсонгүй.' }, 404)
    const result = actions[action](this.game, await readBody(request))
    await this.ctx.storage.put('game', this.game)
    this.notify(action === 'vote' ? 'host' : undefined)
    return reply(isHost ? { ...getHostView(this.game), joinUrl: origin } : { ...result })
  }
}

export default {
  fetch: (request, env) => env.GAME.get(env.GAME.idFromName('party')).fetch(request),
}
