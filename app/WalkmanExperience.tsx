"use client";

import { DragEvent, PointerEvent, useEffect, useRef, useState } from "react";
import * as THREE from "three";

type PlayerState = "idle" | "playing" | "paused";

const formatTime = (value: number) => {
  if (!Number.isFinite(value)) return "00:00";
  const minutes = Math.floor(value / 60).toString().padStart(2, "0");
  const seconds = Math.floor(value % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
};

export default function WalkmanExperience() {
  const mountRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const animationRef = useRef({ playing: false, spin: 0 });
  const dragRef = useRef({ active: false, x: 0, y: 0, targetX: -0.3, targetY: 0.12 });
  const [playerState, setPlayerState] = useState<PlayerState>("idle");
  const [track, setTrack] = useState("NO TAPE INSERTED");
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.78);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050607, 0.045);
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0.15, 9.2);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    mount.appendChild(renderer.domElement);

    const world = new THREE.Group();
    world.rotation.set(0.08, -0.28, -0.025);
    scene.add(world);
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xb8c7c8, metalness: 0.05, roughness: 0.08, transmission: 0.88, thickness: 0.7, transparent: true, opacity: 0.42, ior: 1.46, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide });
    const smokedGlass = glass.clone();
    smokedGlass.color.set(0x4c5b5f);
    smokedGlass.opacity = 0.28;
    const metal = new THREE.MeshStandardMaterial({ color: 0x9ba2a4, metalness: 0.93, roughness: 0.2 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1a1d1d, metalness: 0.86, roughness: 0.25 });
    const rubber = new THREE.MeshStandardMaterial({ color: 0x101111, metalness: 0.05, roughness: 0.78 });
    const bronze = new THREE.MeshStandardMaterial({ color: 0x9d6b36, metalness: 0.72, roughness: 0.28 });

    const caseMesh = new THREE.Mesh(new THREE.BoxGeometry(5.1, 6.3, 0.84, 4, 4, 2), glass);
    caseMesh.castShadow = true;
    caseMesh.receiveShadow = true;
    world.add(caseMesh);
    world.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(5.12, 6.32, 0.86)), new THREE.LineBasicMaterial({ color: 0xbfd0d1, transparent: true, opacity: 0.34 })));
    const inner = new THREE.Mesh(new THREE.BoxGeometry(4.53, 5.74, 0.36), smokedGlass);
    inner.position.z = 0.03;
    world.add(inner);

    const cassette = new THREE.Group();
    cassette.position.set(0, -0.25, 0.62);
    world.add(cassette);
    const cassetteShell = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.65, 0.34), new THREE.MeshPhysicalMaterial({ color: 0x282c2c, metalness: 0.14, roughness: 0.25, transmission: 0.45, transparent: true, opacity: 0.78, thickness: 0.25 }));
    cassette.add(cassetteShell);
    cassette.add(new THREE.LineSegments(new THREE.EdgesGeometry(cassetteShell.geometry), new THREE.LineBasicMaterial({ color: 0x778082, transparent: true, opacity: 0.45 })));

    const reels: THREE.Group[] = [];
    [-1.05, 1.05].forEach((x) => {
      const reel = new THREE.Group();
      reel.position.set(x, 0.15, 0.28);
      reel.add(new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.11, 16, 48), metal));
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.16, 12), darkMetal);
      hub.rotation.x = Math.PI / 2;
      reel.add(hub);
      for (let i = 0; i < 6; i += 1) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.055, 0.09), metal);
        spoke.rotation.z = (Math.PI / 3) * i;
        spoke.position.z = 0.07;
        reel.add(spoke);
      }
      reels.push(reel);
      cassette.add(reel);
    });
    const tape = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.035, 10, 64), new THREE.MeshStandardMaterial({ color: 0x5b2e17, metalness: 0.12, roughness: 0.42 }));
    tape.scale.x = 2.18;
    tape.position.set(0, -0.18, 0.1);
    cassette.add(tape);
    const tapeWindow = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.6, 0.08), rubber);
    tapeWindow.position.set(0, 0.17, 0.2);
    cassette.add(tapeWindow);

    const headBlock = new THREE.Group();
    headBlock.position.set(0, -2.2, 0.48);
    world.add(headBlock);
    [-1.3, -0.65, 0.65, 1.3].forEach((x, i) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(i % 2 ? 0.22 : 0.16, i % 2 ? 0.22 : 0.16, 0.22, 28), i % 2 ? rubber : bronze);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(x, 0, 0);
      headBlock.add(wheel);
    });
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.28), metal);
    head.position.set(0, 0.02, 0.02);
    headBlock.add(head);

    const circuit = new THREE.Group();
    circuit.position.set(0, 2.05, -0.05);
    world.add(circuit);
    circuit.add(new THREE.Mesh(new THREE.BoxGeometry(4.25, 1.12, 0.12), new THREE.MeshStandardMaterial({ color: 0x20332d, metalness: 0.15, roughness: 0.55 })));
    for (let i = 0; i < 13; i += 1) {
      const component = new THREE.Mesh(new THREE.BoxGeometry(0.18 + (i % 3) * 0.06, 0.16, 0.16), i % 4 === 0 ? bronze : darkMetal);
      component.position.set(-1.86 + i * 0.31, (i % 2 ? 0.2 : -0.2), 0.13);
      circuit.add(component);
    }
    for (let i = 0; i < 5; i += 1) {
      const button = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 0.74), i === 2 ? new THREE.MeshStandardMaterial({ color: 0x8a1116, metalness: 0.72, roughness: 0.24 }) : metal);
      button.position.set(-2.73, 1.35 - i * 0.72, 0.02);
      button.castShadow = true;
      world.add(button);
    }
    const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.38, 32), darkMetal);
    jack.rotation.z = Math.PI / 2;
    jack.position.set(1.45, 3.33, 0);
    world.add(jack);
    const volumeWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.22, 40), metal);
    volumeWheel.rotation.z = Math.PI / 2;
    volumeWheel.position.set(2.62, 2.25, 0);
    world.add(volumeWheel);
    [[-2.18, 2.82], [2.18, 2.82], [-2.18, -2.82], [2.18, -2.82]].forEach(([x, y]) => {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 24), new THREE.MeshStandardMaterial({ color: 0x515657, metalness: 1, roughness: 0.24 }));
      screw.rotation.x = Math.PI / 2;
      screw.position.set(x, y, 0.47);
      world.add(screw);
    });

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(35, 35), new THREE.MeshStandardMaterial({ color: 0x030405, metalness: 0.15, roughness: 0.78 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -4.35;
    floor.receiveShadow = true;
    scene.add(floor);
    const key = new THREE.SpotLight(0xd8f6ff, 68, 25, Math.PI / 5, 0.65, 1.5);
    key.position.set(-5, 6, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    scene.add(key);
    const rim = new THREE.PointLight(0xff3a24, 28, 18, 2);
    rim.position.set(5, -2, 4);
    scene.add(rim);
    const fill = new THREE.PointLight(0x5aaeff, 18, 16, 2);
    fill.position.set(-4, -2, -1);
    scene.add(fill);
    scene.add(new THREE.HemisphereLight(0x8da5ab, 0x020303, 0.65));

    const resize = () => {
      renderer.setSize(mount.clientWidth, mount.clientHeight, false);
      camera.aspect = mount.clientWidth / Math.max(mount.clientHeight, 1);
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(mount);
    const clock = new THREE.Clock();
    let frame = 0;
    const render = () => {
      frame = requestAnimationFrame(render);
      const delta = Math.min(clock.getDelta(), 0.05);
      const target = dragRef.current;
      world.rotation.y += (target.targetX - world.rotation.y) * 0.055;
      world.rotation.x += (target.targetY - world.rotation.x) * 0.055;
      world.position.y = Math.sin(clock.elapsedTime * 0.65) * 0.06;
      if (animationRef.current.playing) {
        animationRef.current.spin += delta * 3.65;
        reels[0].rotation.z = animationRef.current.spin;
        reels[1].rotation.z = animationRef.current.spin * 1.08;
        tape.rotation.z = Math.sin(clock.elapsedTime * 2.5) * 0.006;
      }
      renderer.render(scene, camera);
    };
    render();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.dispose();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          (Array.isArray(object.material) ? object.material : [object.material]).forEach((material) => material.dispose());
        }
      });
      mount.removeChild(renderer.domElement);
    };
  }, []);

  const loadFile = (file?: File) => {
    if (!file || !file.type.startsWith("audio/")) return;
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.src.startsWith("blob:")) URL.revokeObjectURL(audio.src);
    audio.src = URL.createObjectURL(file);
    audio.load();
    setTrack(file.name.replace(/\.[^/.]+$/, "").toUpperCase());
    audio.play().then(() => setPlayerState("playing")).catch(() => setPlayerState("paused"));
  };
  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio?.src) return fileRef.current?.click();
    if (audio.paused) audio.play(); else audio.pause();
  };
  const stop = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setPlayerState(audio.src ? "paused" : "idle");
  };
  const seek = (amount: number) => {
    const audio = audioRef.current;
    if (!audio?.src) return;
    audio.currentTime = Math.min(Math.max(audio.currentTime + amount, 0), audio.duration || 0);
  };
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    Object.assign(dragRef.current, { active: true, x: event.clientX, y: event.clientY });
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = event.clientX - dragRef.current.x;
    const dy = event.clientY - dragRef.current.y;
    dragRef.current.targetX = THREE.MathUtils.clamp(dragRef.current.targetX + dx * 0.006, -0.75, 0.75);
    dragRef.current.targetY = THREE.MathUtils.clamp(dragRef.current.targetY + dy * 0.004, -0.32, 0.42);
    Object.assign(dragRef.current, { x: event.clientX, y: event.clientY });
  };
  const progress = duration ? (elapsed / duration) * 100 : 0;

  return (
    <main className={`experience ${isDraggingFile ? "file-dragging" : ""}`} onDragEnter={(event: DragEvent) => { event.preventDefault(); setIsDraggingFile(true); }} onDragOver={(event: DragEvent) => event.preventDefault()} onDragLeave={(event: DragEvent) => { if (event.currentTarget === event.target) setIsDraggingFile(false); }} onDrop={(event: DragEvent) => { event.preventDefault(); setIsDraggingFile(false); loadFile(event.dataTransfer.files[0]); }}>
      <div className="grain" />
      <header className="topbar">
        <a href="#player" className="brand" aria-label="T-PS1 home"><span>SONORA</span><b>T–PS1</b></a>
        <div className="status"><span className="status-dot" /> SYSTEM {playerState === "playing" ? "RUNNING" : "STANDBY"}</div>
        <button className="load-link" onClick={() => fileRef.current?.click()}>LOAD AUDIO <span>↗</span></button>
      </header>
      <section className="hero" id="player">
        <div className="hero-copy">
          <p className="eyebrow">PERSONAL STEREO / 2026 RESTORATION</p>
          <h1>VISIBLE<br /><em>SOUND.</em></h1>
          <p className="intro">A transparent study in motion, magnetism and mechanical precision. Built for the music you already own.</p>
          <div className="spec-row"><span><b>01</b> QUARTZ DRIVE</span><span><b>02</b> DUAL CAPSTAN</span><span><b>03</b> TYPE IV</span></div>
        </div>
        <div className="canvas-wrap" ref={mountRef} aria-label="Interactive three-dimensional transparent cassette player. Drag to rotate." onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={() => { dragRef.current.active = false; }} onPointerCancel={() => { dragRef.current.active = false; }}>
          <div className="drag-hint"><span>↔</span> DRAG TO INSPECT</div>
        </div>
        <div className="technical-note"><span>MAGNETIC SIGNAL PATH</span><div className="line" /><p>Precision-machined alloy chassis.<br />Optical polymer outer shell.</p></div>
      </section>
      <section className="control-deck" aria-label="Cassette controls">
        <div className="track-meta"><span>NOW PLAYING</span><strong>{track}</strong></div>
        <div className="transport"><button onClick={() => seek(-10)} aria-label="Rewind 10 seconds">◀◀</button><button className="play" onClick={togglePlay} aria-label={playerState === "playing" ? "Pause" : "Play"}>{playerState === "playing" ? "Ⅱ" : "▶"}</button><button onClick={stop} aria-label="Stop">■</button><button onClick={() => seek(10)} aria-label="Forward 10 seconds">▶▶</button></div>
        <div className="timeline"><span>{formatTime(elapsed)}</span><div className="progress"><i style={{ width: `${progress}%` }} /></div><span>{formatTime(duration)}</span></div>
        <label className="volume">VOL<input type="range" min="0" max="1" step="0.01" value={volume} onChange={(event) => { const value = Number(event.target.value); setVolume(value); if (audioRef.current) audioRef.current.volume = value; }} /></label>
      </section>
      <button className="drop-zone" onClick={() => fileRef.current?.click()}><span className="drop-icon">＋</span><span><b>DROP YOUR MP3 ANYWHERE</b><small>or click to browse · audio stays on your device</small></span></button>
      <footer><span>INDUSTRIAL OBJECT NO. 001</span><span>DESIGNED FOR HEADPHONES</span><span>32° N / 118° W</span></footer>
      <div className="drop-overlay"><span>RELEASE TO LOAD TAPE</span></div>
      <input ref={fileRef} hidden type="file" accept="audio/*,.mp3" onChange={(event) => loadFile(event.target.files?.[0])} />
      <audio ref={audioRef} onPlay={() => { setPlayerState("playing"); animationRef.current.playing = true; }} onPause={() => { if (audioRef.current?.src) setPlayerState("paused"); animationRef.current.playing = false; }} onEnded={() => { setPlayerState("paused"); animationRef.current.playing = false; }} onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)} onTimeUpdate={(event) => setElapsed(event.currentTarget.currentTime)} />
    </main>
  );
}
