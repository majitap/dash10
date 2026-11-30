import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react"
import {
  ClusterSector,
  DrawerTab,
  GovernanceRequest,
  INITIAL_GOVERNANCE_REQUESTS,
  INITIAL_PIPELINES,
  INITIAL_RUNNERS,
  INITIAL_SECTORS,
  OSMode,
  PipelineShuttle,
  RunnerUnit,
} from "../data/opsData"

export type HealingPhase = "idle" | "healing" | "healed"
export type ViewDimension = "3d" | "2d"

interface ToastMessage {
  id: number
  text: string
  tone: "emerald" | "amber"
}

interface OpsOSContextValue {
  mode: OSMode
  setMode: (m: OSMode) => void
  viewDim: ViewDimension
  setViewDim: (v: ViewDimension) => void
  orbitEnabled: boolean
  setOrbitEnabled: (v: boolean) => void
  tourPlaying: boolean
  toggleTour: () => void
  drawerTab: DrawerTab
  setDrawerTab: (t: DrawerTab) => void

  sectors: ClusterSector[]
  selectedSectorId: string
  setSelectedSectorId: (id: string) => void
  hoveredSectorId: string | null
  setHoveredSectorId: (id: string | null) => void

  healingPhase: HealingPhase
  healProgress: number // 0 to 1
  startAutoHealing: () => void
  resetIncident: () => void

  runners: RunnerUnit[]
  toggleRunner: (id: string) => void

  pipelines: PipelineShuttle[]
  activePipelineId: string
  setActivePipelineId: (id: string) => void
  triggerPipeline: () => void
  retryPipeline: (id: string) => void

  govRequests: GovernanceRequest[]
  approveGovRequest: (id: string) => void

  // Live top-level KPIs (smoothly react to healing & live ticks)
  availabilityPct: number
  dailyPipelines: number
  avgThroughput: number
  runnerUtilPct: number
  openIncidentsCount: number

  toast: ToastMessage | null
  pushToast: (text: string, tone?: "emerald" | "amber") => void
}

const OpsOSContext = createContext<OpsOSContextValue | null>(null)

