import React from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  GitBranch,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react"
import { AnimatedNumber } from "./AnimatedNumber"
import { useOpsOS } from "../store/OpsOSContext"

// Live thermal mini-heatmap echoing Arvora's Field 04 Soy preview (00:05–00:07)!
function NodeThermalPreview({ healProgress }: { healProgress: number }) {
  const cells = 36 // 9x4
  return (
    <div className="relative overflow-hidden rounded-xl border border-[#5eff9c]/[0.12] bg-[#07100a] p-2.5">
      <div className="grid grid-cols-9 gap-1">
        {Array.from({ length: cells }, (_, i) => {
          const col = i % 9
          const row = Math.floor(i / 9)
          const normX = col / 8
          const isHealed = healProgress > 0 && normX <= healProgress * 1.15
          const isEdge = healProgress > 0.02 && healProgress < 0.98 && Math.abs(normX - healProgress) < 0.14
          const isHotSpot = (col >= 2 && col <= 6 && row >= 1 && row <= 2) || (col === 4 && row === 0)

          let bg = "bg-[#155a30]"
          if (isEdge) {
            bg = "bg-[#9dffbe] shadow-[0_0_10px_#4dff90]"
          } else if (isHealed) {
            bg = isHotSpot ? "bg-[#3ef280]" : "bg-[#22b55b]"
          } else if (isHotSpot) {
            bg = "bg-[#facc15] shadow-[0_0_8px_rgba(250,204,21,0.55)]"
          } else if (col >= 1 && col <= 7) {
            bg = "bg-[#a18218]"
          }

          return (
            <div
              key={i}
              className={`h-3 rounded-[3px] transition-all duration-300 ${bg}`}
            />
          )
        })}
      </div>
      {/* Sweeping scanner line during healing */}
      {healProgress > 0 && healProgress < 1 && (
        <div
          style={{ left: `${Math.min(96, healProgress * 100)}%` }}
          className="pointer-events-none absolute inset-y-0 w-1 bg-gradient-to-b from-transparent via-[#7dffad] to-transparent shadow-[0_0_14px_#3ef280]"
        />
      )}
    </div>
  )
}

