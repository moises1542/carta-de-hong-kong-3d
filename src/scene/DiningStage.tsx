import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, MeshReflectorMaterial } from '@react-three/drei'
import * as THREE from 'three'
import { runtime } from '../state/runtime'
import { useStore } from '../state/store'
import { sampleChoreography } from './choreography'
import { BACK_TEXT_ASPECT, backTextTexture, shared } from './resources'

/* ──────────────────────────────────────────────────────────────────────────
 *  DiningStage — escenario gastronómico reactivo
 *  · Backdrop GLSL (simplex noise) que cambia de color con el plato activo
 *    y fluye más rápido con la velocidad del scroll
 *  · Mesa de piedra oscura (#090807) en y = -2.2 con reflejos suaves
 *  · 160 partículas ascendentes (chispas / vapor) animadas en GPU
 *  · Iluminación de 4 puntos + Environment con Lightformers
 * ────────────────────────────────────────────────────────────────────────── */

const SIMPLEX = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`

/* ───────────────────────────── Backdrop GLSL ───────────────────────────── */

function Backdrop() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uFlow: { value: 0 },
          uFlood: { value: 0.5 },
          uAmbience: { value: 1 },
          uPrimary: { value: new THREE.Color() },
          uSecondary: { value: new THREE.Color() },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main(){
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform float uFlow; uniform float uFlood; uniform float uAmbience;
          uniform vec3 uPrimary; uniform vec3 uSecondary;
          varying vec3 vDir;
          ${SIMPLEX}
          void main(){
            vec3 d = normalize(vDir);
            float n1 = snoise(vec3(d.x*1.4, d.y*1.6 - uFlow*0.11, d.z*1.4 + uFlow*0.05));
            float n2 = snoise(d*3.1 + vec3(uFlow*0.13, -uFlow*0.07, uFlow*0.04));
            float waves = n1*0.68 + n2*0.32;
            float front = smoothstep(-0.35, 1.0, -d.z);
            float band = smoothstep(0.0, 0.36, d.y) * (1.0 - smoothstep(0.62, 1.0, d.y));
            vec3 base = vec3(0.0);
            float m1 = smoothstep(-0.35, 0.8, waves);
            float m2 = smoothstep(-0.1, 0.7, n2*0.7 - n1*0.4);
            vec3 tint = mix(uPrimary, uSecondary, m2*0.75);
            // tinte del plato contenido: un 28% hacia un neutro cálido
            float lum = dot(tint, vec3(0.2126, 0.7152, 0.0722));
            tint = mix(tint, vec3(lum) * vec3(1.12, 0.98, 0.86), 0.28);
            float glow = front * band * (0.1 + 0.9*m1*m1);
            vec3 col = base + tint * glow * uFlood * 0.85 * uAmbience;
            col += uPrimary * pow(max(front,0.0), 4.0) * band * 0.18 * uFlood * uAmbience;
            gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            // suelo de color = niebla de la mesa (#090807), sumado en el mismo espacio en que three
            // aplica la niebla: así el horizonte entre mesa y fondo no deja costura
            #ifdef TONE_MAPPING
              gl_FragColor.rgb += vec3(0.0353, 0.0314, 0.0275);
            #else
              gl_FragColor.rgb += vec3(0.0027, 0.0024, 0.0021);
            #endif
            // dithering para evitar banding en los degradados
            gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233))) * 43758.5453) - 0.5) / 255.0 * step(0.004, col.r + col.g + col.b);
          }`,
      }),
    [],
  )
  const geometry = useMemo(() => new THREE.SphereGeometry(32, 64, 32), [])
  const ambience = useStore((s) => s.settings.ambience)
  const flood = useRef(0.5)

  useEffect(
    () => () => {
      material.dispose()
      geometry.dispose()
    },
    [material, geometry],
  )

  useFrame((state, delta) => {
    const c = sampleChoreography(runtime.scroll.stage, state.size.width / state.size.height)
    const u = material.uniforms
    u.uFlow.value += delta * (0.35 + Math.min(4, Math.abs(runtime.scroll.velocity) * 0.06) + runtime.kick * 1.2)
    flood.current = THREE.MathUtils.damp(flood.current, c.flood, 3, delta)
    u.uFlood.value = flood.current
    u.uAmbience.value = ambience
    ;(u.uPrimary.value as THREE.Color).copy(runtime.colors.primary)
    ;(u.uSecondary.value as THREE.Color).copy(runtime.colors.secondary)
  })

  return <mesh geometry={geometry} material={material} renderOrder={-10} frustumCulled={false} />
}

