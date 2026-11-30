export type OSMode = "overview" | "resources" | "incidents" | "pipelines" | "governance"
export type DrawerTab = null | "productivity" | "radar" | "dag" | "uptime"

export interface ClusterSector {
  id: string
  code: string
  name: string
  role: string
  zoneLabel: string
  accentHex: string // Distinct architectural color per node!
  deepHex: string
  gridX: number
  gridZ: number
  width: number
  depth: number
  cpuPct: number
  memPct: number
  diskPct: number
  ioWaitPct: number
  errorRatePct: number
  healthIndex: number
  throughputScore: number
  podsActive: number
  podsMax: number
  status: "healthy" | "warning" | "critical"
}

export interface RunnerUnit {
  id: string
  name: string
  executor: "Kubernetes" | "Docker+GPU" | "Shell"
  region: string
  activeJobs: number
  maxJobs: number
  cpuPct: number
  status: "online" | "paused" | "restarting"
}

export interface PipelineStage {
  name: string
  status: "success" | "running" | "failed" | "pending"
  durationSec: number
}

export interface PipelineShuttle {
  id: string
  project: string
  branch: string
  author: string
  commitMsg: string
  status: "running" | "success" | "failed"
  progressPct: number
  etaMin: number
  durationLabel: string
  runner: string
  startedAt: string
  stages: PipelineStage[]
  logLines: string[]
}

export interface GovernanceRequest {
  id: string
  code: string
  title: string
  requester: string
  team: string
  scope: string
  riskLevel: "high" | "medium" | "low"
  impactValue: string
  summaryLines: { label: string; value: string }[]
  status: "pending" | "approved"
  signedBy?: string
  signedAt?: string
}

export interface TeamMetric {
  id: string
  name: string
  members: number
  impactScore: number
  deploys30d: number
  reviewHours: number
  featurePct: number
  stabilityPct: number
  securityPct: number
  mvp: string
}

export interface EngineerProfile {
  id: string
  name: string
  team: string
  role: string
  impactScore: number
  reviewScore: number
  deploys30d: number
  codeSurvivalPct: number
  nightCommitPct: number
  trivialCommitPct: number
  quadrant: "ace" | "unsung" | "solo" | "quiet"
  note: string
}

export interface ServiceUptime {
  id: string
  name: string
  uptimePct: number
  p95Ms: number
  days: ("up" | "degraded" | "down")[]
}

