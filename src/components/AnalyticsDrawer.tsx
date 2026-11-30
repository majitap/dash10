import React, { useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  Pause,
  Play,
  RefreshCw,
  ShieldAlert,
  Terminal,
  Users,
  X,
} from "lucide-react"
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts"
import {
  DAILY_THROUGHPUT,
  ENGINEER_PROFILES,
  EngineerProfile,
  SERVICE_UPTIMES,
  TEAM_METRICS,
} from "../data/opsData"
import { useOpsOS } from "../store/OpsOSContext"

const QUAD_COLORS: Record<EngineerProfile["quadrant"], string> = {
  ace: "#38bdf8",
  unsung: "#c084fc",
  solo: "#fbbf24",
  quiet: "#fb7185",
}

export function AnalyticsDrawer() {
  const {
    drawerTab,
    setDrawerTab,
    pipelines,
    activePipelineId,
    setActivePipelineId,
    retryPipeline,
    runners,
    toggleRunner,
  } = useOpsOS()

  const [selectedEng, setSelectedEng] = useState<EngineerProfile>(ENGINEER_PROFILES[0])
  const activePipe = pipelines.find((p) => p.id === activePipelineId) ?? pipelines[0]

  return (
    <AnimatePresence>
      {drawerTab && (
        <motion.div
          key="analytics-drawer"
          initial={{ x: 520, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 520, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-auto absolute bottom-3.5 right-3.5 top-3.5 z-40 flex w-[calc(100%-28px)] max-w-[580px] flex-col overflow-hidden rounded-[24px] border border-white/15 bg-[#0e121c]/97 shadow-[0_24px_70px_rgba(0,0,0,0.78)] backdrop-blur-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/[0.1] px-5 py-4">
            <div className="flex items-center gap-2.5">
              {drawerTab === "productivity" && <Users className="size-5 text-sky-400" />}
              {drawerTab === "radar" && <ShieldAlert className="size-5 text-amber-400" />}
              {drawerTab === "dag" && <GitBranch className="size-5 text-purple-400" />}
              {drawerTab === "uptime" && <Activity className="size-5 text-teal-400" />}
              <h2 className="text-[16.5px] font-bold text-white">
                {drawerTab === "productivity" && "팀 생산성 · 엔지니어 활동 4사분면"}
                {drawerTab === "radar" && "저활동 · 허수 커밋 · 번아웃 신호 레이더"}
                {drawerTab === "dag" && "CI/CD 파이프라인 DAG · 실시간 콘솔"}
                {drawerTab === "uptime" && "90일 서비스 업타임 · 러너 플릿 제어"}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setDrawerTab(null)}
              aria-label="드로어 닫기"
              className="flex size-9 items-center justify-center rounded-full border border-white/[0.12] bg-slate-900 text-slate-300 hover:border-sky-400/50 hover:text-white cursor-pointer"
            >
              <X className="size-4.5" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto os-scroll p-5 space-y-5">
            {drawerTab === "productivity" && (
              <>
                <div className="rounded-2xl border border-white/[0.09] bg-slate-900/75 p-4.5">
                  <div className="mb-2.5 flex items-center justify-between">
                    <div className="text-[14px] font-bold text-white">
                      프로덕션 임팩트 vs 코드 리뷰 협업
                    </div>
                    <span className="font-mono text-[12.5px] font-semibold text-sky-400">
                      10명 분석
                    </span>
                  </div>

                  <div className="relative h-[240px] w-full">
                    <div className="pointer-events-none absolute left-12 top-1.5 z-10 text-[12px] font-bold text-purple-300">
                      언성 히어로
                    </div>
                    <div className="pointer-events-none absolute right-3 top-1.5 z-10 text-[12px] font-bold text-sky-300">
                      핵심 에이스
                    </div>
                    <div className="pointer-events-none absolute bottom-10 left-12 z-10 text-[12px] font-bold text-rose-400">
                      저활동
                    </div>
                    <div className="pointer-events-none absolute bottom-10 right-3 z-10 text-[12px] font-bold text-amber-300">
                      솔로 빌더
                    </div>

                    <ResponsiveContainer width="100%" height="100%">
                      <ScatterChart margin={{ top: 20, right: 14, bottom: 14, left: -12 }}>
                        <CartesianGrid strokeDasharray="2 3" stroke="rgba(255,255,255,0.08)" />
                        <XAxis type="number" dataKey="impactScore" domain={[0, 100]} tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                        <YAxis type="number" dataKey="reviewScore" domain={[0, 100]} tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                        <ZAxis type="number" dataKey="deploys30d" range={[85, 240]} />
                        <ReferenceLine x={55} stroke="rgba(255,255,255,0.18)" strokeDasharray="4 4" />
                        <ReferenceLine y={55} stroke="rgba(255,255,255,0.18)" strokeDasharray="4 4" />
                        <Tooltip
                          cursor={{ strokeDasharray: "3 3" }}
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null
                            const e = payload[0].payload as EngineerProfile
                            return (
                              <div className="rounded-xl border border-white/15 bg-[#0f141e] px-3.5 py-2.5 text-[13px] shadow-xl">
                                <div className="font-bold text-white">{e.name} · {e.team}</div>
                                <div className="mt-0.5 font-mono text-sky-300">
                                  임팩트 {e.impactScore} / 리뷰 {e.reviewScore}
                                </div>
                              </div>
                            )
                          }}
                        />
                        <Scatter
                          data={ENGINEER_PROFILES}
                          onClick={(node) => node?.payload && setSelectedEng(node.payload as EngineerProfile)}
                          className="cursor-pointer"
                        >
                          {ENGINEER_PROFILES.map((e) => (
                            <Cell key={e.id} fill={QUAD_COLORS[e.quadrant]} fillOpacity={0.94} />
                          ))}
                        </Scatter>
                      </ScatterChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="mt-3 rounded-xl border border-sky-400/25 bg-sky-500/10 p-3.5">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-[14.5px] font-bold text-white">{selectedEng.name}</span>
                        <span className="ml-2 text-[12.5px] text-slate-300">
                          {selectedEng.team} · {selectedEng.role}
                        </span>
                      </div>
                      <span className="font-mono text-[13px] font-bold text-sky-300">
                        코드 생존율 {selectedEng.codeSurvivalPct}%
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] text-slate-200">{selectedEng.note}</p>
                  </div>
                </div>

                <div className="rounded-2xl border border-white/[0.09] bg-slate-900/75 p-4.5">
                  <div className="mb-3.5 flex items-center justify-between">
                    <span className="text-[14px] font-bold text-white">팀별 프로덕션 기여도 & 투자 비중</span>
                    <span className="text-[12px] text-slate-400">기능 · 안정화 · 보안</span>
                  </div>
                  <div className="space-y-3.5">
                    {TEAM_METRICS.map((t) => (
                      <div key={t.id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-[13.5px]">
                          <span className="font-bold text-white">
                            {t.name}{" "}
                            <span className="font-normal text-slate-400">
                              ({t.members}명 · MVP {t.mvp})
                            </span>
                          </span>
                          <span className="font-mono font-bold text-sky-300 tabular-nums">
                            {t.impactScore}점 · {t.deploys30d}회
                          </span>
                        </div>
                        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                          <div style={{ width: `${t.featurePct}%` }} className="bg-sky-400" title="신규 기능" />
                          <div style={{ width: `${t.stabilityPct}%` }} className="bg-indigo-400" title="안정화" />
                          <div style={{ width: `${t.securityPct}%` }} className="bg-amber-400" title="보안/인프라" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {drawerTab === "radar" && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-rose-400/30 bg-rose-950/30 p-4.5">
                  <div className="flex items-center gap-2 text-[14.5px] font-bold text-rose-300">
                    <AlertTriangle className="size-4.5" />
                    <span>저활동 워치리스트 (최근 14일)</span>
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {ENGINEER_PROFILES.filter((e) => e.quadrant === "quiet").map((e) => (
                      <div key={e.id} className="rounded-xl bg-black/35 p-3.5 text-[13.5px]">
                        <div className="flex justify-between font-bold text-white">
                          <span>{e.name} · {e.team}</span>
                          <span className="font-mono text-rose-300">임팩트 {e.impactScore}점</span>
                        </div>
                        <p className="mt-1 text-[13px] text-rose-100/80">{e.note}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-amber-400/30 bg-amber-950/25 p-4.5">
                  <div className="flex items-center gap-2 text-[14.5px] font-bold text-amber-300">
                    <ShieldAlert className="size-4.5" />
                    <span>허수 커밋 · 도장찍기 리뷰 감지</span>
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {ENGINEER_PROFILES.filter((e) => e.trivialCommitPct >= 12).map((e) => (
                      <div key={e.id} className="rounded-xl bg-black/35 p-3.5 text-[13.5px]">
                        <div className="flex justify-between font-bold text-white">
                          <span>{e.name} · {e.team}</span>
                          <span className="font-mono text-amber-300">허수 비율 {e.trivialCommitPct}%</span>
                        </div>
                        <p className="mt-1 text-[13px] text-amber-100/80">{e.note}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-purple-400/30 bg-purple-950/25 p-4.5">
                  <div className="flex items-center gap-2 text-[14.5px] font-bold text-purple-300">
                    <Activity className="size-4.5" />
                    <span>야간 · 주말 번아웃 경보</span>
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {ENGINEER_PROFILES.filter((e) => e.nightCommitPct >= 25).map((e) => (
                      <div key={e.id} className="rounded-xl bg-black/35 p-3.5 text-[13.5px]">
                        <div className="flex justify-between font-bold text-white">
                          <span>{e.name} · {e.team}</span>
                          <span className="font-mono text-purple-300">야간 커밋 {e.nightCommitPct}%</span>
                        </div>
                        <p className="mt-1 text-[13px] text-purple-100/80">{e.note}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {drawerTab === "dag" && (
              <>
                <div className="rounded-2xl border border-white/[0.09] bg-slate-900/75 p-4.5">
                  <div className="mb-2.5 text-[14px] font-bold text-white">
                    일일 파이프라인 처리 추이
                  </div>
                  <div className="h-[150px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={DAILY_THROUGHPUT} margin={{ top: 8, right: 6, left: -14, bottom: 0 }}>
                        <defs>
                          <linearGradient id="skyIndigoGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.42} />
                            <stop offset="100%" stopColor="#818cf8" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="2 3" stroke="rgba(255,255,255,0.07)" />
                        <XAxis dataKey="day" tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} domain={[2000, 2500]} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#0f141e",
                            borderColor: "rgba(56,189,248,0.35)",
                            borderRadius: 12,
                            fontSize: 13,
                          }}
                        />
                        <Area type="monotone" dataKey="pipelines" stroke="#38bdf8" strokeWidth={2.4} fill="url(#skyIndigoGrad)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {pipelines.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setActivePipelineId(p.id)}
                      className={`rounded-full px-3.5 py-1.5 font-mono text-[12.5px] font-semibold transition-colors cursor-pointer ${
                        p.id === activePipe.id
                          ? "os-pill-active"
                          : "border border-white/[0.12] bg-slate-900 text-slate-300 hover:text-white"
                      }`}
                    >
                      {p.id} · {p.status === "running" ? "실행 중" : p.status === "failed" ? "실패" : "성공"}
                    </button>
                  ))}
                </div>

                <div className="rounded-2xl border border-white/[0.09] bg-slate-900/75 p-4.5">
                  <div className="flex items-center justify-between gap-2 mb-3.5">
                    <div>
                      <div className="font-mono text-[14.5px] font-bold text-white">
                        {activePipe.id} · {activePipe.project}
                      </div>
                      <div className="mt-0.5 text-[12.5px] text-slate-400">{activePipe.commitMsg}</div>
                    </div>
                    {activePipe.status === "failed" && (
                      <button
                        type="button"
                        onClick={() => retryPipeline(activePipe.id)}
                        className="flex items-center gap-1.5 rounded-xl bg-amber-500/20 px-3.5 py-2 text-[12.5px] font-bold text-amber-200 hover:bg-amber-500/30 cursor-pointer shrink-0"
                      >
                        <RefreshCw className="size-3.5" />
                        <span>실패 잡 재시도</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {activePipe.stages.map((st, idx) => (
                      <div
                        key={st.name}
                        className={`rounded-xl border p-3 ${
                          st.status === "failed"
                            ? "border-amber-400/45 bg-amber-500/12"
                            : st.status === "running"
                            ? "border-sky-400/50 bg-sky-500/12"
                            : st.status === "success"
                            ? "border-white/[0.1] bg-slate-800/70"
                            : "border-white/[0.06] bg-black/30 opacity-60"
                        }`}
                      >
                        <div className="font-mono text-[10.5px] text-slate-400">단계 {idx + 1}</div>
                        <div className="mt-0.5 text-[13.5px] font-bold text-white">{st.name}</div>
                        <div className="mt-1 font-mono text-[12px] text-sky-300">
                          {st.durationSec > 0 ? `${st.durationSec}초` : "대기"}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3.5 rounded-xl border border-white/[0.1] bg-[#070a10] p-3.5 font-terminal text-[12.5px] leading-relaxed text-slate-200">
                    <div className="mb-2 flex items-center gap-1.5 text-[11px] text-slate-400">
                      <Terminal className="size-3.5 text-sky-400" />
                      <span>실시간 러너 로그 · {activePipe.runner}</span>
                    </div>
                    {activePipe.logLines.map((line, i) => (
                      <div
                        key={i}
                        className={line.includes("ERROR") ? "text-rose-400" : line.includes("WARN") ? "text-amber-300" : ""}
                      >
                        {line}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {drawerTab === "uptime" && (
              <>
                <div className="rounded-2xl border border-white/[0.09] bg-slate-900/75 p-4.5">
                  <div className="mb-3.5 text-[14.5px] font-bold text-white">
                    핵심 서비스 90일 업타임 타임라인
                  </div>
                  <div className="space-y-3.5">
                    {SERVICE_UPTIMES.map((svc) => (
                      <div key={svc.id}>
                        <div className="mb-1.5 flex items-center justify-between text-[13px]">
                          <span className="font-bold text-white">{svc.name}</span>
                          <span className="font-mono text-sky-300 tabular-nums">
                            {svc.uptimePct.toFixed(2)}% · 응답 {svc.p95Ms}ms
                          </span>
                        </div>
                        <div className="flex gap-[2px]">
                          {svc.days.map((d, i) => (
                            <span
                              key={i}
                              className={`h-4.5 flex-1 rounded-[2px] ${
                                d === "up" ? "bg-teal-400/85" : "bg-amber-400"
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-white/[0.09] bg-slate-900/75 p-4.5">
                  <div className="mb-3.5 flex items-center justify-between">
                    <span className="text-[14.5px] font-bold text-white">
                      러너 플릿 실시간 제어
                    </span>
                    <span className="font-mono text-[13px] font-semibold text-teal-300">
                      {runners.filter((r) => r.status === "online").length}/{runners.length} 가동 중
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {runners.map((r) => (
                      <div
                        key={r.id}
                        className="interactive-row flex items-center justify-between rounded-xl border border-white/[0.08] bg-slate-800/60 px-3.5 py-3"
                      >
                        <div>
                          <div className="flex items-center gap-2 font-mono text-[13px] font-bold text-white">
                            <CheckCircle2
                              className={`size-4 ${
                                r.status === "online" ? "text-emerald-400" : "text-slate-500"
                              }`}
                            />
                            <span>{r.name}</span>
                          </div>
                          <div className="mt-0.5 text-[12px] text-slate-400">
                            {r.executor} · {r.region} · {r.activeJobs}/{r.maxJobs} 슬롯 · CPU {r.cpuPct}%
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleRunner(r.id)}
                          className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12.5px] font-bold transition-colors cursor-pointer ${
                            r.status === "online"
                              ? "border border-white/[0.14] bg-white/[0.06] text-slate-200 hover:border-amber-400/45 hover:text-amber-300"
                              : "os-cta-primary"
                          }`}
                        >
                          {r.status === "online" ? <Pause className="size-3.5" /> : <Play className="size-3.5 fill-current" />}
                          <span>{r.status === "online" ? "일시중지" : "재개"}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
