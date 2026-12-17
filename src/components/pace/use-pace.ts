import { useCallback, useEffect, useRef, useState } from "react"
import { loadPrivatePace, savePrivatePace } from "@/lib/pace.functions"
import {
  armPace,
  initialData,
  loadPace,
  parsePace,
  savePace,
  tick,
  zoneDate,
  zoneMinutes,
  type PaceData,
} from "@/lib/pace"

export function usePace(userId: string | null, authReady: boolean) {
  const [data, setData] = useState<PaceData>(initialData)
  const [playing, setPlaying] = useState(false)
  const [now, setNow] = useState<number | null>(null)
  const [dateLabel, setDateLabel] = useState("")
  const dataRef = useRef(data)
  const playRef = useRef(0)
  const tweenRef = useRef(0)
  const userRef = useRef(userId)
  userRef.current = userId
  dataRef.current = data

  const commit = useCallback((next: PaceData, save = true) => {
    dataRef.current = next
    setData(next)
    if (!save || next.routineDueAt <= 0) return
    savePace(next, userRef.current)
    const id = userRef.current
    if (!id) return
    void savePrivatePace({ data: next }).catch(() => {
      /* this device still has the record */
    })
  }, [])

  const stopMotion = useCallback(() => {
    cancelAnimationFrame(playRef.current)
    cancelAnimationFrame(tweenRef.current)
    setPlaying(false)
  }, [])

  useEffect(() => {
    if (!authReady) return
    let cancel = false
    const stored = loadPace(userId)
    const local = armPace({
      ...(stored ?? { ...initialData, onboarded: false }),
      live: true,
    })
    dataRef.current = local
    setData(local)
    setNow(zoneMinutes(new Date(), local.timeZone))
    setDateLabel(zoneDate(new Date(), local.timeZone))
    if (!userId || stored) return
    void loadPrivatePace()
      .then((remote) => {
        if (cancel || !remote || typeof remote !== "object") return
        const next = armPace({ ...parsePace(remote as PaceData), live: true })
        dataRef.current = next
        setData(next)
        savePace(next, userId)
      })
      .catch(() => undefined)
    return () => {
      cancel = true
    }
  }, [authReady, userId])

  useEffect(() => {
    const id = window.setInterval(() => {
      const nowMs = Date.now()
      const zone = dataRef.current.timeZone
      setNow(zoneMinutes(new Date(nowMs), zone))
      setDateLabel(zoneDate(new Date(nowMs), zone))
      setData((d) => {
        const next = tick(d, nowMs)
        dataRef.current = next
        return next
      })
    }, 1000)
    const save = () => {
      if (dataRef.current.routineDueAt > 0) savePace(dataRef.current, userRef.current)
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