export const INITIAL_SECTORS: ClusterSector[] = [
  {
    id: "sec-01",
    code: "노드 01",
    name: "k8s-prod-01",
    role: "웹 · API 코어",
    zoneLabel: "노드 01 · 웹/API 코어",
    accentHex: "#38bdf8", // Sky Blue
    deepHex: "#0369a1",
    gridX: -3.2,
    gridZ: -2.0,
    width: 2.6,
    depth: 2.3,
    cpuPct: 58,
    memPct: 64,
    diskPct: 48,
    ioWaitPct: 4,
    errorRatePct: 0.08,
    healthIndex: 0.94,
    throughputScore: 4.3,
    podsActive: 18,
    podsMax: 24,
    status: "healthy",
  },
  {
    id: "sec-02",
    code: "노드 02",
    name: "runner-k8s-apne2",
    role: "CI/CD 러너 A",
    zoneLabel: "노드 02 · CI 러너 A",
    accentHex: "#818cf8", // Soft Indigo
    deepHex: "#4338ca",
    gridX: 0.0,
    gridZ: -2.0,
    width: 2.6,
    depth: 2.3,
    cpuPct: 71,
    memPct: 69,
    diskPct: 52,
    ioWaitPct: 6,
    errorRatePct: 0.12,
    healthIndex: 0.91,
    throughputScore: 3.8,
    podsActive: 16,
    podsMax: 24,
    status: "healthy",
  },
  {
    id: "sec-03",
    code: "노드 03",
    name: "pg-primary-01",
    role: "PostgreSQL HA",
    zoneLabel: "노드 03 · 메인 DB",
    accentHex: "#2dd4bf", // Calm Teal
    deepHex: "#0f766e",
    gridX: -3.2,
    gridZ: 0.8,
    width: 2.6,
    depth: 2.3,
    cpuPct: 62,
    memPct: 78,
    diskPct: 66,
    ioWaitPct: 8,
    errorRatePct: 0.04,
    healthIndex: 0.96,
    throughputScore: 4.1,
    podsActive: 12,
    podsMax: 16,
    status: "healthy",
  },
  {
    id: "sec-04",
    code: "노드 04",
    name: "gitaly-02",
    role: "Git 저장소 샤드",
    zoneLabel: "노드 04 · gitaly-02",
    accentHex: "#34d399", // Healed Emerald (Amber/Coral when stressed!)
    deepHex: "#047857",
    gridX: 0.0,
    gridZ: 0.8,
    width: 2.6,
    depth: 2.3,
    cpuPct: 91,
    memPct: 86,
    diskPct: 84,
    ioWaitPct: 24,
    errorRatePct: 14,
    healthIndex: 0.61,
    throughputScore: 2.7,
    podsActive: 15,
    podsMax: 16,
    status: "warning",
  },
  {
    id: "sec-05",
    code: "노드 05",
    name: "runner-gpu-01",
    role: "AI · GPU 빌드",
    zoneLabel: "노드 05 · AI/GPU 빌드",
    accentHex: "#c084fc", // Soft Purple
    deepHex: "#7e22ce",
    gridX: 3.2,
    gridZ: -0.6,
    width: 2.5,
    depth: 2.3,
    cpuPct: 67,
    memPct: 72,
    diskPct: 59,
    ioWaitPct: 5,
    errorRatePct: 0.09,
    healthIndex: 0.89,
    throughputScore: 3.7,
    podsActive: 10,
    podsMax: 16,
    status: "healthy",
  },
  {
    id: "sec-06",
    code: "노드 06",
    name: "redis-registry-01",
    role: "캐시 · 레지스트리",
    zoneLabel: "노드 06 · 캐시/레지스트리",
    accentHex: "#fb923c", // Warm Coral Orange
    deepHex: "#c2410c",
    gridX: 3.2,
    gridZ: 2.2,
    width: 2.5,
    depth: 2.2,
    cpuPct: 44,
    memPct: 56,
    diskPct: 61,
    ioWaitPct: 3,
    errorRatePct: 0.02,
    healthIndex: 0.97,
    throughputScore: 3.4,
    podsActive: 14,
    podsMax: 18,
    status: "healthy",
  },
]

export const INITIAL_RUNNERS: RunnerUnit[] = [
  { id: "r-1", name: "k8s-prod-apne2-01", executor: "Kubernetes", region: "서울-A", activeJobs: 14, maxJobs: 24, cpuPct: 62, status: "online" },
  { id: "r-2", name: "k8s-prod-apne2-02", executor: "Kubernetes", region: "서울-B", activeJobs: 12, maxJobs: 24, cpuPct: 55, status: "online" },
  { id: "r-3", name: "gpu-ml-runner-01", executor: "Docker+GPU", region: "서울-C", activeJobs: 8, maxJobs: 12, cpuPct: 78, status: "online" },
  { id: "r-4", name: "sec-scanner-01", executor: "Kubernetes", region: "서울-A", activeJobs: 11, maxJobs: 16, cpuPct: 64, status: "online" },
  { id: "r-5", name: "release-deployer-01", executor: "Shell", region: "서울-B", activeJobs: 6, maxJobs: 10, cpuPct: 48, status: "online" },
  { id: "r-6", name: "edge-arm64-01", executor: "Kubernetes", region: "서울-C", activeJobs: 8, maxJobs: 12, cpuPct: 51, status: "online" },
]

