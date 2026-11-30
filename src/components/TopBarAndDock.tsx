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

const MODE_TABS: {
  id: OSMode
  label: string
  iconColor: string
  icon: React.ComponentType<{ className?: string }>
}[] = [
  { id: "overview", label: "전체 관제", iconColor: "text-sky-400", icon: Layers },
  { id: "resources", label: "자원 · 부하", iconColor: "text-indigo-400", icon: BarChart3 },
  { id: "incidents", label: "장애 · 복구", iconColor: "text-amber-400", icon: ShieldAlert },
  { id: "pipelines", label: "파이프라인", iconColor: "text-cyan-400", icon: GitBranch },
  { id: "governance", label: "팀 · 결재", iconColor: "text-purple-400", icon: FileCheck2 },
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
    <header className="relative z-30 flex h-[60px] shrink-0 items-center justify-between border-b border-white/[0.09] bg-[#0d111a]/88 px-5 backdrop-blur-xl">
      {/* Left: Brand + Cluster Context Pills */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setMode("overview")}
          className="flex items-center gap-2.5 pr-2 cursor-pointer group"
        >
          <span className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 via-indigo-500 to-purple-500 text-white shadow-[0_0_20px_rgba(99,102,241,0.4)] transition-transform group-hover:scale-105">
            <Sparkles className="size-4.5 stroke-[2.2]" />
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-[16px] font-bold tracking-[0.1em] text-white">
              GITVORA
            </span>
            <span className="hidden xl:inline text-[12.5px] font-medium text-slate-400">
              운영 관제 OS
            </span>
          </div>
        </button>

        <div className="hidden md:flex items-center gap-2 rounded-full border border-white/[0.11] bg-slate-900/80 px-3.5 py-1.5 text-[13px]">
          <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
          <span className="font-semibold text-slate-100">서울 운영 클러스터</span>
          <span className="text-slate-400">GitLab 17.8.7 EE</span>
          <ChevronDown className="size-3.5 text-slate-400" />
        </div>

        <div className="hidden xl:flex items-center gap-2 rounded-full border border-white/[0.09] bg-slate-900/70 px-3.5 py-1.5 text-[13px] text-slate-300">
          <span>26년 11월 스프린트</span>
          <span className="text-slate-600">·</span>
          <span className="font-mono text-[12.5px] font-semibold text-sky-400">90일</span>
        </div>
      </div>

      {/* Right: Auto-Tour + Telemetry + Notification + Operator Profile */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={toggleTour}
          className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-all cursor-pointer ${
            tourPlaying
              ? "os-pill-active"
              : "border border-indigo-400/35 bg-indigo-500/15 text-indigo-200 hover:bg-indigo-500/25"
          }`}
        >
          {tourPlaying ? <Pause className="size-3.5" /> : <Play className="size-3.5 fill-current" />}
          <span>{tourPlaying ? "투어 중지" : "자동 투어"}</span>
        </button>

        <div className="hidden sm:flex items-center gap-2 rounded-full border border-white/[0.1] bg-slate-900/80 px-3.5 py-1.5 text-[13px] font-mono text-slate-200 tabular-nums">
          <Globe2 className="size-4 text-sky-400" />
          <span>CPU {avgCpu}%</span>
          <span className="text-slate-600">|</span>
          <span>노드 6대</span>
        </div>

        <button
          type="button"
          onClick={() => setMode("incidents")}
          aria-label="장애 알림 보기"
          className="relative flex size-9 items-center justify-center rounded-full border border-white/[0.1] bg-slate-900/85 text-slate-300 hover:border-amber-400/45 hover:text-white transition-colors cursor-pointer"
        >
          <Bell className="size-4" />
          {openIncidentsCount > 0 && (
            <span className="absolute right-2 top-2 size-2 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setDrawerTab("productivity")}
          className="hidden sm:flex items-center gap-2.5 rounded-full border border-white/[0.1] bg-slate-900/85 py-1 pl-1.5 pr-3.5 hover:border-sky-400/40 transition-colors cursor-pointer"
        >
          <span className="flex size-7 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-indigo-500 text-[12px] font-bold text-white">
            지훈
          </span>
          <div className="text-left leading-tight">
            <div className="text-[13px] font-semibold text-white">김지훈</div>
            <div className="text-[11px] text-slate-400">SRE 리드</div>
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
      className="pointer-events-auto inline-flex flex-wrap items-center gap-1.5 rounded-full os-glass-subtle p-1.5"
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
            className={`relative flex items-center gap-2 rounded-full px-4 py-2 text-[14px] font-semibold transition-all duration-200 cursor-pointer ${
              active
                ? "os-pill-active"
                : "text-slate-300 hover:bg-white/[0.08] hover:text-white"
            }`}
          >
            <Icon className={`size-4 ${active ? "text-slate-900" : tab.iconColor}`} />
            <span>{tab.label}</span>
            {hasAlert && !active && (
              <span className="ml-0.5 size-2 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
            )}
          </button>
        )
      })}
    </nav>
  )
}

export function LeftToolRail() {
  const { drawerTab, setDrawerTab, setMode } = useOpsOS()

  const tools: {
    id: Exclude<DrawerTab, null>
    label: string
    color: string
    icon: React.ComponentType<{ className?: string }>
  }[] = [
    { id: "productivity", label: "팀 생산성 · 4사분면", color: "text-sky-400", icon: Users },
    { id: "radar", label: "저활동 · 허수 · 번아웃", color: "text-amber-400", icon: ShieldAlert },
    { id: "dag", label: "파이프라인 DAG · 콘솔", color: "text-purple-400", icon: GitBranch },
    { id: "uptime", label: "90일 업타임 · 러너 제어", color: "text-teal-400", icon: Activity },
  ]

  return (
    <aside
      aria-label="심화 분석 툴바"
      className="pointer-events-auto flex flex-col items-center gap-2 rounded-2xl os-glass-subtle p-2"
    >
      <button
        type="button"
        onClick={() => {
          setDrawerTab(null)
          setMode("overview")
        }}
        title="3D 전체 관제 초기화"
        className={`flex size-10 items-center justify-center rounded-xl transition-all cursor-pointer ${
          drawerTab === null
            ? "bg-white/15 text-white border border-white/25"
            : "text-slate-400 hover:bg-white/[0.08] hover:text-white"
        }`}
      >
        <Box className="size-4.5" />
      </button>

      <div className="h-px w-6 bg-white/[0.1]" />

      {tools.map((item) => {
        const Icon = item.icon
        const active = drawerTab === item.id
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setDrawerTab(active ? null : item.id)}
            title={item.label}
            className={`group relative flex size-10 items-center justify-center rounded-xl transition-all cursor-pointer ${
              active
                ? "os-pill-active"
                : "text-slate-300 hover:bg-white/[0.08] hover:text-white"
            }`}
          >
            <Icon className={`size-4.5 ${active ? "text-slate-900" : item.color}`} />
            <span className="pointer-events-none absolute left-14 z-50 hidden whitespace-nowrap rounded-xl border border-white/15 bg-[#0f141e]/95 px-3 py-1.5 text-[13px] font-medium text-white shadow-2xl group-hover:block">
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
    <div className="pointer-events-auto flex flex-wrap items-center gap-2.5">
      {/* 3D 보기 / 자동 회전 / 2D 평면도 */}
      <div className="flex items-center gap-1 rounded-full os-glass-subtle p-1.5 text-[13px] font-semibold">
        <button
          type="button"
          onClick={() => setViewDim("3d")}
          className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition-all cursor-pointer ${
            viewDim === "3d"
              ? "bg-sky-500/20 text-sky-300 border border-sky-400/40"
              : "text-slate-400 hover:text-white"
          }`}
        >
          <Box className="size-4" />
          <span>3D 보기</span>
        </button>

        <button
          type="button"
          onClick={() => setOrbitEnabled(!orbitEnabled)}
          className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition-all cursor-pointer ${
            orbitEnabled && viewDim === "3d"
              ? "bg-white/[0.1] text-white"
              : "text-slate-400 hover:text-white"
          }`}
        >
          <Rotate3d className="size-4 text-indigo-400" />
          <span>자동 회전</span>
        </button>

        <button
          type="button"
          onClick={() => setViewDim("2d")}
          className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition-all cursor-pointer ${
            viewDim === "2d"
              ? "bg-purple-500/20 text-purple-300 border border-purple-400/40"
              : "text-slate-400 hover:text-white"
          }`}
        >
          <MapIcon className="size-4" />
          <span>2D 평면도</span>
        </button>
      </div>

      {/* 실시간 클러스터 상태 요약 */}
      <div className="flex items-center gap-2 rounded-full os-glass-subtle px-4 py-2 text-[13px] font-medium text-slate-300 tabular-nums">
        <span className="relative flex size-2.5">
          <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
          <span className="relative inline-flex size-2.5 rounded-full bg-emerald-400" />
        </span>
        <span className="font-bold text-white">실시간</span>
        <span className="text-slate-600">·</span>
        <span>노드 6대</span>
        <span className="text-slate-600">·</span>
        <span>러너 {onlineRunners}대</span>
        <span className="hidden sm:inline text-slate-600">·</span>
        <span className="hidden sm:inline font-mono text-sky-300">4.1 TB</span>
      </div>
    </div>
  )
}
