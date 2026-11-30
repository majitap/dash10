import React from "react"
import { motion } from "framer-motion"
import {
  Activity,
  BarChart3,
  Bell,
  Box,
  ChevronDown,
  FileCheck2,
  GitBranch,
  Layers,
  Map as MapIcon,
  Pause,
  Play,
  Rotate3d,
  Server,
  ShieldAlert,
  Users,
} from "lucide-react"
import { DrawerTab, OSMode } from "../data/opsData"
import { useOpsOS } from "../store/OpsOSContext"

// Clean architectural geometric cluster emblem (zero AI sparkle clichés!)
function ClusterBrandMark() {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="size-8 shrink-0"
    >
      <rect width="28" height="28" rx="8" fill="#182032" stroke="rgba(255,255,255,0.16)" />
      <path d="M14 5.5L21.5 9.8V18.2L14 22.5L6.5 18.2V9.8L14 5.5Z" fill="rgba(56,189,248,0.14)" stroke="#38BDF8" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M14 5.5V14M14 14L21.5 9.8M14 14L6.5 9.8" stroke="#E2E8F0" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="14" cy="14" r="2.2" fill="#38BDF8" />
    </svg>
  )
}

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
    <header className="relative z-30 flex h-[64px] shrink-0 items-center justify-between border-b border-white/[0.1] bg-[#0d111a]/92 px-5 backdrop-blur-xl">
      {/* Left: Architectural Brand + Cluster Context Pills */}
      <div className="flex items-center gap-3 min-w-0">
        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setMode("overview")}
          className="flex items-center gap-2.5 pr-2 cursor-pointer"
        >
          <ClusterBrandMark />
          <div className="flex items-baseline gap-2">
            <span className="text-[17px] font-extrabold tracking-[-0.02em] text-white">
              깃랩 관제
            </span>
            <span className="hidden xl:inline text-[13px] font-semibold text-slate-400">
              클러스터 운영센터
            </span>
          </div>
        </motion.button>

        <div className="hidden md:flex items-center gap-2 rounded-full border border-white/[0.12] bg-slate-900/85 px-4 py-1.5 text-[13.5px] transition-colors hover:border-white/25">
          <span className="size-2 rounded-full bg-emerald-400" />
          <span className="font-bold text-white">서울 운영 클러스터</span>
          <span className="text-slate-300">17.8.7</span>
          <ChevronDown className="size-3.5 text-slate-400" />
        </div>

        <div className="hidden xl:flex items-center gap-2 rounded-full border border-white/[0.1] bg-slate-900/75 px-3.5 py-1.5 text-[13.5px] text-slate-200">
          <span>26년 11월 스프린트</span>
          <span className="text-slate-600">·</span>
          <span className="font-bold text-sky-300">최근 90일</span>
        </div>
      </div>

      {/* Right: Auto-Tour + Telemetry + Notification + Operator Profile */}
      <div className="flex items-center gap-2.5">
        <motion.button
          type="button"
          whileHover={{ y: -1.5, scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={toggleTour}
          className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-[13.5px] font-bold transition-colors cursor-pointer ${
            tourPlaying
              ? "os-pill-active"
              : "border border-sky-400/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25 hover:border-sky-300/60"
          }`}
        >
          {tourPlaying ? <Pause className="size-3.5" /> : <Play className="size-3.5 fill-current" />}
          <span>{tourPlaying ? "투어 중지" : "자동 투어"}</span>
        </motion.button>

        <div className="hidden sm:flex items-center gap-2 rounded-full border border-white/[0.1] bg-slate-900/85 px-3.5 py-1.5 text-[13.5px] font-semibold text-slate-100 tabular-nums">
          <Server className="size-4 text-sky-400" strokeWidth={1.8} />
          <span>평균 CPU {avgCpu}%</span>
          <span className="text-slate-600">|</span>
          <span>노드 6대</span>
        </div>

        <motion.button
          type="button"
          whileHover={{ y: -1.5, scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => setMode("incidents")}
          aria-label="장애 알림 보기"
          className="relative flex size-9.5 items-center justify-center rounded-full border border-white/[0.12] bg-slate-900/85 text-slate-200 hover:border-amber-400/50 hover:text-white transition-colors cursor-pointer"
        >
          <Bell className="size-4.5" strokeWidth={1.8} />
          {openIncidentsCount > 0 && (
            <span className="absolute right-2 top-2 size-2 rounded-full bg-amber-400" />
          )}
        </motion.button>

        <motion.button
          type="button"
          whileHover={{ y: -1.5 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setDrawerTab("productivity")}
          className="hidden sm:flex items-center gap-2.5 rounded-full border border-white/[0.12] bg-slate-900/85 py-1 pl-1.5 pr-4 hover:border-sky-400/45 transition-colors cursor-pointer"
        >
          <span className="flex size-7.5 items-center justify-center rounded-full bg-slate-700 text-[12px] font-extrabold text-white">
            지훈
          </span>
          <div className="text-left leading-tight">
            <div className="text-[13.5px] font-bold text-white">김지훈</div>
            <div className="text-[11.5px] text-slate-300">운영 리드</div>
          </div>
        </motion.button>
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
          <motion.button
            key={tab.id}
            type="button"
            whileHover={{ y: -1.5, scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
            onClick={() => setMode(tab.id)}
            className={`relative flex items-center gap-2 rounded-full px-4 py-2 text-[14.5px] font-bold transition-colors cursor-pointer ${
              active
                ? "os-pill-active"
                : "text-slate-200 hover:bg-white/[0.1] hover:text-white"
            }`}
          >
            <Icon className={`size-4 ${active ? "text-slate-900" : tab.iconColor}`} />
            <span>{tab.label}</span>
            {hasAlert && !active && (
              <span className="ml-0.5 size-2 rounded-full bg-amber-400" />
            )}
          </motion.button>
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
    { id: "dag", label: "파이프라인 상세 · 로그", color: "text-purple-400", icon: GitBranch },
    { id: "uptime", label: "90일 업타임 · 러너 제어", color: "text-teal-400", icon: Activity },
  ]

  return (
    <aside
      aria-label="심화 분석 툴바"
      className="pointer-events-auto flex flex-col items-center gap-2 rounded-2xl os-glass-subtle p-2"
    >
      <motion.button
        type="button"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => {
          setDrawerTab(null)
          setMode("overview")
        }}
        title="3D 전체 관제 초기화"
        className={`flex size-10.5 items-center justify-center rounded-xl transition-colors cursor-pointer ${
          drawerTab === null
            ? "bg-white/15 text-white border border-white/25"
            : "text-slate-300 hover:bg-white/[0.1] hover:text-white"
        }`}
      >
        <Box className="size-4.5" />
      </motion.button>

      <div className="h-px w-6 bg-white/[0.12]" />

      {tools.map((item) => {
        const Icon = item.icon
        const active = drawerTab === item.id
        return (
          <motion.button
            key={item.id}
            type="button"
            whileHover={{ scale: 1.12, x: 2 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
            onClick={() => setDrawerTab(active ? null : item.id)}
            title={item.label}
            className={`group relative flex size-10.5 items-center justify-center rounded-xl transition-colors cursor-pointer ${
              active
                ? "os-pill-active"
                : "text-slate-200 hover:bg-white/[0.1] hover:text-white"
            }`}
          >
            <Icon className={`size-4.5 ${active ? "text-slate-900" : item.color}`} />
            <span className="pointer-events-none absolute left-14 z-50 translate-x-1 opacity-0 transition-all duration-150 group-hover:translate-x-0 group-hover:opacity-100 whitespace-nowrap rounded-xl border border-white/20 bg-[#101624]/96 px-3.5 py-2 text-[13.5px] font-bold text-white shadow-2xl">
              {item.label}
            </span>
          </motion.button>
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
      <div className="flex items-center gap-1 rounded-full os-glass-subtle p-1.5 text-[13.5px] font-bold">
        <motion.button
          type="button"
          whileHover={{ y: -1, scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => setViewDim("3d")}
          className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition-colors cursor-pointer ${
            viewDim === "3d"
              ? "bg-sky-500/20 text-sky-200 border border-sky-400/45"
              : "text-slate-300 hover:bg-white/[0.08] hover:text-white"
          }`}
        >
          <Box className="size-4" />
          <span>3D 보기</span>
        </motion.button>

        <motion.button
          type="button"
          whileHover={{ y: -1, scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => setOrbitEnabled(!orbitEnabled)}
          className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition-colors cursor-pointer ${
            orbitEnabled && viewDim === "3d"
              ? "bg-white/[0.12] text-white"
              : "text-slate-300 hover:bg-white/[0.08] hover:text-white"
          }`}
        >
          <Rotate3d className="size-4 text-indigo-400" />
          <span>자동 회전</span>
        </motion.button>

        <motion.button
          type="button"
          whileHover={{ y: -1, scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => setViewDim("2d")}
          className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition-colors cursor-pointer ${
            viewDim === "2d"
              ? "bg-purple-500/20 text-purple-200 border border-purple-400/45"
              : "text-slate-300 hover:bg-white/[0.08] hover:text-white"
          }`}
        >
          <MapIcon className="size-4" />
          <span>2D 평면도</span>
        </motion.button>
      </div>

      {/* 실시간 클러스터 상태 요약 */}
      <div className="flex items-center gap-2 rounded-full os-glass-subtle px-4 py-2 text-[13.5px] font-semibold text-slate-200 tabular-nums">
        <span className="relative flex size-2.5">
          <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
          <span className="relative inline-flex size-2.5 rounded-full bg-emerald-400" />
        </span>
        <span className="font-bold text-white">실시간</span>
        <span className="text-slate-500">·</span>
        <span>노드 6대</span>
        <span className="text-slate-500">·</span>
        <span>러너 {onlineRunners}대</span>
        <span className="hidden sm:inline text-slate-500">·</span>
        <span className="hidden sm:inline font-bold text-sky-300">저장소 4.1 TB</span>
      </div>
    </div>
  )
}