export const INITIAL_PIPELINES: PipelineShuttle[] = [
  {
    id: "#48924",
    project: "platform/gateway-api",
    branch: "main",
    author: "김도윤",
    commitMsg: "feat(edge): 제로카피 gRPC 라우팅 풀 및 장애 우회 가드",
    status: "running",
    progressPct: 68,
    etaMin: 3,
    durationLabel: "2분 41초",
    runner: "k8s-prod-apne2-01",
    startedAt: "방금 전",
    stages: [
      { name: "빌드", status: "success", durationSec: 46 },
      { name: "단위 테스트", status: "success", durationSec: 68 },
      { name: "보안 스캔", status: "running", durationSec: 47 },
      { name: "카나리 배포", status: "pending", durationSec: 0 },
    ],
    logLines: [
      "[02:31:08] 러너 k8s-prod-apne2-01 잡 #991842 할당 완료",
      "[02:31:12] gitaly-02에서 소스 트리 체크아웃 (depth=1)...",
      "[02:31:54] Docker 레이어 캐시 적중률 94.2% — 레지스트리 푸시 완료",
      "[02:33:02] go test ./... 전체 통과 (418/418 케이스)",
      "[02:33:49] Semgrep + Trivy 컨테이너 취약점 분석 진행 중 (68%)...",
    ],
  },
  {
    id: "#48921",
    project: "billing/ledger-core",
    branch: "release/v4.12",
    author: "박서연",
    commitMsg: "fix(gitaly): pack-objects 락 타임아웃 재시도 보강",
    status: "failed",
    progressPct: 52,
    etaMin: 0,
    durationLabel: "4분 18초",
    runner: "k8s-prod-apne2-02",
    startedAt: "11분 전",
    stages: [
      { name: "빌드", status: "success", durationSec: 52 },
      { name: "통합 테스트", status: "failed", durationSec: 184 },
      { name: "보안 스캔", status: "pending", durationSec: 0 },
      { name: "운영 배포", status: "pending", durationSec: 0 },
    ],
    logLines: [
      "[02:20:04] billing/ledger-core@release/v4.12 체크아웃 완료",
      "[02:20:56] 아티팩트 ledger-core:4.12.0-rc3 빌드 검증 성공",
      "[02:23:19] WARN: gitaly-02 RPC 지연 1,840ms 감지 (기준 500ms 초과)",
      "[02:24:00] ERROR: integration_lock_test 샤드 커밋 대기 타임아웃",
      "[02:24:01] 잡 실패(exit 1) — gitaly-02 복구 후 즉시 재실행 가능",
    ],
  },
  {
    id: "#48919",
    project: "ml/fraud-ranker",
    branch: "main",
    author: "이준호",
    commitMsg: "perf(cuda): FP16 추론 커널 최적화 (p99 -22%)",
    status: "success",
    progressPct: 100,
    etaMin: 0,
    durationLabel: "5분 04초",
    runner: "gpu-ml-runner-01",
    startedAt: "24분 전",
    stages: [
      { name: "빌드", status: "success", durationSec: 92 },
      { name: "GPU 벤치", status: "success", durationSec: 121 },
      { name: "보안 스캔", status: "success", durationSec: 44 },
      { name: "운영 배포", status: "success", durationSec: 47 },
    ],
    logLines: [
      "[02:06:11] gpu-ml-runner-01 (NVIDIA L40S) 할당 완료",
      "[02:09:44] P99 추론 지연 개선: 18.4ms -> 14.3ms",
      "[02:11:15] 카나리 검증 100% 정상 — 프로덕션 승격 완료",
    ],
  },
  {
    id: "#48916",
    project: "web/console-next",
    branch: "feat/3d-telemetry",
    author: "최유진",
    commitMsg: "ui(telemetry): 실시간 3D 토폴로지 관제 오버레이 개선",
    status: "success",
    progressPct: 100,
    etaMin: 0,
    durationLabel: "1분 58초",
    runner: "edge-arm64-01",
    startedAt: "41분 전",
    stages: [
      { name: "타입 검사", status: "success", durationSec: 21 },
      { name: "프로덕션 빌드", status: "success", durationSec: 34 },
      { name: "브라우저 E2E", status: "success", durationSec: 45 },
      { name: "CDN 동기화", status: "success", durationSec: 18 },
    ],
    logLines: [
      "[01:51:00] TypeScript 검사 오류 0건",
      "[01:51:55] 번들 용량 84.2 kB gzipped (-6.4%)",
      "[01:52:58] 글로벌 엣지 CDN 12개 리전 반영 완료",
    ],
  },
]

