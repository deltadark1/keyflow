import { useEffect } from 'react'
import { get, save, today } from './store'
export function studySlice(page: string, elapsed: number, idle: number, visible: boolean) {
  if (
    !visible ||
    !['studio', 'round', 'book', 'sheet', 'path', 'setup', 'lab', 'quiz', 'study', 'band'].includes(
      page,
    ) ||
    elapsed > 6000
  )
    return 0
  return Math.max(0, Math.min(elapsed, 45000 - idle + elapsed))
}
export function useStudyTime(page: string) {
  useEffect(() => {
    let last = Date.now(),
      tick = last,
      visible = !document.hidden,
      pending = 0,
      day = today()
    function flush() {
      if (pending > 0) {
        const { study, seconds } = get()
        const amount = pending / 1000
        pending = 0
        save({
          study: { ...study, [day]: (study[day] ?? 0) + amount },
          seconds: { ...seconds, [day]: (seconds[day] ?? 0) + Math.round(amount) },
        })
      }
    }
    function sample() {
      const now = Date.now()
      const inactive =
        page === 'setup' || page === 'studio'
          ? !document.querySelector(
              'main:not([style*="display: none"]) :is(.lessonEntry[open], .studio:not([style*="display: none"]), .textureGuide, .pulseCoach)',
            )
          : page === 'round' &&
            !document.querySelector('main:not([style*="display: none"]) .exercise')
      const active = inactive ? '' : page
      pending += studySlice(active, now - tick, now - last, visible)
      tick = now
      if (day !== today() || pending >= 5000) {
        flush()
        day = today()
      }
    }
    function touch() {
      sample()
      last = tick
    }
    function visibility() {
      sample()
      visible = !document.hidden
      flush()
    }
    const events = ['pointerdown', 'keydown', 'wheel', 'touchmove']
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }))
    document.addEventListener('visibilitychange', visibility)
    const timer = setInterval(sample, 1000)
    return () => {
      clearInterval(timer)
      events.forEach((e) => window.removeEventListener(e, touch))
      document.removeEventListener('visibilitychange', visibility)
      sample()
      flush()
    }
  }, [page])
}
export function dailyProgress(seconds: number, minutes: number, count: number, focused: boolean) {
  const time = Math.min(1, seconds / (minutes * 60))
  return Math.floor(70 * time + (count ? 15 : 0) + (focused ? 15 : 0))
}
