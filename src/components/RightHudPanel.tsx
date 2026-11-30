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

// Live thermal heatmap preview (Amber/Coral stress -> Calm Emerald healed wave)
function NodeThermalPreview({ healProgress }: { healProgress: number }) {
  const cells = 36
  return (
    <div className="relative overflow-hidden rounded-xl border border-white/[0.1] bg-[#0c1018] p-2.5">
      <div className="grid grid-cols-9 gap-1.5">
        {Array.from({ length: cells }, (_, i) => {
          const col = i % 9
          const row = Math.floor(i / 9)
          const normX = col / 8
          const isHealed = healProgress > 0 && normX <= healProgress * 1.15
          const isEdge = healProgress > 0.02 && healProgress < 0.98 && Math.abs(normX - healProgress) < 0.14
          const isHotSpot = (col >= 2 && col <= 6 && row >= 1 && row <= 2) || (col === 4 && row === 0)

          let bg = "bg-slate-800"
          if (isEdge) {
            bg = "bg-sky-300 shadow-[0_0_12px_#38bdf8]"
          } else if (isHealed) {
            bg = isHotSpot ? "bg-emerald-400" : "bg-teal-500/80"
          } else if (isHotSpot) {
            bg = "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.55)]"
          } else if (col >= 1 && col <= 7) {
            bg = "bg-orange-500/65"
          }

          return <div key={i} className={`h-3.5 rounded-[4px] transition-all duration-300 ${bg}`} />
        })}
      </div>
      {healProgress > 0 && healProgress < 1 && (
        <div
          style={{ left: `${Math.min(96, healProgress * 100)}%` }}
          className="pointer-events-none absolute inset-y-0 w-1 bg-gradient-to-b from-transparent via-sky-300 to-transparent shadow-[0_0_14px_#38bdf8]"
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
    <aside className="pointer-events-auto flex w-full sm:w-[396px] max-h-full flex-col gap-3.5 overflow-y-auto os-scroll pr-0.5">
      {/* 1. PERSISTENT TOP KPI CARD (클러스터 현황) */}
      <div className="os-glass rounded-[24px] p-4.5">
        <div className="mb-3.5 flex items-center justify-between">
          <div>
            <div className="text-[16.5px] font-bold text-white">클러스터 현황</div>
            <div className="text-[12.5px] text-slate-400">서울 운영 HA · 실시간 텔레메트리</div>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ${
              openIncidentsCount === 0
                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-400/35"
                : "bg-amber-500/15 text-amber-300 border border-amber-400/35"
            }`}
          >
            <span
              className={`size-2 rounded-full ${
                openIncidentsCount === 0 ? "bg-emerald-400" : "bg-amber-400"
              }`}
            />
            {openIncidentsCount === 0 ? "정상 가동" : "S1 주의"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {/* KPI 1: 서비스 가용성 (Sky Blue accent) */}
          <div className="rounded-2xl border border-white/[0.08] bg-slate-900/75 p-3.5">
            <div className="flex items-center justify-between text-[12.5px] text-slate-400">
              <span>서비스 가용성</span>
              <span className="font-mono text-[11.5px] font-semibold text-emerald-400">
                +{healProgress > 0.5 ? "0.07%" : "0.02%"}
              </span>
            </div>
            <div className="mt-1.5 font-mono text-[24px] font-bold tracking-tight text-white">
              <AnimatedNumber value={availabilityPct} decimals={2} suffix="%" />
            </div>
          </div>

          {/* KPI 2: 일일 파이프라인 (Indigo accent) */}
          <div className="rounded-2xl border border-white/[0.08] bg-slate-900/75 p-3.5">
            <div className="flex items-center justify-between text-[12.5px] text-slate-400">
              <span>일일 파이프라인</span>
              <span className="text-[11.5px] font-medium text-indigo-300">건</span>
            </div>
            <div className="mt-1.5 font-mono text-[24px] font-bold tracking-tight text-white">
              <AnimatedNumber value={dailyPipelines} formatComma />
            </div>
          </div>

          {/* KPI 3: 클러스터 효율 (Purple accent) */}
          <div className="rounded-2xl border border-white/[0.08] bg-slate-900/75 p-3.5">
            <div className="flex items-center justify-between text-[12.5px] text-slate-400">
              <span>클러스터 효율</span>
              <span className="text-[11.5px] font-medium text-purple-300">평균</span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-1 font-mono text-[24px] font-bold tracking-tight text-white">
              <AnimatedNumber value={avgThroughput} decimals={2} />
              <span className="font-sans text-[12.5px] font-medium text-slate-400">점</span>
            </div>
          </div>

          {/* KPI 4: 러너 가동률 (Sky->Indigo bar) */}
          <div className="rounded-2xl border border-white/[0.08] bg-slate-900/75 p-3.5">
            <div className="flex items-center justify-between text-[12.5px] text-slate-400">
              <span>러너 가동률</span>
              <span className="text-[11.5px] font-medium text-sky-300">슬롯</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <div className="font-mono text-[24px] font-bold tracking-tight text-white">
                <AnimatedNumber value={runnerUtilPct} suffix="%" />
              </div>
              <div className="h-2 w-14 overflow-hidden rounded-full bg-white/[0.1]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 to-indigo-400 transition-all duration-500"
                  style={{ width: `${runnerUtilPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. DYNAMIC CONTEXTUAL CARD */}
      <AnimatePresence mode="wait">
        {mode === "overview" && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.985 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="os-glass rounded-[24px] p-4.5"
          >
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="size-3 rounded-full shrink-0"
                  style={{
                    backgroundColor:
                      activeSector.status === "warning" ? "#fbbf24" : activeSector.accentHex,
                  }}
                />
                <div className="min-w-0">
                  <div className="truncate text-[15.5px] font-bold text-white">
                    {activeSector.zoneLabel}
                  </div>
                  <div className="text-[12.5px] text-slate-400">
                    {activeSector.name} · {activeSector.role}
                  </div>
                </div>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-semibold ${
                  activeSector.status === "warning"
                    ? "bg-amber-500/15 text-amber-300"
                    : "bg-sky-500/15 text-sky-300"
                }`}
              >
                {activeSector.status === "warning" ? "S1 지연" : "정상"}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl border border-white/[0.08] bg-slate-900/75 py-3">
                <div className="text-[12px] text-slate-400">CPU</div>
                <div className="mt-0.5 font-mono text-[18px] font-bold text-white">
                  <AnimatedNumber value={activeSector.cpuPct} suffix="%" />
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-slate-900/75 py-3">
                <div className="text-[12px] text-slate-400">메모리</div>
                <div className="mt-0.5 font-mono text-[18px] font-bold text-white">
                  <AnimatedNumber value={activeSector.memPct} suffix="%" />
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-slate-900/75 py-3">
                <div className="text-[12px] text-slate-400">건강 지수</div>
                <div
                  className={`mt-0.5 font-mono text-[18px] font-bold ${
                    activeSector.healthIndex < 0.75 ? "text-amber-300" : "text-emerald-400"
                  }`}
                >
                  <AnimatedNumber value={activeSector.healthIndex} decimals={2} />
                </div>
              </div>
            </div>

            <div className="mt-3.5 space-y-2.5">
              {openIncidentsCount > 0 && (
                <button
                  type="button"
                  onClick={() => setMode("incidents")}
                  className="flex w-full items-center justify-between rounded-xl border border-amber-400/35 bg-amber-500/12 px-4 py-3 text-left transition-colors hover:bg-amber-500/20 cursor-pointer"
                >
                  <div>
                    <div className="text-[13.5px] font-bold text-amber-200">
                      gitaly-02 I/O 지연 감지됨
                    </div>
                    <div className="mt-0.5 text-[12px] text-amber-200/75">
                      클릭해 3D 정밀 스캔 & 자가 복구 실행
                    </div>
                  </div>
                  <ArrowUpRight className="size-4.5 text-amber-300 shrink-0" />
                </button>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setDrawerTab("productivity")}
                  className="flex items-center justify-between rounded-xl border border-white/[0.1] bg-slate-900/80 px-3.5 py-2.5 text-[13px] font-semibold text-slate-200 hover:border-sky-400/45 hover:text-white transition-colors cursor-pointer"
                >
                  <span>팀 생산성 분석</span>
                  <ArrowUpRight className="size-4 text-sky-400" />
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab("uptime")}
                  className="flex items-center justify-between rounded-xl border border-white/[0.1] bg-slate-900/80 px-3.5 py-2.5 text-[13px] font-semibold text-slate-200 hover:border-purple-400/45 hover:text-white transition-colors cursor-pointer"
                >
                  <span>러너 · 업타임</span>
                  <ArrowUpRight className="size-4 text-purple-400" />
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
            className="os-glass rounded-[24px] p-4.5"
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <div className="text-[16px] font-bold text-white">노드별 자원 사용률</div>
                <div className="text-[12.5px] text-slate-400">
                  각 노드 고유 색상과 3D 기둥 높이가 실시간 연동됩니다
                </div>
              </div>
              <Cpu className="size-4.5 text-indigo-400" />
            </div>

            <div className="space-y-2">
              {sectors.map((sec) => {
                const isWarn = sec.status === "warning"
                const isSelected = sec.id === selectedSectorId
                const barColor = isWarn ? "#fbbf24" : sec.accentHex
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setSelectedSectorId(sec.id)}
                    className={`w-full rounded-xl p-2.5 text-left transition-colors cursor-pointer ${
                      isSelected ? "bg-white/[0.08]" : "hover:bg-white/[0.04]"
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between text-[13px]">
                      <span className="flex items-center gap-2 font-semibold text-slate-100">
                        <span
                          className="size-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: barColor }}
                        />
                        <span>{sec.code}</span>
                        <span className="font-normal text-slate-400">{sec.role}</span>
                      </span>
                      <span
                        className="font-mono font-bold tabular-nums"
                        style={{ color: barColor }}
                      >
                        {sec.cpuPct}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${sec.cpuPct}%`, backgroundColor: barColor }}
                      />
                    </div>
                  </button>
                )
              })}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-white/[0.08] pt-3 text-[12.5px] text-slate-400">
              <span>최고 효율: 노드 01 (4.3점)</span>
              <button
                type="button"
                onClick={() => setDrawerTab("uptime")}
                className="font-semibold text-sky-400 hover:underline cursor-pointer"
              >
                러너 상세 제어 →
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
            className="os-glass rounded-[24px] p-4.5"
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <div className="text-[16px] font-bold text-white">{node4.zoneLabel}</div>
                <div className="text-[12.5px] text-slate-400">Git 저장소 샤드 · Pack-Objects I/O</div>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ${
                  healingPhase === "healed"
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-400/35"
                    : "bg-amber-500/15 text-amber-300 border border-amber-400/35"
                }`}
              >
                <span
                  className={`size-2 rounded-full ${
                    healingPhase === "healed" ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                {healingPhase === "healed"
                  ? "정상 복구"
                  : healingPhase === "healing"
                  ? "복구 중..."
                  : "I/O 지연"}
              </span>
            </div>

            <NodeThermalPreview healProgress={healProgress} />

            <div className="mt-3 grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl border border-white/[0.08] bg-slate-900/75 py-3">
                <div className="text-[12px] text-slate-400">I/O 대기</div>
                <div className="mt-0.5 font-mono text-[19px] font-bold text-white">
                  <AnimatedNumber value={node4.ioWaitPct} suffix="%" />
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-slate-900/75 py-3">
                <div className="text-[12px] text-slate-400">오류율</div>
                <div
                  className={`mt-0.5 font-mono text-[19px] font-bold ${
                    node4.errorRatePct > 2 ? "text-amber-300" : "text-emerald-400"
                  }`}
                >
                  <AnimatedNumber value={node4.errorRatePct} decimals={1} suffix="%" />
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-slate-900/75 py-3">
                <div className="text-[12px] text-slate-400">건강 지수</div>
                <div
                  className={`mt-0.5 font-mono text-[19px] font-bold ${
                    node4.healthIndex < 0.78 ? "text-amber-300" : "text-emerald-400"
                  }`}
                >
                  <AnimatedNumber value={node4.healthIndex} decimals={2} />
                </div>
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              {healingPhase !== "healed" ? (
                <button
                  type="button"
                  onClick={startAutoHealing}
                  disabled={healingPhase === "healing"}
                  className="os-cta-heal flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-[14px] font-bold transition-all cursor-pointer disabled:opacity-80"
                >
                  <Zap className="size-4 fill-current" />
                  <span>
                    {healingPhase === "healing"
                      ? `자가 복구 진행 중 (${Math.round(healProgress * 100)}%)`
                      : "자가 복구 시작"}
                  </span>
                </button>
              ) : (
                <>
                  <div className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 py-3 text-[14px] font-bold text-emerald-300">
                    <CheckCircle2 className="size-4.5" />
                    <span>복구 완료 · 정상 가동</span>
                  </div>
                  <button
                    type="button"
                    onClick={resetIncident}
                    title="장애 복구 애니메이션 다시 보기"
                    className="flex items-center justify-center rounded-xl border border-white/[0.12] bg-slate-900/85 px-3.5 text-slate-300 hover:border-amber-400/45 hover:text-amber-300 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="size-4.5" />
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
            className="os-glass rounded-[24px] p-4.5"
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <div className="text-[16px] font-bold text-white">실시간 배포 트래킹</div>
                <div className="text-[12.5px] text-slate-400">3D 광트랙 위 CI/CD 셔틀 이동 현황</div>
              </div>
              <button
                type="button"
                onClick={triggerPipeline}
                className="flex items-center gap-1.5 rounded-full bg-sky-500/20 border border-sky-400/40 px-3 py-1.5 text-[12.5px] font-semibold text-sky-300 hover:bg-sky-500/30 transition-colors cursor-pointer"
              >
                <Play className="size-3.5 fill-current" />
                <span>실행</span>
              </button>
            </div>

            <div className="rounded-2xl border border-sky-400/25 bg-slate-900/85 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-mono text-[13.5px] font-bold text-white">
                    {activePipe.id} · {activePipe.project}
                  </div>
                  <div className="mt-0.5 text-[12px] text-slate-400">
                    {activePipe.runner} · {activePipe.branch}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-[17px] font-bold text-sky-300 tabular-nums">
                    {activePipe.status === "running"
                      ? `${activePipe.etaMin}분 남음`
                      : activePipe.durationLabel}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {activePipe.status === "running" ? "배포 예정" : activePipe.status === "failed" ? "실패" : "완료"}
                  </div>
                </div>
              </div>

              <div className="mt-3">
                <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-white/[0.1]">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      activePipe.status === "failed"
                        ? "bg-gradient-to-r from-rose-500 to-amber-400"
                        : "bg-gradient-to-r from-sky-400 via-indigo-400 to-purple-400"
                    }`}
                    style={{ width: `${activePipe.progressPct}%` }}
                  />
                </div>
                <div className="mt-2 flex justify-between text-[11.5px] font-medium text-slate-400">
                  <span>빌드</span>
                  <span>테스트</span>
                  <span>보안</span>
                  <span className="text-sky-300 font-semibold">운영 배포</span>
                </div>
              </div>
            </div>

            <div className="mt-3 space-y-1.5">
              {pipelines.slice(0, 3).map((p) => (
                <div
                  key={p.id}
                  onClick={() => setActivePipelineId(p.id)}
                  className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] transition-colors cursor-pointer ${
                    p.id === activePipe.id ? "bg-white/[0.08]" : "hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <span
                      className={`size-2 rounded-full shrink-0 ${
                        p.status === "failed"
                          ? "bg-amber-400"
                          : p.status === "running"
                          ? "bg-sky-400"
                          : "bg-emerald-400"
                      }`}
                    />
                    <span className="font-mono font-bold text-white">{p.id}</span>
                    <span className="truncate text-slate-300">{p.project}</span>
                  </div>
                  {p.status === "failed" ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        retryPipeline(p.id)
                      }}
                      className="flex items-center gap-1 rounded-lg bg-amber-500/20 px-2.5 py-1 text-[12px] font-semibold text-amber-200 hover:bg-amber-500/30 cursor-pointer shrink-0"
                    >
                      <RefreshCw className="size-3.5" />
                      <span>재시도</span>
                    </button>
                  ) : (
                    <span className="font-mono text-[12.5px] text-slate-300 tabular-nums shrink-0">
                      {p.progressPct}%
                    </span>
                  )}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setDrawerTab("dag")}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-slate-900/85 py-2.5 text-[13px] font-semibold text-slate-200 hover:border-sky-400/45 hover:text-white transition-colors cursor-pointer"
            >
              <GitBranch className="size-4 text-sky-400" />
              <span>DAG 스테이지 · 콘솔 로그 열기</span>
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
            className="os-glass rounded-[24px] p-4.5"
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <div className="text-[16px] font-bold text-white">배포 · 권한 결재</div>
                <div className="text-[12.5px] text-slate-400">2인 교차 검증 및 전자서명 승인 게이트</div>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-[12px] font-semibold ${
                  activeReq.status === "approved"
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-400/35"
                    : "bg-amber-500/15 text-amber-300 border border-amber-400/35"
                }`}
              >
                {activeReq.status === "approved" ? "승인 완료" : "결재 대기"}
              </span>
            </div>

            <div className="rounded-2xl border border-white/[0.09] bg-slate-900/85 p-4">
              <div className="font-mono text-[12px] font-semibold text-indigo-300">
                {activeReq.code} · {activeReq.team}
              </div>
              <div className="mt-1 text-[15px] font-bold text-white">
                {activeReq.title}
              </div>

              <div className="mt-3 space-y-2 border-t border-white/[0.08] pt-3 text-[13px]">
                {activeReq.summaryLines.map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">{row.label}</span>
                    <span className="font-medium text-slate-100 text-right">{row.value}</span>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex items-baseline justify-between border-t border-white/[0.08] pt-3">
                <span className="text-[12.5px] text-slate-400">목표 가용성</span>
                <span className="font-mono text-[19px] font-bold text-sky-300">
                  {activeReq.impactValue}
                </span>
              </div>

              {/* Animated Digital Signature Pad */}
              <div className="mt-3 rounded-xl border border-dashed border-indigo-400/35 bg-[#090d16] px-3.5 py-2.5">
                <div className="flex items-center justify-between text-[11.5px] text-slate-400">
                  <span>SRE 리드 전자서명</span>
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
                        stroke="#38bdf8"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.7, ease: "easeOut" }}
                      />
                    </svg>
                  ) : (
                    <span className="text-[12.5px] text-slate-500">
                      아래 버튼을 눌러 전자서명을 완료하세요
                    </span>
                  )}
                </div>
              </div>

              {activeReq.status === "pending" ? (
                <button
                  type="button"
                  onClick={() => approveGovRequest(activeReq.id)}
                  className="os-cta-primary mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-[14px] font-bold transition-all cursor-pointer"
                >
                  <ShieldCheck className="size-4.5" />
                  <span>전자서명 및 배포 승인</span>
                </button>
              ) : (
                <div className="mt-3.5 flex items-center justify-center gap-2 rounded-xl bg-sky-500/15 py-2.5 text-[13.5px] font-bold text-sky-300">
                  <CheckCircle2 className="size-4.5" />
                  <span>승인 완료 · {activeReq.signedBy}</span>
                </div>
              )}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setDrawerTab("productivity")}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-slate-900/85 py-2.5 text-[13px] font-semibold text-slate-200 hover:border-sky-400/45 cursor-pointer"
              >
                <Activity className="size-4 text-sky-400" />
                <span>팀 기여 4사분면</span>
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab("radar")}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-slate-900/85 py-2.5 text-[13px] font-semibold text-slate-200 hover:border-amber-400/45 cursor-pointer"
              >
                <Sparkles className="size-4 text-amber-400" />
                <span>저활동 · 번아웃</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </aside>
  )
}
