import React, { useEffect, useRef, useState } from "react"
import * as THREE from "three"
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js"
import { OSMode } from "../data/opsData"
import { useOpsOS } from "../store/OpsOSContext"

interface ProjectedTag {
  id: string
  x: number
  y: number
  visible: boolean
  label: string
  sublabel?: string
  accentHex: string
  warn?: boolean
}

interface CameraPreset {
  pos: [number, number, number]
  target: [number, number, number]
}

const CAMERA_PRESETS: Record<OSMode, CameraPreset> = {
  overview: { pos: [-9.3, 9.9, 12.2], target: [1.85, 0.15, 0.3] },
  resources: { pos: [-8.8, 11.0, 12.1], target: [1.95, 0.9, 0.25] },
  incidents: { pos: [-2.1, 4.7, 6.0], target: [1.05, 0.35, 0.8] },
  pipelines: { pos: [-4.4, 5.9, 8.8], target: [1.55, 0.4, -0.4] },
  governance: { pos: [-0.7, 4.8, 5.0], target: [2.5, 1.45, -2.5] },
}

const CAMERA_2D_PRESET: CameraPreset = {
  pos: [1.7, 17.6, 0.5],
  target: [1.7, 0, 0.1],
}

function createRadialGlowTexture(innerRgba: string, midRgba: string): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext("2d")!
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  grad.addColorStop(0, innerRgba)
  grad.addColorStop(0.38, midRgba)
  grad.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

function createWhiteVerticalFadeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas")
  canvas.width = 64
  canvas.height = 256
  const ctx = canvas.getContext("2d")!
  const grad = ctx.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, "rgba(255,255,255,0.92)")
  grad.addColorStop(0.45, "rgba(255,255,255,0.48)")
  grad.addColorStop(1, "rgba(255,255,255,0.02)")
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 64, 256)
  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

// Multi-color studio telemetry screen texture (Sky Blue, Indigo, Teal, Purple, Coral)
function createHoloScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas")
  canvas.width = 512
  canvas.height = 320
  const ctx = canvas.getContext("2d")!

  const bg = ctx.createLinearGradient(0, 0, 512, 320)
  bg.addColorStop(0, "rgba(30, 41, 66, 0.92)")
  bg.addColorStop(0.5, "rgba(24, 34, 58, 0.86)")
  bg.addColorStop(1, "rgba(35, 28, 60, 0.86)")
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 512, 320)

  // Crisp top studio frame line
  ctx.strokeStyle = "rgba(148, 197, 255, 0.55)"
  ctx.lineWidth = 4
  ctx.strokeRect(4, 4, 504, 312)

  ctx.fillStyle = "#f8fafc"
  ctx.font = "700 22px 'NanumSquareNeoVariable', 'Nanum Gothic', sans-serif"
  ctx.fillText("깃랩 관제 · 서울 운영 클러스터", 28, 48)

  const lineColors = ["#38bdf8", "#818cf8", "#2dd4bf", "#c084fc", "#fb923c", "#34d399"]
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = lineColors[i]
    ctx.globalAlpha = 0.78
    const w = 160 + ((i * 73) % 240)
    ctx.fillRect(28, 76 + i * 26, w, 10)
  }
  ctx.globalAlpha = 1

  // Multi-colored vertical bar chart across bottom
  for (let i = 0; i < 16; i++) {
    const h = 28 + ((i * 31) % 66)
    ctx.fillStyle = lineColors[i % lineColors.length]
    ctx.globalAlpha = 0.88
    ctx.fillRect(28 + i * 28, 294 - h, 18, h)
  }
  ctx.globalAlpha = 1

  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

