import React, { useEffect, useRef, useState } from "react"
import * as THREE from "three"
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js"
import { ClusterSector, OSMode } from "../data/opsData"
import { useOpsOS } from "../store/OpsOSContext"

interface ProjectedTag {
  id: string
  x: number
  y: number
  visible: boolean
  label: string
  sublabel?: string
  warn?: boolean
  kind: "pillar" | "shuttle" | "holo" | "sector"
}

interface CameraPreset {
  pos: [number, number, number]
  target: [number, number, number]
}

const CAMERA_PRESETS: Record<OSMode, CameraPreset> = {
  overview: { pos: [-9.2, 9.8, 12.0], target: [1.65, 0.15, 0.3] },
  resources: { pos: [-8.6, 10.8, 11.8], target: [1.75, 0.9, 0.2] },
  incidents: { pos: [-2.2, 4.7, 5.9], target: [0.95, 0.35, 0.8] },
  pipelines: { pos: [-4.4, 5.8, 8.6], target: [1.4, 0.4, -0.4] },
  governance: { pos: [-0.8, 4.8, 4.9], target: [2.4, 1.45, -2.5] },
}

const CAMERA_2D_PRESET: CameraPreset = {
  pos: [1.5, 17.4, 0.5],
  target: [1.5, 0, 0.1],
}

// Procedurally generate soft radial glow texture (no external image fetches!)
function createRadialGlowTexture(innerHex: string, midHex: string): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext("2d")!
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  grad.addColorStop(0, innerHex)
  grad.addColorStop(0.35, midHex)
  grad.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

// Vertical volumetric gradient for rising 3D holographic pillars & scanner cones
function createVerticalBeamTexture(topColor: string, bottomColor: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas")
  canvas.width = 64
  canvas.height = 256
  const ctx = canvas.getContext("2d")!
  const grad = ctx.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, topColor)
  grad.addColorStop(0.5, bottomColor)
  grad.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 64, 256)
  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

