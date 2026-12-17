import { useCallback, useEffect, useRef, useState } from "react"

import {
  armPace,
  emptyPace,
  loadPace,

  savePace,
  tick,
  zoneDate,
  zoneMinutes,
  type PaceData,
} from "@/lib/pace"

export function usePace(userId: string | null, authReady: boolean) {
  const [data, setData] = useState<PaceData>(()=>emptyPace())
  const [welcome,setWelcome]=useState(false)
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
    if (save) savePace(next,userRef.current)
  }, [])

  const stopMotion = useCallback(() => {
    cancelAnimationFrame(playRef.current)
    cancelAnimationFrame(tweenRef.current)
    setPlaying(false)
  }, [])

  useEffect(() => {
    if (!authReady) return

    const stored = loadPace(userId)
    let pending=false
    try{
      if(!stored&&!userId)localStorage.setItem("pace.welcome.pending","yes")
      pending=localStorage.getItem("pace.welcome.pending")==="yes"
    }catch{pending=!stored}
    setWelcome(!userId&&pending&&(!stored||(stored.displayName==="there"&&!stored.routines.length&&!stored.extras.length&&!stored.events.length&&!stored.tasks.length&&!stored.savingName)))
    const local = armPace({
      ...(stored ?? emptyPace()),
      live: true,
    })
    local.onboarded=true
    dataRef.current = local
    setData(local)
    setNow(zoneMinutes(new Date(), local.timeZone))
    setDateLabel(zoneDate(new Date(), local.timeZone))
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
      if (dataRef.current.onboarded) savePace(dataRef.current, userRef.current)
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
    welcome,
    finishWelcome:(name:string)=>{
      commit({...dataRef.current,displayName:name.trim()||"there"})
      try{localStorage.removeItem("pace.welcome.pending")}catch{}
      setWelcome(false)
    },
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
