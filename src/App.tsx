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
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#050907] text-[#eef5f0]">
      {/* Subtle outer ambient emerald vignette matching Arvora OS atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 h-72 w-[520px] rounded-full bg-[#22c55e]/[0.12] blur-[120px]"
      />

      {/* Top OS Global Bar */}
      <TopHeaderBar />

      {/* Main Full-Bleed 3D OS Viewport + Floating Glass HUD */}
      <main className="relative flex-1 overflow-hidden">
        {/* Full-bleed interactive 3D Isometric Digital Twin */}
        <div className="absolute inset-0">
          <IsometricCluster3D />
        </div>

        {/* Floating Top-Left 5-Mode Navigation Pill Bar */}
        <div className="pointer-events-none absolute left-4 top-4 z-30 right-4 sm:right-auto">
          <ModeNavigationPills />
        </div>

        {/* Floating Left Vertical Tool Rail */}
        <div className="pointer-events-none absolute left-4 top-1/2 z-30 hidden -translate-y-1/2 sm:block">
          <LeftToolRail />
        </div>

        {/* Floating Right HUD Column (Cluster 26/11 KPIs + Contextual Mode Card) */}
        <div className="pointer-events-none absolute bottom-4 right-4 top-[64px] sm:top-4 z-30 flex flex-col justify-start max-w-[calc(100%-32px)]">
          <RightHudPanel />
        </div>

        {/* Floating Bottom-Left 3D / Orbit / 2D Map / Live Pill Bar */}
        <div className="pointer-events-none absolute bottom-4 left-4 z-30">
          <BottomControlPillBar />
        </div>

        {/* Deep-Dive Slide-Over Analytics Drawer */}
        <AnalyticsDrawer />

        {/* Dynamic Emerald Toast Pill */}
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
                className={`flex items-center gap-2 rounded-full px-4 py-2 text-[12px] font-medium shadow-2xl backdrop-blur-xl ${
                  toast.tone === "amber"
                    ? "border border-[#facc15]/40 bg-[#171306]/95 text-[#fde047]"
                    : "border border-[#3ef280]/40 bg-[#08150d]/95 text-[#6bffa3]"
                }`}
              >
                {toast.tone === "amber" ? (
                  <AlertTriangle className="size-3.5 shrink-0" />
                ) : (
                  <CheckCircle2 className="size-3.5 shrink-0" />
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