export function OpsOSProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<OSMode>("overview")
  const [viewDim, setViewDim] = useState<ViewDimension>("3d")
  const [orbitEnabled, setOrbitEnabled] = useState(true)
  const [tourPlaying, setTourPlaying] = useState(false)
  const [drawerTab, setDrawerTab] = useState<DrawerTab>(null)

  const [sectors, setSectors] = useState<ClusterSector[]>(INITIAL_SECTORS)
  const [selectedSectorId, setSelectedSectorId] = useState<string>("sec-04")
  const [hoveredSectorId, setHoveredSectorId] = useState<string | null>(null)

  const [healingPhase, setHealingPhase] = useState<HealingPhase>("idle")
  const [healProgress, setHealProgress] = useState<number>(0)

  const [runners, setRunners] = useState<RunnerUnit[]>(INITIAL_RUNNERS)
  const [pipelines, setPipelines] = useState<PipelineShuttle[]>(INITIAL_PIPELINES)
  const [activePipelineId, setActivePipelineId] = useState<string>(INITIAL_PIPELINES[0].id)
  const [govRequests, setGovRequests] = useState<GovernanceRequest[]>(INITIAL_GOVERNANCE_REQUESTS)

  const [dailyPipelines, setDailyPipelines] = useState<number>(2380)
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const toastTimerRef = useRef<number | null>(null)
  const healRafRef = useRef<number | null>(null)

  const pushToast = useCallback((text: string, tone: "emerald" | "amber" = "emerald") => {
    setToast({ id: Date.now(), text, tone })
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3400)
  }, [])

  const setMode = useCallback((next: OSMode) => {
    setModeState(next)
    if (next === "incidents") {
      setSelectedSectorId("sec-04")
    }
  }, [])

  // Gentle telemetry heartbeat
  useEffect(() => {
    const id = window.setInterval(() => {
      setSectors((prev) =>
        prev.map((sec) => {
          const jitter = Math.round((Math.random() - 0.5) * 4)
          const minCpu = sec.status === "warning" ? 84 : 36
          const maxCpu = sec.status === "warning" ? 95 : 78
          const nextCpu = Math.max(minCpu, Math.min(maxCpu, sec.cpuPct + jitter))
          return { ...sec, cpuPct: nextCpu }
        })
      )
      setPipelines((prev) =>
        prev.map((p) => {
          if (p.status !== "running") return p
          const nextProg = p.progressPct >= 96 ? 18 : p.progressPct + 4
          return {
            ...p,
            progressPct: nextProg,
            etaMin: Math.max(1, Math.ceil(((100 - nextProg) / 100) * 4)),
          }
        })
      )
    }, 2600)
    return () => window.clearInterval(id)
  }, [])

  // Smooth auto-healing wave animation (mirrors Arvora Crop Health irrigation/healing sweep!)
  const startAutoHealing = useCallback(() => {
    if (healingPhase === "healing") return
    setHealingPhase("healing")
    setModeState("incidents")
    setSelectedSectorId("sec-04")
      pushToast("노드 04 (gitaly-02) 자율 스캔 및 샤드 리밸런싱 복구를 시작합니다...", "emerald")

    const startTime = performance.now()
    const durationMs = 3400

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs)
      // Smooth cubic ease in-out
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
      setHealProgress(eased)

      setSectors((prev) =>
        prev.map((s) => {
          if (s.id !== "sec-04") return s
          return {
            ...s,
            cpuPct: Math.round(91 - 37 * eased),
            memPct: Math.round(86 - 24 * eased),
            ioWaitPct: Math.round(24 - 19 * eased),
            errorRatePct: Number((14 * (1 - eased) + 0.1 * eased).toFixed(1)),
            healthIndex: Number((0.61 + 0.34 * eased).toFixed(2)),
            throughputScore: Number((2.7 + 1.5 * eased).toFixed(1)),
            status: eased > 0.72 ? "healthy" : "warning",
          }
        })
      )

      if (t < 1) {
        healRafRef.current = requestAnimationFrame(tick)
      } else {
        setHealingPhase("healed")
        setDailyPipelines((d) => d + 32)
        pushToast("노드 04 (gitaly-02) 복구 완료 · 서비스 가용성 99.98% 달성", "emerald")
      }
    }

    if (healRafRef.current) cancelAnimationFrame(healRafRef.current)
    healRafRef.current = requestAnimationFrame(tick)
  }, [healingPhase, pushToast])

  const resetIncident = useCallback(() => {
    if (healRafRef.current) cancelAnimationFrame(healRafRef.current)
    setHealingPhase("idle")
    setHealProgress(0)
    setSectors((prev) =>
      prev.map((s) =>
        s.id === "sec-04"
          ? {
              ...s,
              cpuPct: 91,
              memPct: 86,
              ioWaitPct: 24,
              errorRatePct: 14,
              healthIndex: 0.61,
              throughputScore: 2.7,
              status: "warning",
            }
          : s
      )
    )
    setDailyPipelines(2380)
    pushToast("노드 04 (gitaly-02) 장애 시나리오를 초기화했습니다.", "amber")
  }, [pushToast])

  // Cinematic Auto-Tour mirroring the exact Arvora showcase sequence
  useEffect(() => {
    if (!tourPlaying) return
    const sequence: { delay: number; action: () => void }[] = [
      { delay: 0, action: () => setModeState("overview") },
      { delay: 2600, action: () => setModeState("resources") },
      { delay: 5600, action: () => { setModeState("incidents"); setSelectedSectorId("sec-04") } },
      { delay: 7800, action: () => startAutoHealing() },
      { delay: 12200, action: () => setModeState("pipelines") },
      { delay: 15800, action: () => setModeState("governance") },
      { delay: 19400, action: () => { setModeState("overview"); setTourPlaying(false) } },
    ]
    const timers = sequence.map((step) => window.setTimeout(step.action, step.delay))
    return () => timers.forEach((id) => window.clearTimeout(id))
  }, [tourPlaying, startAutoHealing])

  const toggleTour = useCallback(() => {
    setTourPlaying((prev) => {
      const next = !prev
      if (next) {
        resetIncident()
        pushToast("시네마틱 3D 오토 투어를 시작합니다.", "emerald")
      } else {
        pushToast("오토 투어를 일시 중지했습니다.", "amber")
      }
      return next
    })
  }, [resetIncident, pushToast])

  const toggleRunner = useCallback(
    (id: string) => {
      setRunners((prev) =>
        prev.map((r) => {
          if (r.id !== id) return r
          const nextStatus = r.status === "online" ? "paused" : "online"
          pushToast(
            `${r.name} ${nextStatus === "online" ? "가동을 재개했습니다." : "일시 중지했습니다."}`,
            nextStatus === "online" ? "emerald" : "amber"
          )
          return {
            ...r,
            status: nextStatus,
            activeJobs: nextStatus === "online" ? Math.max(4, Math.floor(r.maxJobs * 0.55)) : 0,
            cpuPct: nextStatus === "online" ? 56 : 5,
          }
        })
      )
    },
    [pushToast]
  )

  const triggerPipeline = useCallback(() => {
    const newId = `#${48925 + Math.floor(Math.random() * 60)}`
    const newPipe: PipelineShuttle = {
      id: newId,
      project: "platform/gateway-api",
      branch: "main",
      author: "지훈 K.",
      commitMsg: "chore(ops): manual zero-downtime canary dispatch",
      status: "running",
      progressPct: 16,
      etaMin: 3,
      durationLabel: "0m 12s",
      runner: "k8s-prod-apne2-01",
      startedAt: "방금 전",
      stages: [
        { name: "Build", status: "running", durationSec: 12 },
        { name: "Unit Test", status: "pending", durationSec: 0 },
        { name: "Security SAST", status: "pending", durationSec: 0 },
        { name: "Canary Prod", status: "pending", durationSec: 0 },
      ],
      logLines: [
        `[${new Date().toTimeString().slice(0, 8)}] Dispatched ${newId} to k8s-prod-apne2-01`,
        `[${new Date().toTimeString().slice(0, 8)}] Pulling shallow tree from prod-seoul-cluster...`,
        `[${new Date().toTimeString().slice(0, 8)}] Building container image with remote buildkit cache...`,
      ],
    }
    setPipelines((prev) => [newPipe, ...prev.slice(0, 5)])
    setActivePipelineId(newId)
    setDailyPipelines((d) => d + 1)
    setModeState("pipelines")
    pushToast(`파이프라인 ${newId} 수동 실행 — 3D 셔틀 트랙에 투입됨`, "emerald")
  }, [pushToast])

  const retryPipeline = useCallback(
    (id: string) => {
      setPipelines((prev) =>
        prev.map((p) =>
          p.id !== id
            ? p
            : {
                ...p,
                status: "running",
                progressPct: 32,
                etaMin: 2,
                startedAt: "재실행 중",
                stages: p.stages.map((st, idx) =>
                  idx === 0
                    ? { ...st, status: "success" }
                    : idx === 1
                    ? { ...st, status: "running" }
                    : { ...st, status: "pending" }
                ),
                logLines: [
                  ...p.logLines,
                  `[${new Date().toTimeString().slice(0, 8)}] Retrying failed job on healthy shard...`,
                ],
              }
        )
      )
      pushToast(`파이프라인 ${id} 실패 잡을 재실행했습니다.`, "emerald")
    },
    [pushToast]
  )

  const approveGovRequest = useCallback(
    (id: string) => {
      setGovRequests((prev) =>
        prev.map((req) =>
          req.id !== id
            ? req
            : {
                ...req,
                status: "approved",
                signedBy: "김지훈 (SRE 리드)",
                signedAt: "방금 서명됨",
              }
        )
      )
      pushToast("전자서명 및 2인 권한 결재가 완료되었습니다.", "emerald")
    },
    [pushToast]
  )

  const onlineRunners = runners.filter((r) => r.status === "online")
  const busySlots = onlineRunners.reduce((a, r) => a + r.activeJobs, 0)
  const totalSlots = onlineRunners.reduce((a, r) => a + r.maxJobs, 0)
  const runnerUtilPct = totalSlots > 0 ? Math.round((busySlots / totalSlots) * 100) : 0

  const openIncidentsCount = sectors.filter((s) => s.status !== "healthy").length
  const availabilityPct = Number((99.91 + 0.07 * healProgress).toFixed(2))
  const avgThroughput = Number(
    (sectors.reduce((acc, s) => acc + s.throughputScore, 0) / sectors.length).toFixed(2)
  )

  return (
    <OpsOSContext.Provider
      value={{
        mode,
        setMode,
        viewDim,
        setViewDim,
        orbitEnabled,
        setOrbitEnabled,
        tourPlaying,
        toggleTour,
        drawerTab,
        setDrawerTab,
        sectors,
        selectedSectorId,
        setSelectedSectorId,
        hoveredSectorId,
        setHoveredSectorId,
        healingPhase,
        healProgress,
        startAutoHealing,
        resetIncident,
        runners,
        toggleRunner,
        pipelines,
        activePipelineId,
        setActivePipelineId,
        triggerPipeline,
        retryPipeline,
        govRequests,
        approveGovRequest,
        availabilityPct,
        dailyPipelines,
        avgThroughput,
        runnerUtilPct,
        openIncidentsCount,
        toast,
        pushToast,
      }}
    >
      {children}
    </OpsOSContext.Provider>
  )
}

export function useOpsOS() {
  const ctx = useContext(OpsOSContext)
  if (!ctx) throw new Error("useOpsOS must be used within OpsOSProvider")
  return ctx
}
