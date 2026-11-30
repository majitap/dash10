import React from "react"
import { AnimatePresence, motion } from "framer-motion"
import { CheckCircle2, AlertTriangle } from "lucide-react"
import { AnalyticsDrawer } from "./components/AnalyticsDrawer"
import { IsometricCluster3D } from "./components/IsometricCluster3D"
import { RightHudPanel } from "./components/RightHudPanel"
import {
  BottomControlPillBar,
  LeftToolRail,
  ModeNavigationPills,
  TopHeaderBar,
} from "./components/TopBarAndDock"
import { OpsOSProvider, useOpsOS } from "./store/OpsOSContext"

function OpsOSShell() {
  const { toast } = useOpsOS()

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#0b0e14] text-slate-100">
      {/* Subtle studio multi-tone top glow (Sky Blue + Indigo) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/4 h-72 w-[560px] rounded-full bg-indigo-500/[0.11] blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-[480px] rounded-full bg-sky-500/[0.08] blur-[130px]"
      />

      {/* Top OS Global Bar */}
      <TopHeaderBar />

      {/* Main Full-Bleed 3D OS Viewport + Floating Studio Glass HUD */}
      <main className="relative flex-1 overflow-hidden">
        <div className="absolute inset-0">
          <IsometricCluster3D />
        </div>

        {/* Floating Top-Left 5 Korean Mode Pills */}
        <div className="pointer-events-none absolute left-4 top-4 z-30 right-4 sm:right-auto">
          <ModeNavigationPills />
        </div>

        {/* Floating Left Vertical Tool Rail */}
        <div className="pointer-events-none absolute left-4 top-1/2 z-30 hidden -translate-y-1/2 sm:block">
          <LeftToolRail />
        </div>

        {/* Floating Right HUD Column */}
        <div className="pointer-events-none absolute bottom-4 right-4 top-[70px] sm:top-4 z-30 flex flex-col justify-start max-w-[calc(100%-32px)]">
          <RightHudPanel />
        </div>

        {/* Floating Bottom-Left 3D / Orbit / 2D Map / Live Pill Bar */}
        <div className="pointer-events-none absolute bottom-4 left-4 z-30">
          <BottomControlPillBar />
        </div>

        {/* Deep-Dive Slide-Over Analytics Drawer */}
        <AnalyticsDrawer />

        {/* Dynamic Bottom Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.22 }}
              className="pointer-events-none fixed bottom-5 left-1/2 z-50 -translate-x-1/2"
            >
              <div
                className={`flex items-center gap-2 rounded-full px-4.5 py-2.5 text-[13.5px] font-semibold shadow-2xl backdrop-blur-xl ${
                  toast.tone === "amber"
                    ? "border border-amber-400/45 bg-amber-950/92 text-amber-200"
                    : "border border-sky-400/40 bg-slate-900/94 text-sky-200"
                }`}
              >
                {toast.tone === "amber" ? (
                  <AlertTriangle className="size-4 shrink-0 text-amber-400" />
                ) : (
                  <CheckCircle2 className="size-4 shrink-0 text-sky-400" />
                )}
                <span>{toast.text}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <OpsOSProvider>
      <OpsOSShell />
    </OpsOSProvider>
  )
}