export const INITIAL_GOVERNANCE_REQUESTS: GovernanceRequest[] = [
  {
    id: "gov-01",
    code: "REL-26/11",
    title: "운영 버전 무중단 업그레이드 · v18.5.2",
    requester: "박서연 (SRE 리드)",
    team: "플랫폼 코어",
    scope: "GitLab 무중단 롤링 업그레이드 및 Gitaly 자동 리밸런싱",
    riskLevel: "high",
    impactValue: "99.98% SLA",
    summaryLines: [
      { label: "대상 클러스터", value: "서울 운영 HA · 노드 6대" },
      { label: "배포 일정", value: "오늘 03:00 KST (무중단)" },
      { label: "2차 보안 검증", value: "보안팀 정민재 승인 완료" },
    ],
    status: "pending",
  },
  {
    id: "gov-02",
    code: "IAM-904",
    title: "운영 배포 토큰 발급 · billing-core",
    requester: "김도윤 (스태프 엔지니어)",
    team: "결제 · 정산",
    scope: "Maintainer 24시간 임시 권한 승격 (보호 태그)",
    riskLevel: "medium",
    impactValue: "24시간 한정",
    summaryLines: [
      { label: "대상 저장소", value: "billing/ledger-core" },
      { label: "정책 검증", value: "SOC2 2인 승인 기준 충족" },
      { label: "자동 회수", value: "승인 후 24시간 뒤 자동 만료" },
    ],
    status: "pending",
  },
]

export const TEAM_METRICS: TeamMetric[] = [
  { id: "t1", name: "플랫폼 코어", members: 14, impactScore: 94, deploys30d: 312, reviewHours: 1.8, featurePct: 52, stabilityPct: 33, securityPct: 15, mvp: "김도윤" },
  { id: "t2", name: "결제 · 정산", members: 11, impactScore: 89, deploys30d: 248, reviewHours: 2.1, featurePct: 48, stabilityPct: 37, securityPct: 15, mvp: "박서연" },
  { id: "t3", name: "AI · 데이터", members: 9, impactScore: 86, deploys30d: 194, reviewHours: 2.6, featurePct: 68, stabilityPct: 20, securityPct: 12, mvp: "이준호" },
  { id: "t4", name: "프론트엔드", members: 10, impactScore: 84, deploys30d: 276, reviewHours: 1.5, featurePct: 62, stabilityPct: 26, securityPct: 12, mvp: "최유진" },
  { id: "t5", name: "보안 · SRE", members: 7, impactScore: 91, deploys30d: 162, reviewHours: 1.4, featurePct: 24, stabilityPct: 42, securityPct: 34, mvp: "정민재" },
]

