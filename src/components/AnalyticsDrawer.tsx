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
  ace: "#3ef280",
  unsung: "#38bdf8",
  solo: "#facc15",
  quiet: "#ff6b6b",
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
          initial={{ x: 480, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 480, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-auto absolute bottom-3 right-3 top-3 z-40 flex w-[calc(100%-24px)] max-w-[540px] flex-col overflow-hidden rounded-[24px] border border-[#5eff9c]/15 bg-[#07100b]/96 shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-2xl"
        >
          {/* Drawer Header */}
          <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
            <div className="flex items-center gap-2">
              {drawerTab === "productivity" && <Users className="size-4 text-[#3ef280]" />}
              {drawerTab === "radar" && <ShieldAlert className="size-4 text-[#facc15]" />}
              {drawerTab === "dag" && <GitBranch className="size-4 text-[#3ef280]" />}
              {drawerTab === "uptime" && <Activity className="size-4 text-[#3ef280]" />}
              <h2 className="text-[14.5px] font-bold text-[#f1faf4]">
                {drawerTab === "productivity" && "팀 생산성 · 엔지니어 활동 4사분면"}
                {drawerTab === "radar" && "저활동 · 허수 커밋 · 번아웃 신호 레이더"}
                {drawerTab === "dag" && "CI/CD 파이프라인 DAG & 실시간 콘솔"}
                {drawerTab === "uptime" && "90일 서비스 업타임 & 러너 플릿 제어"}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setDrawerTab(null)}
              aria-label="드로어 닫기"
              className="flex size-8 items-center justify-center rounded-full border border-white/[0.1] bg-[#0e1a13] text-[#9ab8a6] hover:border-[#3ef280]/40 hover:text-white cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Drawer Body */}
          <div className="flex-1 overflow-y-auto os-scroll p-5 space-y-5">
            {drawerTab === "productivity" && (
              <>
                {/* 4-Quadrant Scatter Chart */}
                <div className="rounded-2xl border border-white/[0.07] bg-[#08100b] p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <div className="text-[12.5px] font-semibold text-[#e6f6ec]">
                      프로덕션 임팩트 vs 코드 리뷰 협업 (클릭해 상세 확인)
                    </div>
                    <span className="font-mono text-[11px] text-[#3ef280]">10명 분석</span>
                  </div>

                  <div className="relative h-[230px] w-full">
                    <div className="pointer-events-none absolute left-12 top-1.5 z-10 text-[10.5px] font-semibold text-[#38bdf8]">
                      언성 히어로
                    </div>
                    <div className="pointer-events-none absolute right-3 top-1.5 z-10 text-[10.5px] font-semibold text-[#3ef280]">
                      핵심 에이스
                    </div>
                    <div className="pointer-events-none absolute bottom-9 left-12 z-10 text-[10.5px] font-semibold text-[#ff6b6b]">
                      저활동
                    </div>
                    <div className="pointer-events-none absolute bottom-9 right-3 z-10 text-[10.5px] font-semibold text-[#facc15]">
                      솔로 빌더
                    </div>

                    <ResponsiveContainer width="100%" height="100%">
                      <ScatterChart margin={{ top: 18, right: 12, bottom: 12, left: -16 }}>
                        <CartesianGrid strokeDasharray="2 3" stroke="rgba(255,255,255,0.07)" />
                        <XAxis type="number" dataKey="impactScore" domain={[0, 100]} tick={{ fill: "#7a9a86", fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis type="number" dataKey="reviewScore" domain={[0, 100]} tick={{ fill: "#7a9a86", fontSize: 11 }} axisLine={false} tickLine={false} />
                        <ZAxis type="number" dataKey="deploys30d" range={[70, 220]} />
                        <ReferenceLine x={55} stroke="rgba(255,255,255,0.16)" strokeDasharray="4 4" />
                        <ReferenceLine y={55} stroke="rgba(255,255,255,0.16)" strokeDasharray="4 4" />
                        <Tooltip
                          cursor={{ strokeDasharray: "3 3" }}
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null
                            const e = payload[0].payload as EngineerProfile
                            return (
                              <div className="rounded-xl border border-[#3ef280]/35 bg-[#07100a] px-3 py-2 text-[11.5px]">
                                <div className="font-semibold text-white">{e.name} · {e.team}</div>
                                <div className="font-mono text-[#4dff90]">임팩트 {e.impactScore} / 리뷰 {e.reviewScore}</div>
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
                            <Cell key={e.id} fill={QUAD_COLORS[e.quadrant]} fillOpacity={0.92} />
                          ))}
                        </Scatter>
                      </ScatterChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Selected Engineer Spotlight */}
                  <div className="mt-3 rounded-xl border border-[#3ef280]/20 bg-[#0d1912] p-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-[13px] font-bold text-white">{selectedEng.name}</span>
                        <span className="ml-2 text-[11px] text-[#7ea18b]">
                          {selectedEng.team} · {selectedEng.role}
                        </span>
                      </div>
                      <span className="font-mono text-[12px] font-bold text-[#4dff90]">
                        코드 생존율 {selectedEng.codeSurvivalPct}%
                      </span>
                    </div>
                    <p className="mt-1 text-[11.5px] text-[#b8d4c3]">{selectedEng.note}</p>
                  </div>
                </div>

                {/* Team Contribution Ranking */}
                <div className="rounded-2xl border border-white/[0.07] bg-[#08100b] p-4">
                  <div className="mb-3 text-[12.5px] font-semibold text-[#e6f6ec]">
                    팀별 프로덕션 기여도 & 투자 믹스
                  </div>
                  <div className="space-y-3">
                    {TEAM_METRICS.map((t) => (
                      <div key={t.id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-semibold text-[#eaf7ef]">
                            {t.name} <span className="font-normal text-[#72937f]">({t.members}명 · MVP {t.mvp})</span>
                          </span>
                          <span className="font-mono text-[#4dff90] font-semibold tabular-nums">
                            {t.impactScore}pt · {t.deploys30d}회 배포
                          </span>
                        </div>
                        <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/[0.07]">
                          <div style={{ width: `${t.featurePct}%` }} className="bg-[#3ef280]" title="신규 기능" />
                          <div style={{ width: `${t.stabilityPct}%` }} className="bg-[#38bdf8]" title="안정화" />
                          <div style={{ width: `${t.securityPct}%` }} className="bg-[#facc15]" title="보안/인프라" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {drawerTab === "radar" && (
              <div className="space-y-3.5">
                <div className="rounded-2xl border border-[#ff6b6b]/25 bg-[#190d0d]/85 p-4">
                  <div className="flex items-center gap-2 text-[13px] font-bold text-[#ff8585]">
                    <AlertTriangle className="size-4" />
                    <span>저활동 워치리스트 (최근 14일)</span>
                  </div>
                  <div className="mt-2.5 space-y-2">
                    {ENGINEER_PROFILES.filter((e) => e.quadrant === "quiet").map((e) => (
                      <div key={e.id} className="rounded-xl bg-black/35 p-3 text-[12px]">
                        <div className="flex justify-between font-semibold text-white">
                          <span>{e.name} · {e.team}</span>
                          <span className="font-mono text-[#ff8585]">임팩트 {e.impactScore}pt</span>
                        </div>
                        <p className="mt-1 text-[11.5px] text-[#d6b3b3]">{e.note}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#facc15]/25 bg-[#171409]/85 p-4">
                  <div className="flex items-center gap-2 text-[13px] font-bold text-[#fde047]">
                    <ShieldAlert className="size-4" />
                    <span>허수 커밋 · 도장찍기 리뷰 감지</span>
                  </div>
                  <div className="mt-2.5 space-y-2">
                    {ENGINEER_PROFILES.filter((e) => e.trivialCommitPct >= 12).map((e) => (
                      <div key={e.id} className="rounded-xl bg-black/35 p-3 text-[12px]">
                        <div className="flex justify-between font-semibold text-white">
                          <span>{e.name} · {e.team}</span>
                          <span className="font-mono text-[#fde047]">허수 비율 {e.trivialCommitPct}%</span>
                        </div>
                        <p className="mt-1 text-[11.5px] text-[#dcd3a8]">{e.note}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#38bdf8]/25 bg-[#09141a]/85 p-4">
                  <div className="flex items-center gap-2 text-[13px] font-bold text-[#7dd3fc]">
                    <Activity className="size-4" />
                    <span>야간 · 주말 번아웃 경보</span>
                  </div>
                  <div className="mt-2.5 space-y-2">
                    {ENGINEER_PROFILES.filter((e) => e.nightCommitPct >= 25).map((e) => (
                      <div key={e.id} className="rounded-xl bg-black/35 p-3 text-[12px]">
                        <div className="flex justify-between font-semibold text-white">
                          <span>{e.name} · {e.team}</span>
                          <span className="font-mono text-[#7dd3fc]">야간 커밋 {e.nightCommitPct}%</span>
                        </div>
                        <p className="mt-1 text-[11.5px] text-[#b4d4e6]">{e.note}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {drawerTab === "dag" && (
              <>
                <div className="rounded-2xl border border-white/[0.07] bg-[#08100b] p-4">
                  <div className="mb-2 text-[12.5px] font-semibold text-[#e6f6ec]">
                    일일 파이프라인 처리 추이
                  </div>
                  <div className="h-[140px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={DAILY_THROUGHPUT} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
                        <defs>
                          <linearGradient id="emeraldGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#3ef280" stopOpacity={0.45} />
                            <stop offset="100%" stopColor="#3ef280" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="2 3" stroke="rgba(255,255,255,0.06)" />
                        <XAxis dataKey="day" tick={{ fill: "#7a9a86", fontSize: 10.5 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: "#7a9a86", fontSize: 10.5 }} axisLine={false} tickLine={false} domain={[2000, 2500]} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#08120c",
                            borderColor: "rgba(62,242,128,0.3)",
                            borderRadius: 12,
                            fontSize: 12,
                          }}
                        />
                        <Area type="monotone" dataKey="pipelines" stroke="#3ef280" strokeWidth={2} fill="url(#emeraldGrad)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Pipeline selector pills */}
                <div className="flex flex-wrap gap-1.5">
                  {pipelines.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setActivePipelineId(p.id)}
                      className={`rounded-full px-3 py-1 font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
                        p.id === activePipe.id
                          ? "os-pill-active"
                          : "border border-white/[0.1] bg-[#0d1712] text-[#9cbba8] hover:text-white"
                      }`}
                    >
                      {p.id} · {p.status}
                    </button>
                  ))}
                </div>

                {/* DAG Stages */}
                <div className="rounded-2xl border border-white/[0.07] bg-[#08100b] p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <div className="font-mono text-[13px] font-bold text-white">
                        {activePipe.id} · {activePipe.project}
                      </div>
                      <div className="text-[11px] text-[#7ea18b]">{activePipe.commitMsg}</div>
                    </div>
                    {activePipe.status === "failed" && (
                      <button
                        type="button"
                        onClick={() => retryPipeline(activePipe.id)}
                        className="flex items-center gap-1 rounded-xl bg-[#facc15]/20 px-3 py-1.5 text-[11.5px] font-semibold text-[#fde047] hover:bg-[#facc15]/30 cursor-pointer"
                      >
                        <RefreshCw className="size-3.5" />
                        <span>실패 잡 재시도</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {activePipe.stages.map((st, idx) => (
                      <div
                        key={st.name}
                        className={`rounded-xl border p-2.5 ${
                          st.status === "failed"
                            ? "border-[#facc15]/40 bg-[#facc15]/10"
                            : st.status === "running"
                            ? "border-[#3ef280]/45 bg-[#3ef280]/10"
                            : st.status === "success"
                            ? "border-white/[0.08] bg-[#0e1a13]"
                            : "border-white/[0.05] bg-black/30 opacity-60"
                        }`}
                      >
                        <div className="font-mono text-[9.5px] text-[#759682]">STAGE {idx + 1}</div>
                        <div className="mt-0.5 text-[12px] font-semibold text-white">{st.name}</div>
                        <div className="mt-1 font-mono text-[10.5px] text-[#4dff90]">
                          {st.durationSec > 0 ? `${st.durationSec}s` : st.status}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Console Terminal */}
                  <div className="mt-3 rounded-xl border border-white/[0.08] bg-[#040806] p-3 font-mono text-[11px] leading-relaxed text-[#9ad9b0]">
                    <div className="mb-1.5 flex items-center gap-1.5 text-[10px] text-[#5e806b]">
                      <Terminal className="size-3" />
                      <span>LIVE RUNNER STREAM · {activePipe.runner}</span>
                    </div>
                    {activePipe.logLines.map((line, i) => (
                      <div
                        key={i}
                        className={line.includes("ERROR") ? "text-[#ff7b7b]" : line.includes("WARN") ? "text-[#facc15]" : ""}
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
                <div className="rounded-2xl border border-white/[0.07] bg-[#08100b] p-4">
                  <div className="mb-3 text-[12.5px] font-semibold text-[#e6f6ec]">
                    핵심 서비스 90일 업타임 타임라인
                  </div>
                  <div className="space-y-3">
                    {SERVICE_UPTIMES.map((svc) => (
                      <div key={svc.id}>
                        <div className="mb-1 flex items-center justify-between text-[11.5px]">
                          <span className="font-semibold text-[#e8f6ed]">{svc.name}</span>
                          <span className="font-mono text-[#4dff90] tabular-nums">
                            {svc.uptimePct.toFixed(2)}% · p95 {svc.p95Ms}ms
                          </span>
                        </div>
                        <div className="flex gap-[2px]">
                          {svc.days.map((d, i) => (
                            <span
                              key={i}
                              className={`h-4 flex-1 rounded-[2px] ${
                                d === "up" ? "bg-[#2dd46f]/85" : "bg-[#facc15]"
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live Runner Controls */}
                <div className="rounded-2xl border border-white/[0.07] bg-[#08100b] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-[12.5px] font-semibold text-[#e6f6ec]">
                      러너 플릿 실시간 제어
                    </span>
                    <span className="font-mono text-[11px] text-[#4dff90]">
                      {runners.filter((r) => r.status === "online").length}/{runners.length} Online
                    </span>
                  </div>
                  <div className="space-y-2">
                    {runners.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0c1610] px-3 py-2.5"
                      >
                        <div>
                          <div className="flex items-center gap-1.5 font-mono text-[12px] font-semibold text-white">
                            <CheckCircle2
                              className={`size-3.5 ${
                                r.status === "online" ? "text-[#3ef280]" : "text-[#6d8777]"
                              }`}
                            />
                            <span>{r.name}</span>
                          </div>
                          <div className="mt-0.5 font-mono text-[10.5px] text-[#789b85]">
                            {r.executor} · {r.activeJobs}/{r.maxJobs} 슬롯 · CPU {r.cpuPct}%
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleRunner(r.id)}
                          className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                            r.status === "online"
                              ? "border border-white/[0.12] bg-white/[0.05] text-[#d5e9dd] hover:border-[#facc15]/40 hover:text-[#fde047]"
                              : "os-cta-emerald"
                          }`}
                        >
                          {r.status === "online" ? <Pause className="size-3" /> : <Play className="size-3 fill-current" />}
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
