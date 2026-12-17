import { useCallback, useEffect, useRef, useState } from "react"
import { loadPaceState, syncPaceState } from "@/lib/pace.functions"
import {
  applySnapshot,
  armPace,
  initialData,
  loadPace,
  savePace,
  tick,
  toSnapshot,
  zoneDate,
  zoneMinutes,
  type PaceData,
} from "@/lib/pace"

export function usePace() {
  const [data, setData] = useState<PaceData>(initialData)
  const [playing, setPlaying] = useState(false)
  const [now, setNow] = useState<number | null>(null)
  const [dateLabel, setDateLabel] = useState("")
  const dataRef = useRef(data)
  const playRef = useRef(0)
  const tweenRef = useRef(0)
  const rev = useRef(0)
  dataRef.current = data

  const commit = useCallback((next: PaceData, save = true) => {
    dataRef.current = next
    setData(next)
    if (!save || next.routineDueAt <= 0) return
    savePace(next)
    rev.current += 1
    const mine = rev.current
    void syncPaceState({ data: toSnapshot(next) })
      .then((remote) => {
        if (!remote || mine !== rev.current) return
        const merged = applySnapshot({ ...dataRef.current, live: true }, remote)
        dataRef.current = merged
        setData(merged)
        savePace(merged)
      })
      .catch(() => {
        /* this browser still has the promise; the database catches up next time */
      })
  }, [])

  const stopMotion = useCallback(() => {
    cancelAnimationFrame(playRef.current)
    cancelAnimationFrame(tweenRef.current)
    setPlaying(false)
  }, [])

  useEffect(() => {
    let cancel = false
    const local = armPace(loadPace() ?? initialData)
    dataRef.current = local
    setData(local)
    setNow(zoneMinutes(new Date(), local.timeZone))
    setDateLabel(zoneDate(new Date(), local.timeZone))
    void loadPaceState()
      .then((remote) => {
        if (cancel || rev.current > 0) return
        if (!remote) {
          void syncPaceState({ data: toSnapshot(local) }).catch(() => undefined)
          return
        }
        const next = applySnapshot(local, remote)
        dataRef.current = next
        setData(next)
        savePace(next)
      })
      .catch(() => undefined)
    return () => {
      cancel = true
    }
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => {
      const nowMs = Date.now()
      setNow(zoneMinutes(new Date(nowMs), dataRef.current.timeZone))
      setData((d) => {
        const next = tick(d, nowMs)
        dataRef.current = next
        return next
      })
    }, 1000)
    const save = () => {
      if (dataRef.current.routineDueAt > 0) savePace(dataRef.current)
    }
    window.addEventListener("pagehide", save)
    return () => {
      window.clearInterval(id)
      window.removeEventListener("pagehide", save)
      save()
    }
  }, [])

  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    const frame = (t: number) => {
      const dt = t - last
      if (dt > 32) {
        last = t
        setData((d) => {
          const next = {
            ...d,
            live: false,
            preview: (d.preview + Math.min(dt, 100) * (1440 / 24000)) % 1440,
          }
          dataRef.current = next
          return next
        })
      }
      playRef.current = requestAnimationFrame(frame)
    }
    playRef.current = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(playRef.current)
  }, [playing])

  const scrub = useCallback(
    (minutes: number) => {
      stopMotion()
      commit({ ...dataRef.current, preview: minutes, live: false }, false)
    },
    [commit, stopMotion],
  )

  const goLive = useCallback(() => {
    stopMotion()
    commit({ ...dataRef.current, live: true, preview: zoneMinutes(new Date(), dataRef.current.timeZone) })
  }, [commit, stopMotion])

  const togglePlay = useCallback(() => {
    cancelAnimationFrame(tweenRef.current)
    setData((d) => ({ ...d, live: false }))
    setPlaying((p) => !p)
  }, [])

  const setPreset = useCallback(
    (target: number) => {
      stopMotion()
      const from = dataRef.current.preview
      let diff = target - from
      if (Math.abs(diff) > 720) diff += diff > 0 ? -1440 : 1440
      const start = performance.now()
      const step = (t: number) => {
        const f = Math.min(1, (t - start) / 850)
        const e = f * f * (3 - 2 * f)
        const preview = (((from + diff * e) % 1440) + 1440) % 1440
        setData((d) => {
          const next = { ...d, preview, live: false }
          dataRef.current = next
          return next
        })
        if (f < 1) tweenRef.current = requestAnimationFrame(step)
      }
      tweenRef.current = requestAnimationFrame(step)
    },
    [stopMotion],
  )

  const markPrompted = useCallback((key: string) => {
    setData((d) => (d.promptedKey === key ? d : { ...d, promptedKey: key }))
  }, [])

  return {
    data,
    now,
    dateLabel,
    playing,
    commit,
    scrub,
    goLive,
    togglePlay,
    setPreset,
    markPrompted,
  }
}