/* ───────────────────────────── Partículas GPU ───────────────────────────── */

const PARTICLE_COUNT = 160

function Embers() {
  const density = useStore((s) => s.settings.particles)
  const dpr = useThree((s) => s.viewport.dpr)
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(PARTICLE_COUNT * 3)
    const seed = new Float32Array(PARTICLE_COUNT)
    const speed = new Float32Array(PARTICLE_COUNT)
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 11
      pos[i * 3 + 1] = Math.random() * 6.5 - 2.2
      pos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1
      seed[i] = Math.random()
      speed[i] = 0.25 + Math.random() * 0.55
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    g.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1))
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, -1), 12)
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uFlow: { value: 0 },
        uSize: { value: 26 },
        uPixelRatio: { value: 1 },
        uOpacity: { value: 1 },
        uColorA: { value: new THREE.Color() },
        uColorB: { value: new THREE.Color() },
      },
      vertexShader: /* glsl */ `
        attribute float aSeed; attribute float aSpeed;
        uniform float uTime; uniform float uFlow; uniform float uSize; uniform float uPixelRatio;
        varying float vFade; varying float vMix;
        void main(){
          vec3 p = position;
          float h = 6.5;
          p.y = mod(position.y + 2.2 + uFlow * aSpeed, h) - 2.2;
          p.x += sin(uTime * (0.4 + aSeed * 0.5) + aSeed * 6.2831) * 0.28 + sin(uFlow * 0.35 + aSeed * 12.0) * 0.12;
          p.z += cos(uTime * 0.45 + aSeed * 4.0) * 0.22;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uSize * (0.35 + aSeed * 0.9) * uPixelRatio / -mv.z;
          vFade = smoothstep(-2.2, -1.2, p.y) * (1.0 - smoothstep(2.6, 4.3, p.y));
          vFade *= 0.55 + 0.45 * sin(uTime * (1.5 + aSeed * 2.0) + aSeed * 30.0);
          vMix = aSeed;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColorA; uniform vec3 uColorB; uniform float uOpacity;
        varying float vFade; varying float vMix;
        void main(){
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d);
          a *= a;
          vec3 col = mix(uColorA, uColorB, vMix) * 0.6 + vec3(1.0, 0.75, 0.45) * 0.55;
          gl_FragColor = vec4(col * 1.6, a * vFade * uOpacity);
        }`,
    })
    return { geometry: g, material: m }
  }, [])

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  useFrame((state, delta) => {
    const u = material.uniforms
    u.uTime.value = state.clock.elapsedTime
    // aceleran levemente con scroll rápido y al cambiar de plato
    u.uFlow.value += delta * (0.32 + Math.min(3, Math.abs(runtime.scroll.velocity) * 0.05) + runtime.kick * 2.2)
    u.uPixelRatio.value = dpr
    u.uOpacity.value = density
    ;(u.uColorA.value as THREE.Color).copy(runtime.colors.primary)
    ;(u.uColorB.value as THREE.Color).copy(runtime.colors.secondary)
    runtime.kick = Math.max(0, runtime.kick - delta * 1.1)
  })

  return <points geometry={geometry} material={material} visible={density > 0.01} />
}

/* ───────────────────────────── Mesa de piedra ───────────────────────────── */

function Table({ quality }: { quality: 'ULTRA' | 'ECO' }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={-2.2} receiveShadow>
      <planeGeometry args={[70, 70]} />
      {quality === 'ULTRA' ? (
        <MeshReflectorMaterial
          color="#090807"
          blur={[400, 120]}
          resolution={512}
          mixBlur={1}
          mixStrength={1.6}
          mixContrast={1}
          roughness={0.82}
          metalness={0.35}
          depthScale={1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          mirror={0.5}
        />
      ) : (
        <meshStandardMaterial color="#090807" roughness={0.55} metalness={0.25} />
      )}
    </mesh>
  )
}

