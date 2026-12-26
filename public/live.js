export function connectLive(area, onChange) {
  let socket
  let retry = 1000
  const open = () => {
    socket = new WebSocket(`${location.origin.replace('http', 'ws')}/api/${area}/live`)
    socket.onopen = () => {
      retry = 1000
      onChange()
    }
    socket.onmessage = onChange
    socket.onclose = () => {
      setTimeout(open, retry)
      retry = Math.min(retry * 2, 15000)
    }
  }
  const poll = async () => {
    if (!document.hidden) await onChange()
    setTimeout(poll, socket.readyState === WebSocket.OPEN ? 15000 : 2500)
  }
  document.addEventListener('visibilitychange', () => document.hidden || onChange())
  open()
  poll()
}