export const ENGINEER_PROFILES: EngineerProfile[] = [
  { id: "e1", name: "김도윤", team: "플랫폼 코어", role: "스태프 SRE", impactScore: 95, reviewScore: 91, deploys30d: 44, codeSurvivalPct: 96, nightCommitPct: 8, trivialCommitPct: 4, quadrant: "ace", note: "프로덕션 배포 1위 · 리뷰 응답 1.2시간" },
  { id: "e2", name: "박서연", team: "결제 · 정산", role: "백엔드 리드", impactScore: 91, reviewScore: 88, deploys30d: 39, codeSurvivalPct: 94, nightCommitPct: 11, trivialCommitPct: 5, quadrant: "ace", note: "장애 복구 주도 · 고난도 PR 머지" },
  { id: "e3", name: "정민재", team: "보안 · SRE", role: "보안 엔지니어", impactScore: 82, reviewScore: 95, deploys30d: 28, codeSurvivalPct: 97, nightCommitPct: 6, trivialCommitPct: 3, quadrant: "ace", note: "팀 전체 리뷰 1위 · 취약점 14건 사전 차단" },
  { id: "e4", name: "최유진", team: "프론트엔드", role: "시니어 FE", impactScore: 87, reviewScore: 84, deploys30d: 41, codeSurvivalPct: 92, nightCommitPct: 9, trivialCommitPct: 6, quadrant: "ace", note: "디자인 시스템 및 3D 관제 UI 리드" },
  { id: "e5", name: "한지민", team: "플랫폼 코어", role: "시니어 BE", impactScore: 49, reviewScore: 90, deploys30d: 16, codeSurvivalPct: 95, nightCommitPct: 5, trivialCommitPct: 4, quadrant: "unsung", note: "언성 히어로 — 신입 온보딩·심층 리뷰 전담" },
  { id: "e6", name: "오세훈", team: "보안 · SRE", role: "인프라 엔지니어", impactScore: 46, reviewScore: 83, deploys30d: 14, codeSurvivalPct: 93, nightCommitPct: 7, trivialCommitPct: 5, quadrant: "unsung", note: "언성 히어로 — CI 러너 안정화·문서화 기여" },
  { id: "e7", name: "이준호", team: "AI · 데이터", role: "ML 엔지니어", impactScore: 88, reviewScore: 42, deploys30d: 35, codeSurvivalPct: 91, nightCommitPct: 34, trivialCommitPct: 6, quadrant: "solo", note: "야간·주말 커밋 34% — 번아웃 주의 신호" },
  { id: "e8", name: "강태우", team: "결제 · 정산", role: "백엔드 엔지니어", impactScore: 76, reviewScore: 34, deploys30d: 29, codeSurvivalPct: 84, nightCommitPct: 29, trivialCommitPct: 8, quadrant: "solo", note: "단독 배포 비중 높음 · 크로스 리뷰 분산 권고" },
  { id: "e9", name: "윤재혁", team: "프론트엔드", role: "FE 엔지니어", impactScore: 28, reviewScore: 26, deploys30d: 5, codeSurvivalPct: 68, nightCommitPct: 4, trivialCommitPct: 41, quadrant: "quiet", note: "공백·포맷성 허수 커밋 41% + 10초 미만 승인 감지" },
  { id: "e10", name: "서현우", team: "AI · 데이터", role: "데이터 엔지니어", impactScore: 22, reviewScore: 19, deploys30d: 3, codeSurvivalPct: 79, nightCommitPct: 2, trivialCommitPct: 12, quadrant: "quiet", note: "최근 14일 머지 1건 · 1:1 블로커 점검 필요" },
]

function make90Days(seed: number, degradedIndices: number[]): ("up" | "degraded" | "down")[] {
  return Array.from({ length: 45 }, (_, i) => {
    if (degradedIndices.includes(i)) return i === 44 && seed === 4 ? "degraded" : "degraded"
    return "up"
  })
}

export const SERVICE_UPTIMES: ServiceUptime[] = [
  { id: "u1", name: "GitLab 웹 / API", uptimePct: 99.99, p95Ms: 84, days: make90Days(1, []) },
  { id: "u2", name: "Gitaly RPC 클러스터", uptimePct: 99.91, p95Ms: 412, days: make90Days(4, [18, 43, 44]) },
  { id: "u3", name: "CI/CD 러너 플릿", uptimePct: 99.97, p95Ms: 118, days: make90Days(2, [31]) },
  { id: "u4", name: "컨테이너 레지스트리", uptimePct: 100.0, p95Ms: 62, days: make90Days(3, []) },
  { id: "u5", name: "PostgreSQL HA", uptimePct: 99.99, p95Ms: 19, days: make90Days(5, []) },
]

export const DAILY_THROUGHPUT = [
  { day: "11/17", pipelines: 2140, successPct: 96.4 },
  { day: "11/19", pipelines: 2260, successPct: 97.1 },
  { day: "11/21", pipelines: 2190, successPct: 96.8 },
  { day: "11/23", pipelines: 2310, successPct: 97.5 },
  { day: "11/25", pipelines: 2285, successPct: 97.2 },
  { day: "11/27", pipelines: 2345, successPct: 97.9 },
  { day: "11/29", pipelines: 2380, successPct: 97.4 },
  { day: "12/01", pipelines: 2412, successPct: 98.2 },
]