export function IsometricCluster3D() {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const {
    mode,
    viewDim,
    orbitEnabled,
    sectors,
    selectedSectorId,
    setSelectedSectorId,
    hoveredSectorId,
    setHoveredSectorId,
    healingPhase,
    healProgress,
    pipelines,
  } = useOpsOS()

  const [projectedTags, setProjectedTags] = useState<ProjectedTag[]>([])
  const [webglError, setWebglError] = useState(false)

  const stateRef = useRef({
    mode,
    viewDim,
    orbitEnabled,
    sectors,
    selectedSectorId,
    hoveredSectorId,
    healingPhase,
    healProgress,
    activePipeline: pipelines[0],
  })

  useEffect(() => {
    stateRef.current = {
      mode,
      viewDim,
      orbitEnabled,
      sectors,
      selectedSectorId,
      hoveredSectorId,
      healingPhase,
      healProgress,
      activePipeline: pipelines[0],
    }
  }, [mode, viewDim, orbitEnabled, sectors, selectedSectorId, hoveredSectorId, healingPhase, healProgress, pipelines])

  const transitionLockRef = useRef({ active: true, startTime: 0 })
  useEffect(() => {
    transitionLockRef.current = { active: true, startTime: performance.now() }
  }, [mode, viewDim])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      })
    } catch {
      setWebglError(true)
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x0b0e14, 0.022)

    const camera = new THREE.PerspectiveCamera(
      34,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      100
    )
    camera.position.set(...CAMERA_PRESETS.overview.pos)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.06
    controls.maxPolarAngle = Math.PI / 2.22
    controls.minPolarAngle = 0.08
    controls.minDistance = 4.5
    controls.maxDistance = 24
    controls.target.set(...CAMERA_PRESETS.overview.target)

    const onControlStart = () => {
      transitionLockRef.current.active = false
    }
    controls.addEventListener("start", onControlStart)

    // Refined Architectural Studio Lighting (Warm key + Cool Sky rim + Soft Indigo fill)
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.72)
    scene.add(ambient)

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.45)
    keyLight.position.set(-9, 15, 8)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.9)
    rimLight.position.set(11, 7, -10)
    scene.add(rimLight)

    const coreGlowLight = new THREE.PointLight(0x60a5fa, 1.9, 14, 1.5)
    coreGlowLight.position.set(1.6, 2.3, -2.9)
    scene.add(coreGlowLight)

    const incidentLight = new THREE.PointLight(0xfbbf24, 1.7, 6.5, 1.5)
    incidentLight.position.set(0.0, 1.8, 0.8)
    scene.add(incidentLight)

    const islandGroup = new THREE.Group()
    scene.add(islandGroup)

    // 1. UNDER-ISLAND AMBIENT MULTI-TONE SLATE-INDIGO STUDIO GLOW
    const floorGlowTex = createRadialGlowTexture(
      "rgba(99, 102, 241, 0.24)",
      "rgba(56, 189, 248, 0.11)"
    )
    const floorGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(19, 15),
      new THREE.MeshBasicMaterial({
        map: floorGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    floorGlow.rotation.x = -Math.PI / 2
    floorGlow.position.set(0, -0.58, 0)
    islandGroup.add(floorGlow)

    // 2. ARCHITECTURAL GRAPHITE-SLATE FLOATING ISLAND BASE
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x151923,
      roughness: 0.72,
      metalness: 0.28,
    })
    const baseSlab = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.68, 8.6), baseMat)
    baseSlab.position.set(0.0, -0.34, 0.0)
    islandGroup.add(baseSlab)

    const trimLine = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(10.84, 0.04, 8.64)),
      new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.24 })
    )
    trimLine.position.set(0, 0.01, 0)
    islandGroup.add(trimLine)

    // Clean Conduit Roads dividing sectors
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x1d2332,
      roughness: 0.58,
      metalness: 0.35,
    })
    const roadH = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.05, 0.42), roadMat)
    roadH.position.set(0, 0.02, -0.55)
    islandGroup.add(roadH)

    const roadV = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 8.2), roadMat)
    roadV.position.set(-1.6, 0.02, 0)
    islandGroup.add(roadV)

    const roadV2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 8.2), roadMat)
    roadV2.position.set(1.6, 0.02, 0)
    islandGroup.add(roadV2)

    // Crisp Sky-Blue & Violet Optical Conduit Lines
    const fiberH = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 0.02, 0.055),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 })
    )
    fiberH.position.set(0, 0.055, -0.55)
    islandGroup.add(fiberH)

    const fiberV = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.02, 7.4),
      new THREE.MeshBasicMaterial({ color: 0x818cf8, transparent: true, opacity: 0.72 })
    )
    fiberV.position.set(1.6, 0.055, 0)
    islandGroup.add(fiberV)

    // 3. THREE BRUSHED TITANIUM STORAGE SILOS WITH MULTI-COLOR STATUS RINGS
    const siloGroup = new THREE.Group()
    siloGroup.position.set(-3.3, 0, -3.55)
    const siloConfigs = [
      { x: -0.75, z: 0.1, h: 1.55, r: 0.36, ringHex: 0x38bdf8 },
      { x: 0.0, z: -0.1, h: 1.85, r: 0.42, ringHex: 0x818cf8 },
      { x: 0.78, z: 0.15, h: 1.35, r: 0.34, ringHex: 0x2dd4bf },
    ]
    const siloBodyMat = new THREE.MeshStandardMaterial({
      color: 0xdbe4f0,
      emissive: 0x1e293b,
      emissiveIntensity: 0.32,
      roughness: 0.32,
      metalness: 0.6,
    })
    const siloCapMat = new THREE.MeshStandardMaterial({
      color: 0x2a3244,
      roughness: 0.38,
      metalness: 0.72,
    })
    siloConfigs.forEach((sc) => {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(sc.r, sc.r * 1.03, sc.h, 24), siloBodyMat)
      body.position.set(sc.x, sc.h / 2, sc.z)
      siloGroup.add(body)

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(sc.r * 0.72, sc.r * 1.02, 0.18, 24), siloCapMat)
      cap.position.set(sc.x, sc.h + 0.09, sc.z)
      siloGroup.add(cap)

      const glowRing = new THREE.Mesh(
        new THREE.TorusGeometry(sc.r * 1.01, 0.026, 8, 28),
        new THREE.MeshBasicMaterial({ color: sc.ringHex, transparent: true, opacity: 0.95 })
      )
      glowRing.rotation.x = Math.PI / 2
      glowRing.position.set(sc.x, sc.h * 0.78, sc.z)
      siloGroup.add(glowRing)
    })
    islandGroup.add(siloGroup)

    // 4. MULTI-COLOR HOLOGRAPHIC COMMAND CORE & LAYERED GLASS SHEETS
    const holoGroup = new THREE.Group()
    holoGroup.position.set(1.6, 0, -2.9)

    const holoPedestal = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.45, 1.35),
      new THREE.MeshStandardMaterial({ color: 0x1e2536, roughness: 0.48, metalness: 0.62 })
    )
    holoPedestal.position.y = 0.225
    holoGroup.add(holoPedestal)

    const holoScreenTex = createHoloScreenTexture()
    const holoScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 1.15),
      new THREE.MeshBasicMaterial({
        map: holoScreenTex,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
      })
    )
    holoScreen.position.set(0, 1.28, 0)
    holoGroup.add(holoScreen)

    const layerColors = [0x38bdf8, 0x818cf8, 0xc084fc]
    const holoLayers: THREE.Mesh[] = []
    for (let i = 0; i < 3; i++) {
      const layer = new THREE.Mesh(
        new THREE.PlaneGeometry(1.58 - i * 0.12, 0.88 - i * 0.06),
        new THREE.MeshBasicMaterial({
          map: holoScreenTex,
          color: layerColors[i],
          transparent: true,
          opacity: 0.2,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
      layer.position.set(0, 1.28 + i * 0.14, 0.18 + i * 0.22)
      holoGroup.add(layer)
      holoLayers.push(layer)
    }

    const holoAura = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 2.4),
      new THREE.MeshBasicMaterial({
        map: createRadialGlowTexture("rgba(96, 165, 250, 0.42)", "rgba(129, 140, 248, 0.14)"),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    holoAura.position.set(0, 1.28, -0.06)
    holoGroup.add(holoAura)
    islandGroup.add(holoGroup)

    // 5. SIX MULTI-COLOR CLUSTER SECTORS + INDIVIDUAL COLORED HOLOGRAPHIC PILLARS
    const clickablePads: THREE.Mesh[] = []
    const sectorPadBorders: THREE.LineSegments[] = []
    const sectorBladeMeshes: {
      sectorId: string
      mesh: THREE.InstancedMesh
      cols: number
      rows: number
      originX: number
      originZ: number
      stepX: number
      stepZ: number
      accentColor: THREE.Color
      deepColor: THREE.Color
      hoverLift: number
    }[] = []

    const pillarMeshes: {
      sectorId: string
      column: THREE.Mesh
      cap: THREE.Mesh
      baseGlow: THREE.Mesh
      baseX: number
      baseZ: number
      currentHeight: number
      accentColor: THREE.Color
    }[] = []

    const whiteBeamTex = createWhiteVerticalFadeTexture()
    const bladeGeo = new THREE.BoxGeometry(0.16, 0.24, 0.16)
    const dummy = new THREE.Object3D()
    const tempColor = new THREE.Color()
    const whiteTint = new THREE.Color(0xffffff)
    const emeraldColor = new THREE.Color(0x34d399)
    const amberColor = new THREE.Color(0xfbbf24)
    const coralWarnColor = new THREE.Color(0xf97316)

    stateRef.current.sectors.forEach((sec) => {
      const accentColor = new THREE.Color(sec.accentHex)
      const deepColor = new THREE.Color(sec.deepHex)

      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(sec.width, 0.08, sec.depth),
        new THREE.MeshStandardMaterial({ color: 0x111520, roughness: 0.72, metalness: 0.3 })
      )
      pad.position.set(sec.gridX, 0.04, sec.gridZ)
      pad.userData = { sectorId: sec.id }
      islandGroup.add(pad)
      clickablePads.push(pad)

      const border = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(sec.width + 0.03, 0.09, sec.depth + 0.03)),
        new THREE.LineBasicMaterial({
          color: sec.status === "warning" ? 0xfbbf24 : accentColor.getHex(),
          transparent: true,
          opacity: sec.status === "warning" ? 0.75 : 0.36,
        })
      )
      border.position.set(sec.gridX, 0.05, sec.gridZ)
      islandGroup.add(border)
      sectorPadBorders.push(border)

      const cols = 9
      const rows = 7
      const count = cols * rows
      const bladeMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x1e293b,
        emissiveIntensity: 0.55,
        roughness: 0.32,
        metalness: 0.28,
      })
      const instMesh = new THREE.InstancedMesh(bladeGeo, bladeMat, count)
      const stepX = (sec.width - 0.38) / (cols - 1)
      const stepZ = (sec.depth - 0.38) / (rows - 1)
      const originX = sec.gridX - (sec.width - 0.38) / 2
      const originZ = sec.gridZ - (sec.depth - 0.38) / 2

      let idx = 0
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          dummy.position.set(originX + c * stepX, 0.16, originZ + r * stepZ)
          dummy.scale.set(1, 0.8 + ((c * 7 + r * 13) % 5) * 0.12, 1)
          dummy.updateMatrix()
          instMesh.setMatrixAt(idx, dummy.matrix)
          instMesh.setColorAt(idx, sec.status === "warning" ? amberColor : accentColor)
          idx++
        }
      }
      instMesh.instanceMatrix.needsUpdate = true
      if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true
      islandGroup.add(instMesh)

      sectorBladeMeshes.push({
        sectorId: sec.id,
        mesh: instMesh,
        cols,
        rows,
        originX,
        originZ,
        stepX,
        stepZ,
        accentColor,
        deepColor,
        hoverLift: 0,
      })

      // Rising 3D Colored Translucent Pillar (distinct color per sector!)
      const pillarGeo = new THREE.BoxGeometry(0.66, 1, 0.66)
      pillarGeo.translate(0, 0.5, 0)
      const pillarMat = new THREE.MeshBasicMaterial({
        map: whiteBeamTex,
        color: sec.status === "warning" ? 0xfbbf24 : accentColor.getHex(),
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
      const column = new THREE.Mesh(pillarGeo, pillarMat)
      column.position.set(sec.gridX, 0.1, sec.gridZ)
      column.scale.set(1, 0.01, 1)
      islandGroup.add(column)

      const capColor = accentColor.clone().lerp(whiteTint, 0.55)
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.06, 0.68),
        new THREE.MeshBasicMaterial({
          color: sec.status === "warning" ? 0xfef08a : capColor.getHex(),
          transparent: true,
          opacity: 0.0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
      cap.position.set(sec.gridX, 0.1, sec.gridZ)
      islandGroup.add(cap)

      const baseGlow = new THREE.Mesh(
        new THREE.PlaneGeometry(2.0, 2.0),
        new THREE.MeshBasicMaterial({
          map: floorGlowTex,
          color: accentColor,
          transparent: true,
          opacity: 0.0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
      baseGlow.rotation.x = -Math.PI / 2
      baseGlow.position.set(sec.gridX, 0.11, sec.gridZ)
      islandGroup.add(baseGlow)

      pillarMeshes.push({
        sectorId: sec.id,
        column,
        cap,
        baseGlow,
        baseX: sec.gridX,
        baseZ: sec.gridZ,
        currentHeight: 0.01,
        accentColor,
      })
    })

    // 6. AUTONOMOUS TITANIUM 3D SCANNER DRONE + VOLUMETRIC BEAM
    const droneGroup = new THREE.Group()
    droneGroup.position.set(0.0, 1.55, 0.8)

    const droneBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.1, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.24 })
    )
    droneGroup.add(droneBody)

    const droneCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    )
    droneCore.position.y = -0.05
    droneGroup.add(droneCore)

    const rotorOffsets: [number, number][] = [
      [-0.28, -0.22],
      [0.28, -0.22],
      [-0.28, 0.22],
      [0.28, 0.22],
    ]
    const rotors: THREE.Mesh[] = []
    rotorOffsets.forEach(([rx, rz]) => {
      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.03, 0.03),
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.3 })
      )
      arm.position.set(rx * 0.5, 0.02, rz * 0.5)
      arm.rotation.y = Math.atan2(rz, rx)
      droneGroup.add(arm)

      const rotorRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.11, 0.015, 8, 20),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
      )
      rotorRing.rotation.x = Math.PI / 2
      rotorRing.position.set(rx, 0.06, rz)
      droneGroup.add(rotorRing)
      rotors.push(rotorRing)
    })

    const scanConeGeo = new THREE.ConeGeometry(0.88, 1.5, 32, 1, true)
    scanConeGeo.translate(0, -0.75, 0)
    const scanConeMat = new THREE.MeshBasicMaterial({
      map: whiteBeamTex,
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
    const scanCone = new THREE.Mesh(scanConeGeo, scanConeMat)
    scanCone.position.y = -0.04
    droneGroup.add(scanCone)

    const scanRing = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.74, 36),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
    scanRing.rotation.x = -Math.PI / 2
    scanRing.position.y = -1.42
    droneGroup.add(scanRing)
    islandGroup.add(droneGroup)

    // 7. ANIMATED 3D CI/CD SHUTTLES (Sky Blue & Soft Purple)
    const makeShuttle = (stripHex: number) => {
      const grp = new THREE.Group()
      const hull = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.18, 0.28),
        new THREE.MeshStandardMaterial({
          color: 0x263147,
          emissive: 0x1e293b,
          emissiveIntensity: 0.5,
          metalness: 0.75,
          roughness: 0.25,
        })
      )
      hull.position.y = 0.14
      grp.add(hull)

      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.54, 0.055, 0.3),
        new THREE.MeshBasicMaterial({ color: stripHex })
      )
      strip.position.y = 0.22
      grp.add(strip)

      const halo = new THREE.Mesh(
        new THREE.PlaneGeometry(1.4, 0.9),
        new THREE.MeshBasicMaterial({
          map: floorGlowTex,
          color: stripHex,
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
      halo.rotation.x = -Math.PI / 2
      halo.position.y = 0.07
      grp.add(halo)
      return grp
    }

    const shuttle1 = makeShuttle(0x38bdf8)
    islandGroup.add(shuttle1)

    const shuttle2 = makeShuttle(0xc084fc)
    shuttle2.rotation.y = Math.PI / 2
    islandGroup.add(shuttle2)

    // 8. SUBTLE MULTI-COLORED AMBIENT DUST PARTICLES
    const particleCount = 55
    const pPositions = new Float32Array(particleCount * 3)
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 12
      pPositions[i * 3 + 1] = 0.4 + Math.random() * 4.0
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 9.5
    }
    const particleGeo = new THREE.BufferGeometry()
    particleGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3))
    const particles = new THREE.Points(
      particleGeo,
      new THREE.PointsMaterial({
        color: 0x93c5fd,
        size: 0.05,
        transparent: true,
        opacity: 0.38,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    islandGroup.add(particles)

    // Raycasting for 3D sector hover + click
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let localHoverId: string | null = null

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObjects(clickablePads)
      const hitId = hits.length > 0 ? ((hits[0].object.userData.sectorId as string) ?? null) : null
      renderer.domElement.style.cursor = hitId ? "pointer" : "grab"
      if (hitId !== localHoverId) {
        localHoverId = hitId
        setHoveredSectorId(hitId)
      }
    }

    const handlePointerLeave = () => {
      if (localHoverId !== null) {
        localHoverId = null
        setHoveredSectorId(null)
      }
    }

    const handleClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObjects(clickablePads)
      if (hits.length > 0) {
        const secId = hits[0].object.userData.sectorId as string | undefined
        if (secId) setSelectedSectorId(secId)
      }
    }

    renderer.domElement.addEventListener("pointermove", handlePointerMove)
    renderer.domElement.addEventListener("pointerleave", handlePointerLeave)
    renderer.domElement.addEventListener("click", handleClick)

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return
      const w = Math.max(1, container.clientWidth)
      const h = Math.max(1, container.clientHeight)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    })
    resizeObserver.observe(container)

    const desiredCamPos = new THREE.Vector3()
    const desiredTarget = new THREE.Vector3()
    const projVec = new THREE.Vector3()

    let rafId = 0
    let lastTime = performance.now()
    let lastTagUpdate = 0

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate)
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now
      const t = now * 0.001

      const st = stateRef.current

      // 1. Camera choreography
      const preset = st.viewDim === "2d" ? CAMERA_2D_PRESET : CAMERA_PRESETS[st.mode]
      if (transitionLockRef.current.active) {
        desiredCamPos.set(...preset.pos)
        desiredTarget.set(...preset.target)

        if (st.orbitEnabled && st.viewDim === "3d" && (st.mode === "overview" || st.mode === "resources")) {
          const driftAngle = Math.sin(t * 0.2) * 0.14
          const cos = Math.cos(driftAngle)
          const sin = Math.sin(driftAngle)
          const dx = desiredCamPos.x - desiredTarget.x
          const dz = desiredCamPos.z - desiredTarget.z
          desiredCamPos.set(
            desiredTarget.x + dx * cos - dz * sin,
            desiredCamPos.y + Math.sin(t * 0.42) * 0.12,
            desiredTarget.z + dx * sin + dz * cos
          )
        }

        const alpha = 1 - Math.exp(-3.8 * dt)
        camera.position.lerp(desiredCamPos, alpha)
        controls.target.lerp(desiredTarget, alpha)
      }
      controls.update()

      islandGroup.position.y = Math.sin(t * 0.7) * 0.035

      // 2. Multi-color 3D micro-blades animation + Node 04 Amber->Emerald healing wave
      sectorBladeMeshes.forEach((entry, sIdx) => {
        const secData = st.sectors.find((s) => s.id === entry.sectorId)
        if (!secData) return

        const isIncidentNode = secData.id === "sec-04"
        const isSelected = secData.id === st.selectedSectorId
        const isHovered = secData.id === st.hoveredSectorId

        // Smooth spring-like hover elevation for the 3D sector!
        const targetLift = isHovered ? 0.18 : 0
        entry.hoverLift += (targetLift - entry.hoverLift) * (1 - Math.exp(-10 * dt))

        const borderObj = sectorPadBorders[sIdx]
        borderObj.position.y = 0.05 + entry.hoverLift * 0.65
        const borderMat = borderObj.material as THREE.LineBasicMaterial
        if (isIncidentNode && st.healProgress < 0.78) {
          borderMat.color.setHex(0xfbbf24)
          borderMat.opacity = isHovered ? 1 : 0.6 + Math.sin(t * 5) * 0.25
        } else {
          borderMat.color.copy(entry.accentColor)
          borderMat.opacity = isHovered ? 1 : isSelected ? 0.85 : 0.34
        }

        let idx = 0
        for (let r = 0; r < entry.rows; r++) {
          for (let c = 0; c < entry.cols; c++) {
            const normX = c / (entry.cols - 1)
            const wave = Math.sin(t * (isHovered ? 4.2 : 2.2) + c * 0.55 + r * 0.42 + sIdx)
            const loadScale = 0.45 + (secData.cpuPct / 100) * 0.85 + entry.hoverLift * 1.4
            const hScale = Math.max(0.35, loadScale + wave * 0.14)

            dummy.position.set(
              entry.originX + c * entry.stepX,
              0.09 + 0.12 * hScale + entry.hoverLift * 0.55,
              entry.originZ + r * entry.stepZ
            )
            dummy.scale.set(1, hScale, 1)
            dummy.updateMatrix()
            entry.mesh.setMatrixAt(idx, dummy.matrix)

            if (isIncidentNode) {
              const healWaveEdge = st.healProgress * 1.18 - 0.08
              if (st.healProgress === 0) {
                const pulse = 0.5 + 0.5 * Math.sin(t * 4.5 + c * 0.4 + r * 0.3)
                tempColor.copy(coralWarnColor).lerp(amberColor, pulse)
              } else if (normX <= healWaveEdge) {
                const freshness = Math.max(0, 1 - (healWaveEdge - normX) * 4)
                tempColor.copy(emeraldColor).lerp(whiteTint, freshness * 0.65)
              } else {
                tempColor.copy(amberColor)
              }
            } else {
              const bright = 0.42 + 0.58 * Math.sin(t * 1.5 + c * 0.35 + r * 0.5 + sIdx)
              tempColor.copy(entry.deepColor).lerp(entry.accentColor, bright)
              if (isSelected) tempColor.lerp(whiteTint, 0.16)
            }
            if (isHovered) {
              tempColor.lerp(whiteTint, 0.34)
            }

            entry.mesh.setColorAt(idx, tempColor)
            idx++
          }
        }
        entry.mesh.instanceMatrix.needsUpdate = true
        if (entry.mesh.instanceColor) entry.mesh.instanceColor.needsUpdate = true
      })

      incidentLight.color.lerpColors(amberColor, emeraldColor, st.healProgress)
      incidentLight.intensity = st.mode === "incidents" ? 2.4 : 1.1

      // 3. Multi-color Rising 3D Pillars
      const showPillars = st.mode === "resources"
      pillarMeshes.forEach((pm) => {
        const secData = st.sectors.find((s) => s.id === pm.sectorId)
        const targetH = showPillars && secData ? 0.72 + secData.throughputScore * 0.52 : 0.01
        pm.currentHeight += (targetH - pm.currentHeight) * (1 - Math.exp(-5.5 * dt))
        pm.column.scale.set(1, pm.currentHeight, 1)
        pm.cap.position.y = 0.1 + pm.currentHeight

        const colMat = pm.column.material as THREE.MeshBasicMaterial
        const capMat = pm.cap.material as THREE.MeshBasicMaterial
        const glowMat = pm.baseGlow.material as THREE.MeshBasicMaterial

        const isWarn = secData?.status === "warning"
        colMat.color.setHex(isWarn ? 0xfbbf24 : pm.accentColor.getHex())
        capMat.color.copy(isWarn ? amberColor : pm.accentColor).lerp(whiteTint, 0.5)

        colMat.opacity += ((showPillars ? 0.78 : 0) - colMat.opacity) * (1 - Math.exp(-6 * dt))
        capMat.opacity += ((showPillars ? 0.92 : 0) - capMat.opacity) * (1 - Math.exp(-6 * dt))
        glowMat.opacity += ((showPillars ? 0.52 : 0.08) - glowMat.opacity) * (1 - Math.exp(-5 * dt))
      })

      // 4. Scanner Drone & Volumetric Beam
      rotors.forEach((r) => {
        r.rotation.z += dt * 16
      })

      const sec4 = st.sectors.find((s) => s.id === "sec-04")
      const baseX = sec4 ? sec4.gridX : 0
      const baseZ = sec4 ? sec4.gridZ : 0.8

      let droneTargetX = baseX + Math.sin(t * 1.1) * 0.55
      let droneTargetZ = baseZ + Math.cos(t * 0.9) * 0.42
      let droneTargetY = st.mode === "incidents" ? 1.55 + Math.sin(t * 2.4) * 0.08 : 2.35 + Math.sin(t * 1.6) * 0.12

      if (st.healingPhase === "healing") {
        droneTargetX = baseX - 1.1 + st.healProgress * 2.2
        droneTargetZ = baseZ + Math.sin(st.healProgress * Math.PI * 5) * 0.55
        droneTargetY = 1.48
      }

      droneGroup.position.x += (droneTargetX - droneGroup.position.x) * (1 - Math.exp(-5 * dt))
      droneGroup.position.z += (droneTargetZ - droneGroup.position.z) * (1 - Math.exp(-5 * dt))
      droneGroup.position.y += (droneTargetY - droneGroup.position.y) * (1 - Math.exp(-5 * dt))

      const coneTargetOp =
        st.healingPhase === "healing" ? 0.82 : st.mode === "incidents" ? 0.56 : 0.14
      scanConeMat.opacity += (coneTargetOp - scanConeMat.opacity) * (1 - Math.exp(-5 * dt))
      scanConeMat.color.lerpColors(amberColor, emeraldColor, st.healingPhase === "idle" ? 0.15 : 0.92)

      const ringMat = scanRing.material as THREE.MeshBasicMaterial
      ringMat.opacity = scanConeMat.opacity * 0.88
      ringMat.color.copy(scanConeMat.color)
      const ringPulse = 0.88 + Math.sin(t * 4) * 0.12
      scanRing.scale.set(ringPulse, ringPulse, 1)

      // 5. Shuttles
      const shuttleSpeed = st.mode === "pipelines" ? 0.24 : 0.12
      const sProgress = (t * shuttleSpeed) % 1
      shuttle1.position.set(-4.6 + sProgress * 9.2, 0.04, -0.55)

      const s2Progress = (t * shuttleSpeed + 0.45) % 1
      shuttle2.position.set(1.6, 0.04, 3.6 - s2Progress * 6.8)

      // 6. Holographic Command Core
      const isGov = st.mode === "governance"
      holoScreen.position.y = 1.28 + Math.sin(t * 1.5) * 0.04
      holoLayers.forEach((layer, i) => {
        const targetZ = isGov ? 0.28 + i * 0.34 : 0.1 + i * 0.12
        const targetY = 1.28 + (isGov ? (i + 1) * 0.18 : (i + 1) * 0.06) + Math.sin(t * 1.8 + i) * 0.03
        const lMat = layer.material as THREE.MeshBasicMaterial
        layer.position.z += (targetZ - layer.position.z) * (1 - Math.exp(-5 * dt))
        layer.position.y += (targetY - layer.position.y) * (1 - Math.exp(-5 * dt))
        lMat.opacity += ((isGov ? 0.42 - i * 0.08 : 0.12) - lMat.opacity) * (1 - Math.exp(-5 * dt))
      })

      particles.rotation.y = t * 0.035

      renderer.render(scene, camera)

      // 7. Korean 3D-Projected Floating Labels
      if (now - lastTagUpdate > 50) {
        lastTagUpdate = now
        const w = container.clientWidth
        const h = container.clientHeight
        const nextTags: ProjectedTag[] = []

        const projectPoint = (wx: number, wy: number, wz: number) => {
          projVec.set(wx, wy + islandGroup.position.y, wz).project(camera)
          return {
            x: (projVec.x * 0.5 + 0.5) * w,
            y: (-projVec.y * 0.5 + 0.5) * h,
            visible: projVec.z < 1 && projVec.x > -0.95 && projVec.x < 0.95 && projVec.y > -0.92 && projVec.y < 0.92,
          }
        }

        if (st.mode === "resources") {
          pillarMeshes.forEach((pm) => {
            const sec = st.sectors.find((s) => s.id === pm.sectorId)
            if (!sec) return
            const p = projectPoint(pm.baseX, 0.34 + pm.currentHeight, pm.baseZ)
            nextTags.push({
              id: `pil-${sec.id}`,
              x: p.x,
              y: p.y,
              visible: p.visible,
              label: `${sec.throughputScore.toFixed(1)}점`,
              sublabel: `${sec.code} · CPU ${sec.cpuPct}%`,
              accentHex: sec.status === "warning" ? "#fbbf24" : sec.accentHex,
              warn: sec.status === "warning",
            })
          })
        } else if (st.mode === "incidents") {
          const p = projectPoint(droneGroup.position.x, droneGroup.position.y + 0.42, droneGroup.position.z)
          nextTags.push({
            id: "drone-tag",
            x: p.x,
            y: p.y,
            visible: p.visible,
            label:
              st.healingPhase === "healing"
                ? `자가 복구 ${Math.round(st.healProgress * 100)}%`
                : st.healingPhase === "healed"
                ? "노드 04 · 정상 복구"
                : "노드 04 · S1 지연",
            sublabel: "gitaly-02 샤드",
            accentHex: st.healingPhase === "idle" ? "#fbbf24" : "#34d399",
            warn: st.healingPhase === "idle",
          })
        } else if (st.mode === "pipelines") {
          const p = projectPoint(shuttle1.position.x, 0.65, shuttle1.position.z)
          nextTags.push({
            id: "shuttle-tag",
            x: p.x,
            y: p.y,
            visible: p.visible,
            label: `${st.activePipeline?.id ?? "#48924"} · ${st.activePipeline?.progressPct ?? 68}%`,
            sublabel: `예상 ${st.activePipeline?.etaMin ?? 3}분 · ${st.activePipeline?.runner ?? "k8s-01"}`,
            accentHex: "#38bdf8",
          })
          const p2 = projectPoint(1.6, 2.25, -2.9)
          nextTags.push({
            id: "hub-tag",
            x: p2.x,
            y: p2.y,
            visible: p2.visible,
            label: "운영 레지스트리 · 정상",
            sublabel: "카나리 게이트 99.9%",
            accentHex: "#c084fc",
          })
        } else if (st.mode === "governance") {
          const p = projectPoint(1.6, 2.55, -2.9)
          nextTags.push({
            id: "gov-tag",
            x: p.x,
            y: p.y,
            visible: p.visible,
            label: "거버넌스 볼트 · SOC2",
            sublabel: "2인 배포 승인 게이트",
            accentHex: "#818cf8",
          })
        } else if (st.mode === "overview" && st.viewDim === "3d" && st.hoveredSectorId) {
          const sec = st.sectors.find((s) => s.id === st.hoveredSectorId)
          if (sec) {
            const p = projectPoint(sec.gridX, 0.95, sec.gridZ)
            nextTags.push({
              id: `hover-${sec.id}`,
              x: p.x,
              y: p.y,
              visible: p.visible,
              label: `${sec.code} · ${sec.role}`,
              sublabel: `CPU ${sec.cpuPct}% · 메모리 ${sec.memPct}% · 클릭해 선택`,
              accentHex: sec.status === "warning" ? "#fbbf24" : sec.accentHex,
              warn: sec.status === "warning",
            })
          }
        } else if (st.viewDim === "2d") {
          st.sectors.forEach((sec) => {
            const p = projectPoint(sec.gridX, 0.35, sec.gridZ)
            nextTags.push({
              id: `map-${sec.id}`,
              x: p.x,
              y: p.y,
              visible: p.visible,
              label: `${sec.code} · ${sec.role}`,
              sublabel: `CPU ${sec.cpuPct}%`,
              accentHex: sec.status === "warning" ? "#fbbf24" : sec.accentHex,
              warn: sec.status === "warning",
            })
          })
        }

        setProjectedTags(nextTags)
      }
    }

    rafId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(rafId)
      resizeObserver.disconnect()
      controls.removeEventListener("start", onControlStart)
      renderer.domElement.removeEventListener("pointermove", handlePointerMove)
      renderer.domElement.removeEventListener("pointerleave", handlePointerLeave)
      renderer.domElement.removeEventListener("click", handleClick)
      controls.dispose()
      renderer.dispose()
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [setSelectedSectorId, setHoveredSectorId])

  return (
    <div className="relative h-full w-full overflow-hidden select-none">
      {/* Subtle multi-tone studio radial backdrop (Indigo + Sky Blue + Deep Slate) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 65% 55% at 36% 52%, rgba(56, 189, 248, 0.11) 0%, rgba(99, 102, 241, 0.08) 42%, rgba(11, 14, 20, 1) 100%)",
        }}
      />

      {webglError ? (
        <div className="flex h-full w-full items-center justify-center text-base text-slate-400">
          WebGL 컨텍스트를 초기화할 수 없습니다. 브라우저의 하드웨어 가속을 확인해 주세요.
        </div>
      ) : (
        <div ref={containerRef} className="relative z-10 h-full w-full" />
      )}

      {/* 3D-Projected Floating Labels — Naver NanumSquareNeo high-readability */}
      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
        {projectedTags.map((tag) =>
          tag.visible ? (
            <div
              key={tag.id}
              style={{
                transform: `translate3d(${tag.x}px, ${tag.y}px, 0) translate(-50%, -100%)`,
              }}
              className="absolute left-0 top-0 transition-transform duration-150"
            >
              <div
                style={{ borderColor: `${tag.accentHex}70` }}
                className={`rounded-xl px-3.5 py-2 text-center whitespace-nowrap ${
                  tag.warn ? "holo-tag-warn" : "holo-tag"
                }`}
              >
                <div className="flex items-center justify-center gap-2 text-[15px] font-extrabold leading-tight text-white tabular-nums">
                  <span
                    className="size-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: tag.accentHex }}
                  />
                  <span>{tag.label}</span>
                </div>
                {tag.sublabel && (
                  <div className="mt-1 text-[12px] font-medium text-slate-200">
                    {tag.sublabel}
                  </div>
                )}
              </div>
              <div
                className="mx-auto h-3 w-[1.5px]"
                style={{ backgroundColor: `${tag.accentHex}90` }}
              />
            </div>
          ) : null
        )}
      </div>
    </div>
  )
}