/* ───────────────────────────── Charco de luz en la mesa ───────────────────────────── */

function FloorGlow() {
  const ref = useRef<THREE.Mesh>(null)
  const material = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const ctx = c.getContext('2d')!
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.35, 'rgba(255,255,255,0.45)')
    g.addColorStop(0.7, 'rgba(255,255,255,0.1)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 256)
    const map = new THREE.CanvasTexture(c)
    return new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      opacity: 0.5,
    })
  }, [])
  useEffect(
    () => () => {
      material.map?.dispose()
      material.dispose()
    },
    [material],
  )
  useFrame((state, delta) => {
    const c = sampleChoreography(runtime.scroll.stage, state.size.width / state.size.height)
    material.color.copy(runtime.colors.primary).lerp(new THREE.Color('#ffcf9e'), 0.55).multiplyScalar(0.55)
    if (ref.current) {
      ref.current.position.x = THREE.MathUtils.damp(ref.current.position.x, c.model[0], 5, delta)
      ref.current.position.z = THREE.MathUtils.damp(ref.current.position.z, c.model[2] + 0.4, 5, delta)
    }
  })
  return (
    <mesh ref={ref} geometry={shared.plane()} material={material} rotation-x={-Math.PI / 2} position={[0, -2.185, 0.4]} scale={[11, 8, 1]} renderOrder={1} />
  )
}

/* ───────────────────────────── Tipografía monumental 3D ───────────────────────────── */

function BackText() {
  const ref = useRef<THREE.Mesh>(null)
  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: backTextTexture(),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        fog: false,
        opacity: 0,
      }),
    [],
  )
  const tint = useMemo(() => new THREE.Color(), [])
  useEffect(() => () => material.dispose(), [material])
  useFrame((state, delta) => {
    const mesh = ref.current
    if (!mesh) return
    const aspect = state.size.width / state.size.height
    const c = sampleChoreography(runtime.scroll.stage, aspect)
    const cam = state.camera as THREE.PerspectiveCamera
    // la palabra se desvanece en cuanto empieza el viaje hacia la sección 2
    const want = Math.pow(Math.max(0, c.backText), 3) * 0.86
    material.opacity = THREE.MathUtils.damp(material.opacity, want, 5, delta)
    // el color va en la textura (hueso + coma en acento); aquí solo un velo muy leve del plato
    tint.set('#ffffff').lerp(runtime.colors.secondary, 0.08)
    material.color.copy(tint)
    mesh.visible = material.opacity > 0.004
    if (!mesh.visible) return

    // tamaño: ~80% del ancho visible a su profundidad, con tope de altura
    const z = BACK_Z
    const depth = Math.max(1, cam.position.z - z)
    const visH = 2 * depth * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
    const visW = visH * aspect
    const w = Math.min(visW * 0.72, visH * 0.235 * BACK_TEXT_ASPECT)
    const h = w / BACK_TEXT_ASPECT
    // altura: las mayúsculas asoman por encima del borde lejano del plato y este las pisa un poco
    const rimY = c.model[1] + 0.92
    const rimDist = Math.max(1, cam.position.z + 0.85)
    const lineY = cam.position.y + (depth * (rimY - cam.position.y)) / rimDist
    const capH = h * 0.6
    const y = lineY + capH * 0.4
    mesh.scale.set(w, h, 1)
    mesh.position.set(
      c.model[0] * 0.4 + runtime.pointer.x * -0.18,
      y + runtime.pointer.y * -0.06 + runtime.scroll.stage * 1.6,
      z,
    )
  })
  return <mesh ref={ref} geometry={shared.plane()} material={material} position={[0, 1.2, BACK_Z]} renderOrder={-5} />
}
const BACK_Z = -3.2

/* ───────────────────────────── Iluminación ───────────────────────────── */