// Holographic terminal display canvas texture (mirrors Arvora's glowing green screen in 00:09–00:10)
function createHoloScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas")
  canvas.width = 512
  canvas.height = 320
  const ctx = canvas.getContext("2d")!
  const bg = ctx.createLinearGradient(0, 0, 0, 320)
  bg.addColorStop(0, "rgba(62, 242, 128, 0.92)")
  bg.addColorStop(0.55, "rgba(32, 210, 102, 0.72)")
  bg.addColorStop(1, "rgba(10, 80, 40, 0.45)")
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 512, 320)

  // Crisp holographic data lines & bar waveforms
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)"
  ctx.font = "700 22px monospace"
  ctx.fillText("GITVORA // CORE OS v18.5", 28, 46)

  ctx.fillStyle = "rgba(220, 255, 234, 0.65)"
  for (let i = 0; i < 6; i++) {
    const w = 140 + ((i * 67) % 260)
    ctx.fillRect(28, 76 + i * 26, w, 10)
  }

  // Mini glowing bar telemetry at bottom
  for (let i = 0; i < 16; i++) {
    const h = 24 + ((i * 29) % 58)
    ctx.fillStyle = i % 3 === 0 ? "rgba(255,255,255,0.9)" : "rgba(180,255,210,0.65)"
    ctx.fillRect(28 + i * 28, 294 - h, 18, h)
  }

  // Subtle scanlines
  ctx.fillStyle = "rgba(0, 20, 10, 0.14)"
  for (let y = 0; y < 320; y += 6) {
    ctx.fillRect(0, y, 512, 2)
  }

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
    healingPhase,
    healProgress,
    pipelines,
  } = useOpsOS()

  const [projectedTags, setProjectedTags] = useState<ProjectedTag[]>([])
  const [webglError, setWebglError] = useState(false)

  // Keep latest React state inside refs so the single 60fps Three.js loop never tears down
  const stateRef = useRef({
    mode,
    viewDim,
    orbitEnabled,
    sectors,
    selectedSectorId,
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
      healingPhase,
      healProgress,
      activePipeline: pipelines[0],
    }
  }, [mode, viewDim, orbitEnabled, sectors, selectedSectorId, healingPhase, healProgress, pipelines])

  // Trigger camera transition whenever mode or viewDim changes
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
    renderer.toneMappingExposure = 1.18
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x050a07, 0.026)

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
    controls.maxPolarAngle = Math.PI / 2.25
    controls.minPolarAngle = 0.08
    controls.minDistance = 4.2
    controls.maxDistance = 22
    controls.target.set(...CAMERA_PRESETS.overview.target)

    // If user manually drags, release the scripted camera glide until next tab switch
    const onControlStart = () => {
      transitionLockRef.current.active = false
    }
    controls.addEventListener("start", onControlStart)

    // Lighting — atmospheric dark emerald rim + cool top fill + glowing core point lights
    const ambient = new THREE.AmbientLight(0x88d4a6, 0.55)
    scene.add(ambient)

    const keyLight = new THREE.DirectionalLight(0xd9ffe8, 1.35)
    keyLight.position.set(-8, 14, 7)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0x28e870, 0.85)
    rimLight.position.set(10, 6, -9)
    scene.add(rimLight)

    const coreGlowLight = new THREE.PointLight(0x3ef280, 2.4, 14, 1.6)
    coreGlowLight.position.set(1.2, 2.2, -2.6)
    scene.add(coreGlowLight)

    const incidentLight = new THREE.PointLight(0xfacc15, 1.9, 6.5, 1.5)
    incidentLight.position.set(0.0, 1.8, 0.8)
    scene.add(incidentLight)

    // Master island group (allows smooth subtle floating & gentle orbit)
    const islandGroup = new THREE.Group()
    scene.add(islandGroup)

    // 1. UNDER-ISLAND AMBIENT EMERALD FLOOR GLOW
    const floorGlowTex = createRadialGlowTexture(
      "rgba(42, 232, 114, 0.34)",
      "rgba(16, 120, 58, 0.14)"
    )
    const floorGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 14),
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

    // 2. ISOMETRIC VOLCANIC-SLATE FLOATING ISLAND BASE (matching Arvora's dark chunky terrain slab!)
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x0f1712,
      roughness: 0.78,
      metalness: 0.25,
    })
    const baseSlab = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.68, 8.6), baseMat)
    baseSlab.position.set(0.0, -0.34, 0.0)
    islandGroup.add(baseSlab)

    // Thin luminous emerald perimeter trim around the slab top
    const trimGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(10.84, 0.04, 8.64))
    const trimLine = new THREE.LineSegments(
      trimGeo,
      new THREE.LineBasicMaterial({ color: 0x3ef280, transparent: true, opacity: 0.26 })
    )
    trimLine.position.set(0, 0.01, 0)
    islandGroup.add(trimLine)

    // Illuminated CI/CD Conduit Roads dividing the cluster sectors
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x16241b,
      roughness: 0.6,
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

    // Glowing emerald optical fiber line along the main pipeline road
    const fiberLineMat = new THREE.MeshBasicMaterial({
      color: 0x3ef280,
      transparent: true,
      opacity: 0.65,
    })
    const fiberH = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.02, 0.055), fiberLineMat)
    fiberH.position.set(0, 0.055, -0.55)
    islandGroup.add(fiberH)

    const fiberV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.02, 7.4), fiberLineMat)
    fiberV.position.set(1.6, 0.055, 0)
    islandGroup.add(fiberV)

    // 3. THREE STORAGE SILOS (Back-Left — matching Arvora's iconic 3 glowing silos!)
    const siloGroup = new THREE.Group()
    siloGroup.position.set(-3.3, 0, -3.55)
    const siloConfigs = [
      { x: -0.75, z: 0.1, h: 1.55, r: 0.36 },
      { x: 0.0, z: -0.1, h: 1.85, r: 0.42 },
      { x: 0.78, z: 0.15, h: 1.35, r: 0.34 },
    ]
    const siloBodyMat = new THREE.MeshStandardMaterial({
      color: 0xcbe8d6,
      emissive: 0x1d6b3b,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.55,
    })
    const siloCapMat = new THREE.MeshStandardMaterial({
      color: 0x24332a,
      roughness: 0.4,
      metalness: 0.7,
    })
    const siloRingMat = new THREE.MeshBasicMaterial({
      color: 0x4dff90,
      transparent: true,
      opacity: 0.9,
    })
    siloConfigs.forEach((sc) => {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(sc.r, sc.r * 1.03, sc.h, 24), siloBodyMat)
      body.position.set(sc.x, sc.h / 2, sc.z)
      siloGroup.add(body)

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(sc.r * 0.72, sc.r * 1.02, 0.18, 24), siloCapMat)
      cap.position.set(sc.x, sc.h + 0.09, sc.z)
      siloGroup.add(cap)

      const glowRing = new THREE.Mesh(new THREE.TorusGeometry(sc.r * 1.01, 0.022, 8, 28), siloRingMat)
      glowRing.rotation.x = Math.PI / 2
      glowRing.position.set(sc.x, sc.h * 0.78, sc.z)
      siloGroup.add(glowRing)
    })
    islandGroup.add(siloGroup)

    // 4. HOLOGRAPHIC COMMAND CORE & FLOATING DATA SHEETS (Back-Right — matching 00:02, 00:09, 00:10!)
    const holoGroup = new THREE.Group()
    holoGroup.position.set(1.6, 0, -2.9)

    const holoPedestal = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.45, 1.35),
      new THREE.MeshStandardMaterial({ color: 0x15221a, roughness: 0.5, metalness: 0.6 })
    )
    holoPedestal.position.y = 0.225
    holoGroup.add(holoPedestal)

    const holoScreenTex = createHoloScreenTexture()
    const holoScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.85, 1.12),
      new THREE.MeshBasicMaterial({
        map: holoScreenTex,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    holoScreen.position.set(0, 1.28, 0)
    holoGroup.add(holoScreen)

    // Layered floating translucent emerald holographic cards (expand dramatically in `governance` mode!)
    const holoLayers: THREE.Mesh[] = []
    for (let i = 0; i < 3; i++) {
      const layer = new THREE.Mesh(
        new THREE.PlaneGeometry(1.55 - i * 0.12, 0.85 - i * 0.06),
        new THREE.MeshBasicMaterial({
          map: holoScreenTex,
          color: 0x5eff9a,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
      layer.position.set(0, 1.28 + i * 0.14, 0.18 + i * 0.22)
      holoGroup.add(layer)
      holoLayers.push(layer)
    }

    // Soft halo behind the holographic screen
    const holoAura = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 2.4),
      new THREE.MeshBasicMaterial({
        map: createRadialGlowTexture("rgba(62, 242, 128, 0.52)", "rgba(32, 180, 90, 0.16)"),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    holoAura.position.set(0, 1.28, -0.05)
    holoGroup.add(holoAura)
    islandGroup.add(holoGroup)

    // 5. SIX CLUSTER SECTORS — PADS, INSTANCED LUMINOUS MICRO-BLADES, AND RISING 3D HOLOGRAPHIC PILLARS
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
    }[] = []

    const pillarMeshes: {
      sectorId: string
      column: THREE.Mesh
      cap: THREE.Mesh
      baseGlow: THREE.Mesh
      baseX: number
      baseZ: number
      currentHeight: number
    }[] = []

    const beamTex = createVerticalBeamTexture("rgba(180, 255, 210, 0.85)", "rgba(48, 238, 122, 0.42)")
    const warnBeamTex = createVerticalBeamTexture("rgba(255, 242, 160, 0.85)", "rgba(250, 204, 21, 0.42)")

    const bladeGeo = new THREE.BoxGeometry(0.16, 0.24, 0.16)
    const dummy = new THREE.Object3D()
    const tempColor = new THREE.Color()
    const emeraldColor = new THREE.Color(0x3ef280)
    const deepEmerald = new THREE.Color(0x169c49)
    const brightMint = new THREE.Color(0x88ffb4)
    const amberColor = new THREE.Color(0xfacc15)
    const warmOrange = new THREE.Color(0xf59e0b)

    INITIAL_SECTORS_FOR_BUILD: {
      const sectorsInit = stateRef.current.sectors
      sectorsInit.forEach((sec) => {
        // Clickable sector pad
        const padMat = new THREE.MeshStandardMaterial({
          color: 0x0b150f,
          roughness: 0.72,
          metalness: 0.3,
        })
        const pad = new THREE.Mesh(new THREE.BoxGeometry(sec.width, 0.08, sec.depth), padMat)
        pad.position.set(sec.gridX, 0.04, sec.gridZ)
        pad.userData = { sectorId: sec.id }
        islandGroup.add(pad)
        clickablePads.push(pad)

        // Subtle glowing sector border
        const border = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(sec.width + 0.03, 0.09, sec.depth + 0.03)),
          new THREE.LineBasicMaterial({
            color: sec.status === "warning" ? 0xfacc15 : 0x3ef280,
            transparent: true,
            opacity: sec.status === "warning" ? 0.65 : 0.24,
          })
        )
        border.position.set(sec.gridX, 0.05, sec.gridZ)
        islandGroup.add(border)
        sectorPadBorders.push(border)

        // Instanced 3D micro-blade grid (9x7 = 63 glowing 3D nodes per sector!)
        const cols = 9
        const rows = 7
        const count = cols * rows
        const bladeMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0x164a28,
          emissiveIntensity: 0.8,
          roughness: 0.35,
          metalness: 0.25,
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
            instMesh.setColorAt(idx, sec.status === "warning" ? amberColor : emeraldColor)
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
        })

        // Rising 3D Holographic Pillar (for `resources` / Yield mode — matching 00:03!)
        const pillarGeo = new THREE.BoxGeometry(0.68, 1, 0.68)
        pillarGeo.translate(0, 0.5, 0) // pivot at bottom
        const pillarMat = new THREE.MeshBasicMaterial({
          map: sec.status === "warning" ? warnBeamTex : beamTex,
          color: sec.status === "warning" ? 0xfacc15 : 0x5eff9a,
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

        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(0.7, 0.06, 0.7),
          new THREE.MeshBasicMaterial({
            color: sec.status === "warning" ? 0xfef08a : 0xc6ffdc,
            transparent: true,
            opacity: 0.0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
        cap.position.set(sec.gridX, 0.1, sec.gridZ)
        islandGroup.add(cap)

        const baseGlow = new THREE.Mesh(
          new THREE.PlaneGeometry(2.1, 2.1),
          new THREE.MeshBasicMaterial({
            map: floorGlowTex,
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
        })
      })
      break INITIAL_SECTORS_FOR_BUILD
    }

    // 6. AUTONOMOUS 3D SCANNER DRONE + VOLUMETRIC SCAN CONE (Matching 00:05–00:07!)
    const droneGroup = new THREE.Group()
    droneGroup.position.set(0.0, 1.55, 0.8)

    const droneBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.1, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x1e2b23, metalness: 0.8, roughness: 0.25 })
    )
    droneGroup.add(droneBody)

    const droneCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x4dff90 })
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
        new THREE.MeshStandardMaterial({ color: 0x2f4035, metalness: 0.7, roughness: 0.3 })
      )
      arm.position.set(rx * 0.5, 0.02, rz * 0.5)
      arm.rotation.y = Math.atan2(rz, rx)
      droneGroup.add(arm)

      const rotorRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.11, 0.014, 8, 20),
        new THREE.MeshBasicMaterial({ color: 0x62ff9e, transparent: true, opacity: 0.75 })
      )
      rotorRing.rotation.x = Math.PI / 2
      rotorRing.position.set(rx, 0.06, rz)
      droneGroup.add(rotorRing)
      rotors.push(rotorRing)
    })

    // Volumetric translucent scanning cone projecting straight down from the drone!
    const scanConeGeo = new THREE.ConeGeometry(0.88, 1.5, 32, 1, true)
    scanConeGeo.translate(0, -0.75, 0)
    const scanConeMat = new THREE.MeshBasicMaterial({
      map: createVerticalBeamTexture("rgba(255, 240, 140, 0.72)", "rgba(62, 242, 128, 0.22)"),
      color: 0xfef08a,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
    const scanCone = new THREE.Mesh(scanConeGeo, scanConeMat)
    scanCone.position.y = -0.04
    droneGroup.add(scanCone)

    // Ground scan footprint ring
    const scanRing = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.74, 36),
      new THREE.MeshBasicMaterial({
        color: 0x4dff90,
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

    // 7. ANIMATED 3D CI/CD PIPELINE SHUTTLES (Matching Arvora's glowing logistics trucks in 00:08–00:09!)
    const shuttleGroup = new THREE.Group()
    const shuttleHull = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.18, 0.28),
      new THREE.MeshStandardMaterial({
        color: 0x14221a,
        emissive: 0x165e32,
        emissiveIntensity: 0.6,
        metalness: 0.75,
        roughness: 0.25,
      })
    )
    shuttleHull.position.y = 0.14
    shuttleGroup.add(shuttleHull)

    const shuttleStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.05, 0.3),
      new THREE.MeshBasicMaterial({ color: 0x52ff94 })
    )
    shuttleStrip.position.y = 0.22
    shuttleGroup.add(shuttleStrip)

    const shuttleHalo = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 0.9),
      new THREE.MeshBasicMaterial({
        map: floorGlowTex,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    shuttleHalo.rotation.x = -Math.PI / 2
    shuttleHalo.position.y = 0.07
    shuttleGroup.add(shuttleHalo)
    islandGroup.add(shuttleGroup)

    // Second shuttle running on the vertical conduit
    const shuttle2 = shuttleGroup.clone()
    shuttle2.rotation.y = Math.PI / 2
    islandGroup.add(shuttle2)

    // 8. SUBTLE FLOATING AMBIENT EMERALD DATA PARTICLES
    const particleCount = 65
    const pPositions = new Float32Array(particleCount * 3)
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 12
      pPositions[i * 3 + 1] = 0.4 + Math.random() * 4.2
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 9.5
    }
    const particleGeo = new THREE.BufferGeometry()
    particleGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3))
    const particles = new THREE.Points(
      particleGeo,
      new THREE.PointsMaterial({
        color: 0x4dff90,
        size: 0.055,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    islandGroup.add(particles)

    // Raycaster for interactive 3D sector click & hover
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObjects(clickablePads)
      renderer.domElement.style.cursor = hits.length > 0 ? "pointer" : "grab"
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
    renderer.domElement.addEventListener("click", handleClick)

    // Resize observer
    const resizeObserver = new ResizeObserver(() => {
      if (!container) return
      const w = Math.max(1, container.clientWidth)
      const h = Math.max(1, container.clientHeight)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    })
    resizeObserver.observe(container)

    // Reusable vectors for 60fps loop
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

      // 1. Camera choreography (damped smooth glide between Arvora modes & 2D Map)
      const preset = st.viewDim === "2d" ? CAMERA_2D_PRESET : CAMERA_PRESETS[st.mode]
      if (transitionLockRef.current.active) {
        desiredCamPos.set(...preset.pos)
        desiredTarget.set(...preset.target)

        // Subtle cinematic orbital drift when Orbit is active and in 3D overview/resources
        if (st.orbitEnabled && st.viewDim === "3d" && (st.mode === "overview" || st.mode === "resources")) {
          const driftAngle = Math.sin(t * 0.22) * 0.18
          const cos = Math.cos(driftAngle)
          const sin = Math.sin(driftAngle)
          const rx = desiredCamPos.x * cos - desiredCamPos.z * sin
          const rz = desiredCamPos.x * sin + desiredCamPos.z * cos
          desiredCamPos.set(rx, desiredCamPos.y + Math.sin(t * 0.45) * 0.14, rz)
        }

        const alpha = 1 - Math.exp(-3.8 * dt)
        camera.position.lerp(desiredCamPos, alpha)
        controls.target.lerp(desiredTarget, alpha)
      }
      controls.update()

      // 2. Subtle floating island hover
      islandGroup.position.y = Math.sin(t * 0.7) * 0.04

      // 3. Animate Instanced 3D micro-blades (telemetry pulse + live yellow-to-green healing wave!)
      sectorBladeMeshes.forEach((entry, sIdx) => {
        const secData = st.sectors.find((s) => s.id === entry.sectorId)
        if (!secData) return

        const isIncidentNode = secData.id === "sec-04"
        const isSelected = secData.id === st.selectedSectorId

        // Update sector pad border glow
        const borderMat = sectorPadBorders[sIdx].material as THREE.LineBasicMaterial
        if (isIncidentNode && st.healProgress < 0.78) {
          borderMat.color.setHex(0xfacc15)
          borderMat.opacity = 0.55 + Math.sin(t * 5) * 0.25
        } else {
          borderMat.color.setHex(0x3ef280)
          borderMat.opacity = isSelected ? 0.8 : 0.22
        }

        let idx = 0
        for (let r = 0; r < entry.rows; r++) {
          for (let c = 0; c < entry.cols; c++) {
            const normX = c / (entry.cols - 1) // 0..1 across sector width
            const wave = Math.sin(t * 2.4 + c * 0.55 + r * 0.42 + sIdx)
            const loadScale = 0.45 + (secData.cpuPct / 100) * 0.85
            const hScale = Math.max(0.35, loadScale + wave * 0.14)

            dummy.position.set(
              entry.originX + c * entry.stepX,
              0.09 + 0.12 * hScale,
              entry.originZ + r * entry.stepZ
            )
            dummy.scale.set(1, hScale, 1)
            dummy.updateMatrix()
            entry.mesh.setMatrixAt(idx, dummy.matrix)

            if (isIncidentNode) {
              // Healing wave sweeps cleanly from left (normX=0) to right (normX=1) matching drone!
              const healWaveEdge = st.healProgress * 1.18 - 0.08
              if (st.healProgress === 0) {
                const pulse = 0.5 + 0.5 * Math.sin(t * 4.5 + c * 0.4 + r * 0.3)
                tempColor.copy(warmOrange).lerp(amberColor, pulse)
              } else if (normX <= healWaveEdge) {
                const freshness = Math.max(0, 1 - (healWaveEdge - normX) * 4)
                tempColor.copy(emeraldColor).lerp(brightMint, freshness * 0.85)
              } else {
                tempColor.copy(amberColor)
              }
            } else {
              const bright = 0.45 + 0.55 * Math.sin(t * 1.6 + c * 0.35 + r * 0.5 + sIdx)
              tempColor.copy(deepEmerald).lerp(isSelected ? brightMint : emeraldColor, bright)
            }

            entry.mesh.setColorAt(idx, tempColor)
            idx++
          }
        }
        entry.mesh.instanceMatrix.needsUpdate = true
        if (entry.mesh.instanceColor) entry.mesh.instanceColor.needsUpdate = true
      })

      // Update incident point light from amber to emerald during healing
      incidentLight.color.lerpColors(amberColor, emeraldColor, st.healProgress)
      incidentLight.intensity = st.mode === "incidents" ? 2.6 : 1.3

      // 4. Animate Rising 3D Holographic Pillars (Resources / Yield mode — 00:03!)
      const showPillars = st.mode === "resources"
      pillarMeshes.forEach((pm) => {
        const secData = st.sectors.find((s) => s.id === pm.sectorId)
        const targetH = showPillars && secData ? 0.7 + secData.throughputScore * 0.55 : 0.01
        pm.currentHeight += (targetH - pm.currentHeight) * (1 - Math.exp(-5.5 * dt))
        pm.column.scale.set(1, pm.currentHeight, 1)
        pm.cap.position.y = 0.1 + pm.currentHeight

        const colMat = pm.column.material as THREE.MeshBasicMaterial
        const capMat = pm.cap.material as THREE.MeshBasicMaterial
        const glowMat = pm.baseGlow.material as THREE.MeshBasicMaterial

        const isWarn = secData?.status === "warning"
        colMat.color.setHex(isWarn ? 0xfacc15 : 0x4dff90)
        capMat.color.setHex(isWarn ? 0xfef08a : 0xd4ffe4)

        const targetOp = showPillars ? 0.82 : 0
        colMat.opacity += (targetOp - colMat.opacity) * (1 - Math.exp(-6 * dt))
        capMat.opacity += ((showPillars ? 0.95 : 0) - capMat.opacity) * (1 - Math.exp(-6 * dt))
        glowMat.opacity += ((showPillars ? 0.65 : 0.12) - glowMat.opacity) * (1 - Math.exp(-5 * dt))
      })

      // 5. Animate Autonomous 3D Scanner Drone + Volumetric Cone (Incidents / Crop Health — 00:05–00:07!)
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
        // Sweep across Node 04 left-to-right matching the exact healing wave!
        droneTargetX = baseX - 1.1 + st.healProgress * 2.2
        droneTargetZ = baseZ + Math.sin(st.healProgress * Math.PI * 5) * 0.55
        droneTargetY = 1.48
      }

      droneGroup.position.x += (droneTargetX - droneGroup.position.x) * (1 - Math.exp(-5 * dt))
      droneGroup.position.z += (droneTargetZ - droneGroup.position.z) * (1 - Math.exp(-5 * dt))
      droneGroup.position.y += (droneTargetY - droneGroup.position.y) * (1 - Math.exp(-5 * dt))

      const coneTargetOp =
        st.healingPhase === "healing" ? 0.85 : st.mode === "incidents" ? 0.58 : 0.16
      scanConeMat.opacity += (coneTargetOp - scanConeMat.opacity) * (1 - Math.exp(-5 * dt))
      scanConeMat.color.lerpColors(amberColor, emeraldColor, st.healingPhase === "idle" ? 0.15 : 0.9)

      const ringMat = scanRing.material as THREE.MeshBasicMaterial
      ringMat.opacity = scanConeMat.opacity * 0.9
      ringMat.color.copy(scanConeMat.color)
      const ringPulse = 0.88 + Math.sin(t * 4) * 0.12
      scanRing.scale.set(ringPulse, ringPulse, 1)

      // 6. Animate CI/CD Pipeline Shuttles (Pipelines / Logistics — 00:08–00:09!)
      const shuttleSpeed = st.mode === "pipelines" ? 0.24 : 0.12
      const sProgress = (t * shuttleSpeed) % 1
      const shuttleX = -4.6 + sProgress * 9.2
      shuttleGroup.position.set(shuttleX, 0.04, -0.55)

      const s2Progress = (t * shuttleSpeed + 0.45) % 1
      const shuttle2Z = 3.6 - s2Progress * 6.8
      shuttle2.position.set(1.6, 0.04, shuttle2Z)

      // 7. Animate Holographic Governance Screen & Floating Layers (Team & Gov / Contracts — 00:10!)
      const isGov = st.mode === "governance"
      holoScreen.position.y = 1.28 + Math.sin(t * 1.5) * 0.04
      holoLayers.forEach((layer, i) => {
        const targetZ = isGov ? 0.28 + i * 0.34 : 0.1 + i * 0.12
        const targetY = 1.28 + (isGov ? (i + 1) * 0.18 : (i + 1) * 0.06) + Math.sin(t * 1.8 + i) * 0.03
        const lMat = layer.material as THREE.MeshBasicMaterial
        layer.position.z += (targetZ - layer.position.z) * (1 - Math.exp(-5 * dt))
        layer.position.y += (targetY - layer.position.y) * (1 - Math.exp(-5 * dt))
        lMat.opacity += ((isGov ? 0.44 - i * 0.08 : 0.14) - lMat.opacity) * (1 - Math.exp(-5 * dt))
      })

      // 8. Slowly float ambient particles
      particles.rotation.y = t * 0.04

      renderer.render(scene, camera)

      // 9. Project 3D anchor positions to 2D screen coordinates (~20fps for crisp zero-jank HTML labels)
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
            const p = projectPoint(pm.baseX, 0.32 + pm.currentHeight, pm.baseZ)
            nextTags.push({
              id: `pil-${sec.id}`,
              x: p.x,
              y: p.y,
              visible: p.visible,
              label: `${sec.throughputScore.toFixed(1)}`,
              sublabel: `${sec.code} · CPU ${sec.cpuPct}%`,
              warn: sec.status === "warning",
              kind: "pillar",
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
                ? `Auto-Healing ${Math.round(st.healProgress * 100)}%`
                : st.healingPhase === "healed"
                ? "Node 04 · Healthy"
                : "Node 04 · S1 Stress",
            sublabel: "gitaly-02",
            warn: st.healingPhase === "idle",
            kind: "sector",
          })
        } else if (st.mode === "pipelines") {
          const p = projectPoint(shuttleGroup.position.x, 0.65, shuttleGroup.position.z)
          nextTags.push({
            id: "shuttle-tag",
            x: p.x,
            y: p.y,
            visible: p.visible,
            label: `${st.activePipeline?.id ?? "#48924"} · ${st.activePipeline?.progressPct ?? 68}%`,
            sublabel: `ETA ${st.activePipeline?.etaMin ?? 3}m · ${st.activePipeline?.runner ?? "k8s-01"}`,
            kind: "shuttle",
          })
          const p2 = projectPoint(1.6, 2.25, -2.9)
          nextTags.push({
            id: "hub-tag",
            x: p2.x,
            y: p2.y,
            visible: p2.visible,
            label: "Prod Registry · Online",
            sublabel: "Canary Gate 99.9%",
            kind: "holo",
          })
        } else if (st.mode === "governance") {
          const p = projectPoint(1.6, 2.55, -2.9)
          nextTags.push({
            id: "gov-tag",
            x: p.x,
            y: p.y,
            visible: p.visible,
            label: "Governance Vault · SOC2",
            sublabel: "2-Person Release Sign-Off",
            kind: "holo",
          })
        } else if (st.viewDim === "2d") {
          st.sectors.forEach((sec) => {
            const p = projectPoint(sec.gridX, 0.35, sec.gridZ)
            nextTags.push({
              id: `map-${sec.id}`,
              x: p.x,
              y: p.y,
              visible: p.visible,
              label: sec.name,
              sublabel: `CPU ${sec.cpuPct}%`,
              warn: sec.status === "warning",
              kind: "sector",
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
      renderer.domElement.removeEventListener("click", handleClick)
      controls.dispose()
      renderer.dispose()
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [setSelectedSectorId])

  return (
    <div className="relative h-full w-full overflow-hidden select-none">
      {/* Subtle atmospheric emerald radial backdrop behind the 3D scene */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 68% 58% at 38% 54%, rgba(28, 122, 66, 0.24) 0%, rgba(8, 22, 14, 0.38) 52%, rgba(5, 9, 7, 1) 100%)",
        }}
      />

      {webglError ? (
        <div className="flex h-full w-full items-center justify-center text-sm text-[#89a594]">
          WebGL 컨텍스트를 초기화할 수 없습니다. 브라우저의 하드웨어 가속을 확인해 주세요.
        </div>
      ) : (
        <div ref={containerRef} className="relative z-10 h-full w-full" />
      )}

      {/* 3D-Projected Floating Holographic Labels (matching Arvora's crisp floating tags!) */}
      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
        {projectedTags.map((tag) =>
          tag.visible ? (
            <div
              key={tag.id}
              style={{
                transform: `translate3d(${tag.x}px, ${tag.y}px, 0) translate(-50%, -100%)`,
              }}
              className="absolute left-0 top-0 transition-opacity duration-200"
            >
              <div
                className={`rounded-xl px-2.5 py-1.5 text-center whitespace-nowrap ${
                  tag.warn ? "holo-tag-warn" : "holo-tag"
                }`}
              >
                <div
                  className={`font-mono text-[13px] font-bold leading-tight tabular-nums ${
                    tag.warn ? "text-[#facc15]" : "text-[#eefef3]"
                  }`}
                >
                  {tag.label}
                </div>
                {tag.sublabel && (
                  <div className="mt-0.5 text-[10px] font-medium text-[#90b49e]">
                    {tag.sublabel}
                  </div>
                )}
              </div>
              <div
                className={`mx-auto h-2.5 w-px ${
                  tag.warn ? "bg-[#facc15]/60" : "bg-[#3ef280]/55"
                }`}
              />
            </div>
          ) : null
        )}
      </div>
    </div>
  )
}
