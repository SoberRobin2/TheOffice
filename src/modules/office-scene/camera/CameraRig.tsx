import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, type ComponentRef } from 'react';
import * as THREE from 'three';
import { getCameraPoseForTarget, useSceneStore } from '../scene.store';

type OrbitControlsInstance = ComponentRef<typeof OrbitControls>;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function CameraRig() {
  const controlsRef = useRef<OrbitControlsInstance | null>(null);
  const { camera } = useThree();

  const activeTarget = useSceneStore((state) => state.activeTarget);
  const transitionId = useSceneStore((state) => state.cameraTransitionId);

  const desiredPos = useRef(new THREE.Vector3(11.5, 9.8, 12.2));
  const desiredLookAt = useRef(new THREE.Vector3(0, 0.7, 0.2));
  const isAnimating = useRef(false);

  useEffect(() => {
    const pose = getCameraPoseForTarget(activeTarget);
    desiredPos.current.set(pose.position[0], pose.position[1], pose.position[2]);
    desiredLookAt.current.set(pose.lookAt[0], pose.lookAt[1], pose.lookAt[2]);

    if (prefersReducedMotion()) {
      camera.position.copy(desiredPos.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredLookAt.current);
        controlsRef.current.update();
      }
      isAnimating.current = false;
      return;
    }

    isAnimating.current = true;
  }, [activeTarget, transitionId, camera]);

  useFrame((_, delta) => {
    if (!isAnimating.current || !controlsRef.current) return;

    const smoothFactor = 1 - Math.exp(-5.2 * Math.min(delta, 0.1));
    camera.position.lerp(desiredPos.current, smoothFactor);
    controlsRef.current.target.lerp(desiredLookAt.current, smoothFactor);
    controlsRef.current.update();

    const posDone = camera.position.distanceTo(desiredPos.current) < 0.04;
    const lookDone = controlsRef.current.target.distanceTo(desiredLookAt.current) < 0.04;
    if (posDone && lookDone) {
      isAnimating.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      minDistance={5.5}
      maxDistance={23}
      minPolarAngle={Math.PI * 0.16}
      maxPolarAngle={Math.PI * 0.44}
      onStart={() => {
        // Cede el control de inmediato si el Jefe orbita manualmente
        isAnimating.current = false;
      }}
    />
  );
}
