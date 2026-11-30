import React from "react"
import {
  Activity,
  BarChart3,
  Bell,
  Box,
  ChevronDown,
  FileCheck2,
  GitBranch,
  Globe2,
  Layers,
  Map as MapIcon,
  Pause,
  Play,
  Rotate3d,
  ShieldAlert,
  Sparkles,
  Users,
} from "lucide-react"
import { DrawerTab, OSMode } from "../data/opsData"
import { useOpsOS } from "../store/OpsOSContext"

const MODE_TABS: { id: OSMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "overview", label: "Overview", icon: Layers },
  { id: "resources", label: "Resources", icon: BarChart3 },
  { id: "incidents", label: "Incidents", icon: ShieldAlert },
  { id: "pipelines", label: "Pipelines", icon: GitBranch },
  { id: "governance", label: "Team & Gov", icon: FileCheck2 },
]

export function TopHeaderBar() {
  const {
    sectors,
    openIncidentsCount,
    tourPlaying,
    toggleTour,
    setMode,
    setDrawerTab,
  } = useOpsOS()

  const avgCpu = Math.round(sectors.reduce((a, s) => a + s.cpuPct, 0) / sectors.length)

  return (
    <header className="relative z-30 flex h-[54px] shrink-0 items-center justify-between border-b border-[#5eff9c]/[0.1] bg-[#070d0a]/85 px-4 backdrop-blur-xl">
      {/* Left: Brand + Cluster Context Pills (exact Arvora header rhythm) */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => setMode("overview")}
          className="flex items-center gap-2.5 pr-2 cursor-pointer group"
        >
          <span className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#4eff91] to-[#1cc95f] text-[#04140a] shadow-[0_0_16px_rgba(62,242,128,0.45)] transition-transform group-hover:scale-105">
            <Sparkles className="size-4 stroke-[2.4]" />
          </span>
          <span className="text-[14px] font-bold tracking-[0.14em] text-[#eef8f2]">
            GITVORA
          </span>
        </button>

        <div className="hidden md:flex items-center gap-1.5 rounded-full border border-[#5eff9c]/[0.12] bg-[#0e1913]/85 px-3 py-1 text-[12px]">
          <span className="size-2 rounded-full bg-[#3ef280] shadow-[0_0_8px_#3ef280]" />
          <span className="font-semibold text-[#e6f3eb]">prod-seoul-cluster</span>
          <span className="text-[#6d8f7a]">GitLab v17.8.7 EE</span>
          <ChevronDown className="size-3.5 text-[#6d8f7a]" />
        </div>

        <div className="hidden lg:flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#0d1611]/75 px-3 py-1 text-[12px] text-[#9ab8a6]">
          <span>Sprint 26/11</span>
          <span className="text-[#4a6b56]">·</span>
          <span className="font-mono text-[11px] text-[#3ef280]">90d</span>
        </div>
      </div>

      {/* Right: Live Telemetry + Auto-Tour + Notification + Operator Profile */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={toggleTour}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition-all cursor-pointer ${
            tourPlaying
              ? "os-pill-active"
              : "border border-[#3ef280]/30 bg-[#102217]/80 text-[#66ffa0] hover:bg-[#163121]"
          }`}
        >
          {tourPlaying ? <Pause className="size-3.5" /> : <Play className="size-3.5 fill-current" />}
          <span>{tourPlaying ? "Tour On" : "Auto Tour"}</span>
        </button>

        <div className="hidden sm:flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#0c1510]/85 px-3 py-1 text-[11.5px] font-mono text-[#a6c4b1] tabular-nums">
          <Globe2 className="size-3.5 text-[#3ef280]" />
          <span>CPU {avgCpu}%</span>
          <span className="text-[#42604d]">|</span>
          <span>6 Nodes</span>
        </div>

        <button
          type="button"
          onClick={() => setMode("incidents")}
          aria-label="장애 알림 보기"
          className="relative flex size-8 items-center justify-center rounded-full border border-white/[0.08] bg-[#0d1712] text-[#a7c4b3] hover:border-[#3ef280]/40 hover:text-white transition-colors cursor-pointer"
        >
          <Bell className="size-3.5" />
          {openIncidentsCount > 0 && (
            <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-[#facc15] shadow-[0_0_8px_#facc15]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setDrawerTab("productivity")}
          className="hidden sm:flex items-center gap-2 rounded-full border border-white/[0.09] bg-[#0e1913]/90 py-1 pl-1.5 pr-3 hover:border-[#3ef280]/35 transition-colors cursor-pointer"
        >
          <span className="flex size-6 items-center justify-center rounded-full bg-gradient-to-br from-[#3ef280]/30 to-[#14532d] text-[11px] font-bold text-[#7dffad]">
            JH
          </span>
          <div className="text-left leading-none">
            <div className="text-[11.5px] font-semibold text-[#eef7f1]">지훈 K.</div>
            <div className="mt-0.5 text-[10px] text-[#6d917b]">SRE Lead</div>
          </div>
        </button>
      </div>
    </header>
  )
}

export function ModeNavigationPills() {
  const { mode, setMode, openIncidentsCount } = useOpsOS()

  return (
    <nav
      aria-label="3D 관제 모드 전환"
      className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-full os-glass-subtle p-1.5"
    >
      {MODE_TABS.map((tab) => {
        const Icon = tab.icon
        const active = mode === tab.id
        const hasAlert = tab.id === "incidents" && openIncidentsCount > 0
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMode(tab.id)}
            className={`relative flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all duration-200 cursor-pointer ${
              active
                ? "os-pill-active"
                : "text-[#9cbba8] hover:bg-white/[0.06] hover:text-[#eef8f2]"
            }`}
          >
            <Icon className="size-3.5" />
            <span>{tab.label}</span>
            {hasAlert && !active && (
              <span className="ml-0.5 size-1.5 rounded-full bg-[#facc15] shadow-[0_0_6px_#facc15]" />
            )}
          </button>
        )
      })}
    </nav>
  )
}

export function LeftToolRail() {
  const { drawerTab, setDrawerTab, setMode } = useOpsOS()

  const tools: { id: Exclude<DrawerTab, null>; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "productivity", label: "팀 생산성 · 4사분면", icon: Users },
    { id: "radar", label: "저활동 · 허수 · 번아웃 레이더", icon: ShieldAlert },
    { id: "dag", label: "파이프라인 DAG · 콘솔", icon: GitBranch },
    { id: "uptime", label: "90일 업타임 · 러너 제어", icon: Activity },
  ]

  return (
    <aside
      aria-label="심화 분석 툴바"
      className="pointer-events-auto flex flex-col items-center gap-2 rounded-2xl os-glass-subtle p-1.5"
    >
      <button
        type="button"
        onClick={() => {
          setDrawerTab(null)
          setMode("overview")
        }}
        title="3D 전체 관제 리셋"
        className={`flex size-9 items-center justify-center rounded-xl transition-all cursor-pointer ${
          drawerTab === null
            ? "bg-[#3ef280]/15 text-[#4cff8f] border border-[#3ef280]/30"
            : "text-[#7fa08c] hover:bg-white/[0.06] hover:text-[#eef8f2]"
        }`}
      >
        <Box className="size-4" />
      </button>

      <div className="h-px w-5 bg-white/[0.08]" />

      {tools.map((item) => {
        const Icon = item.icon
        const active = drawerTab === item.id
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setDrawerTab(active ? null : item.id)}
            title={item.label}
            className={`group relative flex size-9 items-center justify-center rounded-xl transition-all cursor-pointer ${
              active
                ? "os-pill-active"
                : "text-[#7fa08c] hover:bg-white/[0.06] hover:text-[#eef8f2]"
            }`}
          >
            <Icon className="size-4" />
            <span className="pointer-events-none absolute left-12 z-50 hidden whitespace-nowrap rounded-lg border border-[#3ef280]/25 bg-[#09120d]/95 px-2.5 py-1 text-[11px] font-medium text-[#e6f5ec] shadow-xl group-hover:block">
              {item.label}
            </span>
          </button>
        )
      })}
    </aside>
  )
}

export function BottomControlPillBar() {
  const { viewDim, setViewDim, orbitEnabled, setOrbitEnabled, runners } = useOpsOS()
  const onlineRunners = runners.filter((r) => r.status === "online").length

  return (
    <div className="pointer-events-auto flex flex-wrap items-center gap-2">
      {/* 3D / Orbit / 2D Map Pill (exact Arvora bottom-left bar!) */}
      <div className="flex items-center gap-1 rounded-full os-glass-subtle p-1 text-[11.5px] font-medium">
        <button
          type="button"
          onClick={() => setViewDim("3d")}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1 transition-all cursor-pointer ${
            viewDim === "3d"
              ? "bg-[#3ef280]/20 text-[#4cff8f] border border-[#3ef280]/35"
              : "text-[#88a895] hover:text-white"
          }`}
        >
          <Box className="size-3.5" />
          <span>3D</span>
        </button>

        <button
          type="button"
          onClick={() => setOrbitEnabled(!orbitEnabled)}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1 transition-all cursor-pointer ${
            orbitEnabled && viewDim === "3d"
              ? "bg-white/[0.08] text-[#e7f7ed]"
              : "text-[#88a895] hover:text-white"
          }`}
        >
          <Rotate3d className="size-3.5" />
          <span>Orbit</span>
        </button>

        <button
          type="button"
          onClick={() => setViewDim("2d")}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1 transition-all cursor-pointer ${
            viewDim === "2d"
              ? "bg-[#3ef280]/20 text-[#4cff8f] border border-[#3ef280]/35"
              : "text-[#88a895] hover:text-white"
          }`}
        >
          <MapIcon className="size-3.5" />
          <span>2D map</span>
        </button>
      </div>

      {/* Live Cluster Status Pill */}
      <div className="flex items-center gap-2 rounded-full os-glass-subtle px-3.5 py-1.5 text-[11.5px] font-mono text-[#a3c2af] tabular-nums">
        <span className="relative flex size-2">
          <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#3ef280]" />
          <span className="relative inline-flex size-2 rounded-full bg-[#3ef280]" />
        </span>
        <span className="font-semibold text-[#eef8f2]">Live</span>
        <span className="text-[#4a6a56]">·</span>
        <span>6 Nodes</span>
        <span className="text-[#4a6a56]">·</span>
        <span>{onlineRunners} Runners</span>
        <span className="hidden sm:inline text-[#4a6a56]">·</span>
        <span className="hidden sm:inline">4.1 TB</span>
      </div>
    </div>
  )
}
