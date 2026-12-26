if (location.hash.length > 1) {
  localStorage.setItem('hostKey', location.hash.slice(1))
  history.replaceState(null, '', location.pathname)
}

export async function callHost(action, body) {
  const res = await fetch(`/api/host${action ? `/${action}` : ''}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'x-key': localStorage.getItem('hostKey') ?? '' },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(6000),
  })
  const result = await res.json()
  if (!res.ok) throw Object.assign(new Error(result.error), { isAnswer: true })
  return result
}
