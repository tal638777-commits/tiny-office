import { useEffect, useRef, useCallback } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { createRoomElements } from "@/lib/office-room";

export function Office3DScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const composerRef = useRef<EffectComposer | null>(null);
  const animationIdRef = useRef<number>(0);

  const handleResize = useCallback(() => {
    const container = containerRef.current;
    const camera = cameraRef.current;
    const renderer = rendererRef.current;
    const composer = composerRef.current;
    if (!camera || !renderer || !composer || !container) return;

    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
    composer.setSize(container.clientWidth, container.clientHeight);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    try {
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0f0f12);
      sceneRef.current = scene;

      const camera = new THREE.PerspectiveCamera(
        60,
        container.clientWidth / container.clientHeight,
        0.1,
        100
      );
      camera.position.set(0, 5, 15);
      camera.lookAt(0, 2, 0);
      cameraRef.current = camera;

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
      });
      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1;
      container.appendChild(renderer.domElement);
      rendererRef.current = renderer;

      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));

      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(container.clientWidth, container.clientHeight),
        1.5,
        0.4,
        0.85
      );
      bloomPass.threshold = 0.8;
      bloomPass.strength = 1.2;
      bloomPass.radius = 0.5;
      composer.addPass(bloomPass);
      composerRef.current = composer;

      const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
      scene.add(ambientLight);

      const directionalLight = new THREE.DirectionalLight(0xffffff, 0.5);
      directionalLight.position.set(5, 10, 7);
      directionalLight.castShadow = true;
      directionalLight.shadow.mapSize.width = 2048;
      directionalLight.shadow.mapSize.height = 2048;
      directionalLight.shadow.camera.near = 0.5;
      directionalLight.shadow.camera.far = 50;
      directionalLight.shadow.camera.left = -20;
      directionalLight.shadow.camera.right = 20;
      directionalLight.shadow.camera.top = 20;
      directionalLight.shadow.camera.bottom = -20;
      scene.add(directionalLight);

      const neonColors = [0x00ff88, 0x0088ff, 0xaa00ff];
      neonColors.forEach((color, i) => {
        const pointLight = new THREE.PointLight(color, 0.5, 10);
        pointLight.position.set(-6 + i * 6, 2, -6);
        scene.add(pointLight);
      });

      const roomElements = createRoomElements();
      roomElements.forEach((el) => scene.add(el.mesh));

      let animationId: number;
      const animate = () => {
        animationId = requestAnimationFrame(animate);
        composerRef.current?.render();
      };
      animate();

      window.addEventListener("resize", handleResize);

      animationIdRef.current = animationId;

      return () => {
        window.removeEventListener("resize", handleResize);
        cancelAnimationFrame(animationId);
        animationIdRef.current = 0;
        composerRef.current?.dispose();
        rendererRef.current?.dispose();
        const container = containerRef.current;
        const renderer = rendererRef.current;
        if (container && renderer && renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
        sceneRef.current = null;
        cameraRef.current = null;
        rendererRef.current = null;
        composerRef.current = null;
      };
    } catch (error) {
      console.error("Failed to initialize Office3DScene:", error);
    }
  }, [handleResize]);

  return <div ref={containerRef} className="w-full h-full" />;
}