export function RightHudPanel() {
  const {
    mode,
    setMode,
    sectors,
    selectedSectorId,
    setSelectedSectorId,
    healingPhase,
    healProgress,
    startAutoHealing,
    resetIncident,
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
    setDrawerTab,
  } = useOpsOS()

  const activeSector = sectors.find((s) => s.id === selectedSectorId) ?? sectors[3]
  const node4 = sectors.find((s) => s.id === "sec-04") ?? sectors[3]
  const activePipe = pipelines.find((p) => p.id === activePipelineId) ?? pipelines[0]
  const activeReq = govRequests[0]

  return (
    <aside className="pointer-events-auto flex w-full sm:w-[356px] max-h-full flex-col gap-3 overflow-y-auto os-scroll pr-0.5">
      {/* 1. PERSISTENT TOP KPI CARD (Exact Arvora `Season 26/27` 2x2 structure!) */}
      <div className="os-glass rounded-[22px] p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <div className="text-[14px] font-semibold text-[#eff8f2]">Cluster 26/11</div>
            <div className="text-[11px] text-[#759682]">prod-seoul-ha · 실시간 텔레메트리</div>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              openIncidentsCount === 0
                ? "bg-[#3ef280]/15 text-[#4dff90] border border-[#3ef280]/30"
                : "bg-[#facc15]/15 text-[#facc15] border border-[#facc15]/30"
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${
                openIncidentsCount === 0 ? "bg-[#3ef280]" : "bg-[#facc15]"
              }`}
            />
            {openIncidentsCount === 0 ? "On track" : "S1 Watch"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {/* KPI 1: Availability */}
          <div className="rounded-2xl border border-white/[0.06] bg-[#0a130e]/85 p-3">
            <div className="flex items-center justify-between text-[11px] text-[#7ea18b]">
              <span>Service SLA</span>
              <span className="font-mono text-[10.5px] font-semibold text-[#3ef280]">
                +{healProgress > 0.5 ? "0.07%" : "0.02%"}
              </span>
            </div>
            <div className="mt-1 font-mono text-[22px] font-bold tracking-tight text-[#f2fbf5]">
              <AnimatedNumber value={availabilityPct} decimals={2} suffix="%" />
            </div>
          </div>

          {/* KPI 2: Daily Pipelines */}
          <div className="rounded-2xl border border-white/[0.06] bg-[#0a130e]/85 p-3">
            <div className="flex items-center justify-between text-[11px] text-[#7ea18b]">
              <span>Runs / 24h</span>
              <span className="font-mono text-[10.5px] text-[#8db19a]">runs</span>
            </div>
            <div className="mt-1 font-mono text-[22px] font-bold tracking-tight text-[#f2fbf5]">
              <AnimatedNumber value={dailyPipelines} formatComma />
            </div>
          </div>

          {/* KPI 3: Throughput Index */}
          <div className="rounded-2xl border border-white/[0.06] bg-[#0a130e]/85 p-3">
            <div className="flex items-center justify-between text-[11px] text-[#7ea18b]">
              <span>Cluster Index</span>
              <span className="font-mono text-[10.5px] text-[#3ef280]">idx/node</span>
            </div>
            <div className="mt-1 flex items-baseline gap-1 font-mono text-[21px] font-bold tracking-tight text-[#f2fbf5]">
              <AnimatedNumber value={avgThroughput} decimals={2} />
              <span className="text-[11px] font-normal text-[#6f917c]">score</span>
            </div>
          </div>

          {/* KPI 4: Runner Utilization */}
          <div className="rounded-2xl border border-white/[0.06] bg-[#0a130e]/85 p-3">
            <div className="flex items-center justify-between text-[11px] text-[#7ea18b]">
              <span>Runner Util</span>
              <span className="font-mono text-[10.5px] text-[#8db19a]">slots</span>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <div className="font-mono text-[21px] font-bold tracking-tight text-[#f2fbf5]">
                <AnimatedNumber value={runnerUtilPct} suffix="%" />
              </div>
              <div className="h-1.5 w-12 overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#22c55e] to-[#4dff90] transition-all duration-500"
                  style={{ width: `${runnerUtilPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. DYNAMIC CONTEXTUAL CARD (Smooth Framer Motion transitions per Arvora Mode!) */}
      <AnimatePresence mode="wait">
        {mode === "overview" && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.985 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="os-glass rounded-[22px] p-4"
          >
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="text-[13.5px] font-semibold text-[#eff8f2]">
                  {activeSector.zoneLabel}
                </div>
                <div className="text-[11px] text-[#769883]">
                  {activeSector.name} · {activeSector.role}
                </div>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-semibold ${
                  activeSector.status === "warning"
                    ? "bg-[#facc15]/15 text-[#facc15]"
                    : "bg-[#3ef280]/15 text-[#4dff90]"
                }`}
              >
                {activeSector.status === "warning" ? "S1 지연" : "정상"}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-white/[0.06] bg-[#0a130e]/80 py-2.5">
                <div className="text-[10.5px] text-[#789b85]">CPU</div>
                <div className="mt-0.5 font-mono text-[16px] font-bold text-[#f0faf3]">
                  <AnimatedNumber value={activeSector.cpuPct} suffix="%" />
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-[#0a130e]/80 py-2.5">
                <div className="text-[10.5px] text-[#789b85]">RAM</div>
                <div className="mt-0.5 font-mono text-[16px] font-bold text-[#f0faf3]">
                  <AnimatedNumber value={activeSector.memPct} suffix="%" />
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-[#0a130e]/80 py-2.5">
                <div className="text-[10.5px] text-[#789b85]">Health</div>
                <div
                  className={`mt-0.5 font-mono text-[16px] font-bold ${
                    activeSector.healthIndex < 0.75 ? "text-[#facc15]" : "text-[#4dff90]"
                  }`}
                >
                  <AnimatedNumber value={activeSector.healthIndex} decimals={2} />
                </div>
              </div>
            </div>

            {/* Quick mode action pills */}
            <div className="mt-3.5 space-y-2">
              {openIncidentsCount > 0 && (
                <button
                  type="button"
                  onClick={() => setMode("incidents")}
                  className="flex w-full items-center justify-between rounded-xl border border-[#facc15]/30 bg-[#facc15]/[0.09] px-3.5 py-2.5 text-left transition-colors hover:bg-[#facc15]/[0.15] cursor-pointer"
                >
                  <div>
                    <div className="text-[12px] font-semibold text-[#fde047]">
                      gitaly-02 I/O 지연 감지됨
                    </div>
                    <div className="text-[10.5px] text-[#c7b870]">
                      클릭해 3D 드론 정밀 스캔 & 자가 복구 실행
                    </div>
                  </div>
                  <ArrowUpRight className="size-4 text-[#facc15]" />
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDrawerTab("productivity")}
                  className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0d1711] px-3 py-2 text-[11.5px] font-medium text-[#cfe7d8] hover:border-[#3ef280]/40 hover:text-white transition-colors cursor-pointer"
                >
                  <span>팀 생산성 분석</span>
                  <ArrowUpRight className="size-3.5 text-[#3ef280]" />
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab("uptime")}
                  className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0d1711] px-3 py-2 text-[11.5px] font-medium text-[#cfe7d8] hover:border-[#3ef280]/40 hover:text-white transition-colors cursor-pointer"
                >
                  <span>러너 · 90일 업타임</span>
                  <ArrowUpRight className="size-3.5 text-[#3ef280]" />
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {mode === "resources" && (
          <motion.div
            key="resources"
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.985 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="os-glass rounded-[22px] p-4"
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <div className="text-[13.5px] font-semibold text-[#eff8f2]">Load by Node</div>
                <div className="text-[11px] text-[#769883]">
                  3D 홀로그램 기둥 높이 = 노드 처리 효율 지수
                </div>
              </div>
              <Cpu className="size-4 text-[#3ef280]" />
            </div>

            <div className="space-y-2.5">
              {sectors.map((sec) => {
                const isWarn = sec.status === "warning"
                const isSelected = sec.id === selectedSectorId
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setSelectedSectorId(sec.id)}
                    className={`w-full rounded-xl p-2 text-left transition-colors cursor-pointer ${
                      isSelected ? "bg-white/[0.06]" : "hover:bg-white/[0.03]"
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between text-[11.5px]">
                      <span className="font-medium text-[#d8ece0]">
                        {sec.code}{" "}
                        <span className="text-[#72937f] font-normal">· {sec.name}</span>
                      </span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          isWarn ? "text-[#facc15]" : "text-[#4dff90]"
                        }`}
                      >
                        {sec.cpuPct}% CPU
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.07]">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isWarn
                            ? "bg-gradient-to-r from-[#eab308] to-[#fde047]"
                            : "bg-gradient-to-r from-[#18a852] to-[#4dff90]"
                        }`}
                        style={{ width: `${sec.cpuPct}%` }}
                      />
                    </div>
                  </button>
                )
              })}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-white/[0.07] pt-2.5 text-[11px] text-[#7ea18b]">
              <span>최고 효율 노드: Node 01 (4.3 idx)</span>
              <button
                type="button"
                onClick={() => setDrawerTab("uptime")}
                className="font-semibold text-[#4dff90] hover:underline cursor-pointer"
              >
                러너 제어 →
              </button>
            </div>
          </motion.div>
        )}

        {mode === "incidents" && (
          <motion.div
            key="incidents"
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.985 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="os-glass rounded-[22px] p-4"
          >
            {/* Header mirroring `Field 04 · Soy` + `Water stress` badge (00:05–00:07)! */}
            <div className="mb-3 flex items-center justify-between">
              <div>
                <div className="text-[14px] font-semibold text-[#eff8f2]">
                  {node4.zoneLabel}
                </div>
                <div className="text-[11px] text-[#769883]">Git RPC Shard · Pack-Objects I/O</div>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${
                  healingPhase === "healed"
                    ? "bg-[#3ef280]/15 text-[#4dff90] border border-[#3ef280]/30"
                    : "bg-[#facc15]/15 text-[#facc15] border border-[#facc15]/30"
                }`}
              >
                <span
                  className={`size-1.5 rounded-full ${
                    healingPhase === "healed" ? "bg-[#3ef280]" : "bg-[#facc15]"
                  }`}
                />
                {healingPhase === "healed"
                  ? "Optimal"
                  : healingPhase === "healing"
                  ? "Healing..."
                  : "I/O Stress"}
              </span>
            </div>

            {/* Live Thermal Heatmap Preview matching Arvora! */}
            <NodeThermalPreview healProgress={healProgress} />

            {/* 3 Metrics Row matching Arvora's Soil moisture / Stressed area / NDVI */}
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-white/[0.06] bg-[#0a130e]/85 py-2.5">
                <div className="text-[10.5px] text-[#789b85]">I/O Wait</div>
                <div className="mt-0.5 font-mono text-[17px] font-bold text-[#f2fbf5]">
                  <AnimatedNumber value={node4.ioWaitPct} suffix="%" />
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-[#0a130e]/85 py-2.5">
                <div className="text-[10.5px] text-[#789b85]">Error Area</div>
                <div
                  className={`mt-0.5 font-mono text-[17px] font-bold ${
                    node4.errorRatePct > 2 ? "text-[#facc15]" : "text-[#4dff90]"
                  }`}
                >
                  <AnimatedNumber value={node4.errorRatePct} decimals={1} suffix="%" />
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-[#0a130e]/85 py-2.5">
                <div className="text-[10.5px] text-[#789b85]">Health</div>
                <div
                  className={`mt-0.5 font-mono text-[17px] font-bold ${
                    node4.healthIndex < 0.78 ? "text-[#facc15]" : "text-[#4dff90]"
                  }`}
                >
                  <AnimatedNumber value={node4.healthIndex} decimals={2} />
                </div>
              </div>
            </div>

            {/* Primary Glowing CTA matching `Start Irrigation` (00:05–00:07)! */}
            <div className="mt-3.5 flex gap-2">
              {healingPhase !== "healed" ? (
                <button
                  type="button"
                  onClick={startAutoHealing}
                  disabled={healingPhase === "healing"}
                  className="os-cta-emerald flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-[12.5px] font-bold transition-all cursor-pointer disabled:opacity-80"
                >
                  <Zap className="size-4 fill-current" />
                  <span>
                    {healingPhase === "healing"
                      ? `자가 복구 진행 중 (${Math.round(healProgress * 100)}%)`
                      : "자가 복구 시작 (Auto-Heal)"}
                  </span>
                </button>
              ) : (
                <>
                  <div className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#3ef280]/35 bg-[#3ef280]/15 py-2.5 text-[12.5px] font-semibold text-[#5eff9a]">
                    <CheckCircle2 className="size-4" />
                    <span>복구 완료 · 정상 가동</span>
                  </div>
                  <button
                    type="button"
                    onClick={resetIncident}
                    title="장애 복구 애니메이션 다시 보기"
                    className="flex items-center justify-center rounded-xl border border-white/[0.1] bg-[#0f1b14] px-3 text-[#9ab8a6] hover:border-[#facc15]/40 hover:text-[#facc15] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="size-4" />
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}

        {mode === "pipelines" && (
          <motion.div
            key="pipelines"
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.985 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="os-glass rounded-[22px] p-4"
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <div className="text-[14px] font-semibold text-[#eff8f2]">CI/CD Logistics</div>
                <div className="text-[11px] text-[#769883]">실시간 3D 파이프라인 셔틀 트래킹</div>
              </div>
              <button
                type="button"
                onClick={triggerPipeline}
                className="flex items-center gap-1 rounded-full bg-[#3ef280]/15 border border-[#3ef280]/35 px-2.5 py-1 text-[11px] font-semibold text-[#4dff90] hover:bg-[#3ef280]/25 transition-colors cursor-pointer"
              >
                <Play className="size-3 fill-current" />
                <span>실행</span>
              </button>
            </div>

            {/* Active Shuttle Card mirroring `TRK-03 · 32 t soy` in 00:08–00:09! */}
            <div className="rounded-2xl border border-[#3ef280]/25 bg-[#0a150f]/90 p-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-mono text-[12.5px] font-bold text-[#eefaf2]">
                    {activePipe.id} · {activePipe.project}
                  </div>
                  <div className="text-[10.5px] text-[#7ca08a]">
                    {activePipe.runner} · {activePipe.branch}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-[16px] font-bold text-[#4dff90] tabular-nums">
                    {activePipe.status === "running"
                      ? `${activePipe.etaMin} min`
                      : activePipe.durationLabel}
                  </div>
                  <div className="text-[10px] text-[#6d917c]">
                    {activePipe.status === "running" ? "ETA to Prod" : activePipe.status}
                  </div>
                </div>
              </div>

              {/* Luminous emerald conduit route slider */}
              <div className="mt-3">
                <div className="relative h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      activePipe.status === "failed"
                        ? "bg-gradient-to-r from-[#ef4444] to-[#facc15]"
                        : "bg-gradient-to-r from-[#1bc960] via-[#3ef280] to-[#9effbe]"
                    }`}
                    style={{ width: `${activePipe.progressPct}%` }}
                  />
                </div>
                <div className="mt-1.5 flex justify-between font-mono text-[10px] text-[#6d917c]">
                  <span>Build</span>
                  <span>Test</span>
                  <span>Security</span>
                  <span className="text-[#4dff90]">Prod</span>
                </div>
              </div>
            </div>

            {/* Pipeline Queue List */}
            <div className="mt-3 space-y-1.5">
              {pipelines.slice(0, 3).map((p) => (
                <div
                  key={p.id}
                  onClick={() => setActivePipelineId(p.id)}
                  className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-[11.5px] transition-colors cursor-pointer ${
                    p.id === activePipe.id ? "bg-white/[0.07]" : "hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-mono font-semibold text-[#e4f5ea]">
                      <span
                        className={`size-1.5 rounded-full ${
                          p.status === "failed"
                            ? "bg-[#facc15]"
                            : p.status === "running"
                            ? "bg-[#3ef280]"
                            : "bg-[#22c55e]"
                        }`}
                      />
                      <span>{p.id}</span>
                      <span className="truncate font-sans font-normal text-[#80a38d]">
                        {p.project}
                      </span>
                    </div>
                  </div>
                  {p.status === "failed" ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        retryPipeline(p.id)
                      }}
                      className="flex items-center gap-1 rounded-lg bg-[#facc15]/15 px-2 py-1 text-[10.5px] font-semibold text-[#fde047] hover:bg-[#facc15]/25 cursor-pointer"
                    >
                      <RefreshCw className="size-3" />
                      <span>재시도</span>
                    </button>
                  ) : (
                    <span className="font-mono text-[11px] text-[#7ea18b] tabular-nums">
                      {p.progressPct}%
                    </span>
                  )}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setDrawerTab("dag")}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/[0.09] bg-[#0c1711] py-2 text-[11.5px] font-semibold text-[#c8e7d4] hover:border-[#3ef280]/40 hover:text-white transition-colors cursor-pointer"
            >
              <GitBranch className="size-3.5 text-[#3ef280]" />
              <span>DAG 스테이지 & 콘솔 로그 열기</span>
            </button>
          </motion.div>
        )}

        {mode === "governance" && (
          <motion.div
            key="governance"
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.985 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="os-glass rounded-[22px] p-4"
          >
            {/* Mirrors Arvora `Sales contract` card + Digital Signature Pad (00:10)! */}
            <div className="mb-3 flex items-center justify-between">
              <div>
                <div className="text-[14px] font-semibold text-[#eff8f2]">Release Contract</div>
                <div className="text-[11px] text-[#769883]">2인 권한 결재 & 배포 승인 게이트</div>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                  activeReq.status === "approved"
                    ? "bg-[#3ef280]/15 text-[#4dff90] border border-[#3ef280]/30"
                    : "bg-[#facc15]/15 text-[#facc15] border border-[#facc15]/30"
                }`}
              >
                {activeReq.status === "approved" ? "Signed" : "Pending"}
              </span>
            </div>

            <div className="rounded-2xl border border-white/[0.07] bg-[#09120d]/90 p-3.5">
              <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#3ef280]">
                {activeReq.code} · {activeReq.team}
              </div>
              <div className="mt-0.5 text-[13.5px] font-bold text-[#f2fbf5]">
                {activeReq.title}
              </div>

              <div className="mt-2.5 space-y-1.5 border-t border-white/[0.06] pt-2.5 text-[11.5px]">
                {activeReq.summaryLines.map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-2">
                    <span className="text-[#779884]">{row.label}</span>
                    <span className="font-medium text-[#dceddf] text-right">{row.value}</span>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex items-baseline justify-between border-t border-white/[0.08] pt-2.5">
                <span className="text-[11px] text-[#7c9e89]">목표 가용성</span>
                <span className="font-mono text-[18px] font-bold text-[#4dff90]">
                  {activeReq.impactValue}
                </span>
              </div>

              {/* Animated Digital Signature Pad (exact Arvora 00:10 signature stroke!) */}
              <div className="mt-3 rounded-xl border border-dashed border-[#3ef280]/25 bg-[#050a07] px-3 py-2">
                <div className="flex items-center justify-between text-[10px] text-[#6a8c77]">
                  <span>SRE Lead 전자서명</span>
                  <span>
                    {activeReq.status === "approved" ? activeReq.signedAt : "서명 대기 중"}
                  </span>
                </div>
                <div className="mt-1 flex h-11 items-center justify-center">
                  {activeReq.status === "approved" ? (
                    <svg viewBox="0 0 220 48" className="h-10 w-full">
                      <motion.path
                        d="M 18 32 C 32 8, 44 8, 48 30 C 52 40, 64 14, 76 22 C 88 30, 96 14, 110 24 C 122 33, 134 10, 148 22 C 160 32, 178 24, 202 20"
                        fill="none"
                        stroke="#4dff90"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.7, ease: "easeOut" }}
                      />
                    </svg>
                  ) : (
                    <span className="text-[11px] italic text-[#4d6e5a]">
                      아래 버튼을 눌러 전자서명을 완료하세요
                    </span>
                  )}
                </div>
              </div>

              {activeReq.status === "pending" ? (
                <button
                  type="button"
                  onClick={() => approveGovRequest(activeReq.id)}
                  className="os-cta-emerald mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-[12.5px] font-bold transition-all cursor-pointer"
                >
                  <ShieldCheck className="size-4" />
                  <span>전자서명 및 배포 승인</span>
                </button>
              ) : (
                <div className="mt-3 flex items-center justify-center gap-1.5 rounded-xl bg-[#3ef280]/15 py-2 text-[12px] font-semibold text-[#5eff9a]">
                  <CheckCircle2 className="size-4" />
                  <span>승인 완료 · {activeReq.signedBy}</span>
                </div>
              )}
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDrawerTab("productivity")}
                className="flex items-center justify-center gap-1 rounded-xl border border-white/[0.08] bg-[#0c1711] py-2 text-[11px] font-semibold text-[#cbe8d6] hover:border-[#3ef280]/40 cursor-pointer"
              >
                <Activity className="size-3.5 text-[#3ef280]" />
                <span>팀 기여 4사분면</span>
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab("radar")}
                className="flex items-center justify-center gap-1 rounded-xl border border-white/[0.08] bg-[#0c1711] py-2 text-[11px] font-semibold text-[#cbe8d6] hover:border-[#facc15]/40 cursor-pointer"
              >
                <Sparkles className="size-3.5 text-[#facc15]" />
                <span>저활동·번아웃</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </aside>
  )
}
