import { useEffect, useRef, useState } from 'react'
import { Cable } from 'lucide-react'

/** Note-on only. A key pressed twice is still one pitch class. */
export function MidiInput({ onNote }: { onNote: (m: number) => void }) {
  const [status, set] = useState('')
  const [access, connect] = useState<MIDIAccess>()
  const callback = useRef(onNote)
  callback.current = onNote

  useEffect(() => {
    if (!access) return
    let devices: MIDIInput[] = []
    function receive(e: MIDIMessageEvent) {
      if (!e.data) return
      const [type, key, velocity] = e.data
      if ((type & 240) === 144 && velocity > 0) callback.current(key)
    }
    function attach() {
      for (const input of devices) input.onmidimessage = null
      devices = [...access!.inputs.values()]
      for (const input of devices) input.onmidimessage = receive
      set(
        devices.length
          ? '已连接 ' + devices.length + ' 个输入 · 按键后提交'
          : '未找到输入设备，可继续用屏幕琴',
      )
    }
    attach()
    access.onstatechange = attach
    return () => {
      access.onstatechange = null
      for (const input of devices) input.onmidimessage = null
    }
  }, [access])

  async function request() {
    if (access) {
      connect(undefined)
      set('')
      return
    }
    if (!navigator.requestMIDIAccess) {
      set('浏览器不支持 MIDI，请用屏幕琴')
      return
    }
    try {
      connect(await navigator.requestMIDIAccess())
    } catch {
      set('未获 MIDI 访问权限，请用屏幕琴')
    }
  }
  return (
    <div className="row wrap">
      <button className="soft" onClick={request}>
        <Cable />
        {access ? '断开 MIDI' : '连接 MIDI'}
      </button>
      <small>{status}</small>
    </div>
  )
}