function Lights({ quality, keyLight }: { quality: 'ULTRA' | 'ECO'; keyLight: number }) {
  const key = useRef<THREE.SpotLight>(null)
  const rimL = useRef<THREE.SpotLight>(null)
  const rimR = useRef<THREE.SpotLight>(null)
  const candle = useRef<THREE.PointLight>(null)
  const target = useMemo(() => new THREE.Object3D(), [])
  const scene = useThree((s) => s.scene)

  useEffect(() => {
    scene.add(target)
    ;[key, rimL, rimR].forEach((l) => l.current && (l.current.target = target))
    return () => {
      scene.remove(target)
    }
  }, [scene, target])

  useFrame((state, delta) => {
    const c = sampleChoreography(runtime.scroll.stage, state.size.width / state.size.height)
    target.position.x = THREE.MathUtils.damp(target.position.x, c.model[0], 5, delta)
    target.position.y = THREE.MathUtils.damp(target.position.y, c.model[1], 5, delta)
    target.position.z = THREE.MathUtils.damp(target.position.z, c.model[2], 5, delta)
    target.updateMatrixWorld()
    if (key.current) key.current.position.x = target.position.x + 0.3
    // contraluces tintadas con los colores del plato activo
    if (rimL.current) rimL.current.color.copy(runtime.colors.primary)
    if (rimR.current) rimR.current.color.copy(runtime.colors.secondary)
    if (candle.current) {
      const t = state.clock.elapsedTime
      candle.current.intensity = 0.9 + Math.sin(t * 7.3) * 0.08 + Math.sin(t * 13.1) * 0.06 + Math.sin(t * 2.1) * 0.05
    }
  })

  const shadows = quality === 'ULTRA'
  return (
    <>
      <hemisphereLight args={['#ffe2c4', '#0b0908', 0.35]} />
      <spotLight
        ref={key}
        position={[0.3, 6.6, 1.6]}
        angle={0.5}
        penumbra={0.85}
        intensity={3.4 * keyLight}
        decay={0}
        color="#ffd7a8"
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={6}
        shadow-camera-near={2}
        shadow-camera-far={14}
      />
      <spotLight ref={rimL} position={[-4.6, 1.8, -2.6]} angle={0.55} penumbra={1} intensity={3.4} decay={0} />
      <spotLight ref={rimR} position={[4.6, 1.4, -2.3]} angle={0.55} penumbra={1} intensity={3} decay={0} />
      {/* luz de vela frontal, cálida y titilante */}
      <pointLight ref={candle} position={[0.4, -1.2, 2.6]} color="#ff9a4d" intensity={0.9} distance={5} decay={2} />
      <directionalLight position={[0, 2, 6]} intensity={0.35} color="#ffe9d6" />
    </>
  )
}

/* ───────────────────────────── Escenario completo ───────────────────────────── */

export function DiningStage() {
  const quality = useStore((s) => s.settings.quality)
  const keyLight = useStore((s) => s.settings.keyLight)
  return (
    <>
      <fog attach="fog" args={['#090807', 10, 26]} />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.4} color="#ffd9b0" scale={[7, 2.5, 1]} position={[0, 5, 1.5]} rotation-x={Math.PI / 2} />
        <Lightformer form="rect" intensity={1.3} color="#ffb47a" scale={[2.5, 6, 1]} position={[-5, 1, 1]} rotation-y={Math.PI / 2} />
        <Lightformer form="rect" intensity={0.9} color="#fff1e0" scale={[2.5, 6, 1]} position={[5, 1, -1]} rotation-y={-Math.PI / 2} />
        <Lightformer form="rect" intensity={0.6} color="#ffe6cc" scale={[10, 1.5, 1]} position={[0, 0.5, 6]} />
        <Lightformer form="ring" intensity={1.6} color="#ff8a5c" scale={2.2} position={[0, 1.5, -6]} />
      </Environment>
      <Backdrop />
      <BackText />
      <Table quality={quality} />
      <FloorGlow />
      <Embers />
      <Lights quality={quality} keyLight={keyLight} />
    </>
  )
}
