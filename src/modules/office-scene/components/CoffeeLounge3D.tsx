import { RoundedBox } from '@react-three/drei';
import { useEffect, useState } from 'react';
import { SteamParticles } from '../effects/SteamParticles';
import { useSceneStore } from '../scene.store';

interface CoffeeLounge3DProps {
  idleAgentsCount: number;
}

export function CoffeeLounge3D({ idleAgentsCount }: CoffeeLounge3DProps) {
  const [hovered, setHovered] = useState(false);
  const focusCoffeeLounge = useSceneStore((state) => state.focusCoffeeLounge);
  const setHoveredLabel = useSceneStore((state) => state.setHoveredLabel);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  return (
    <group
      position={[5.3, 0, -1.6]}
      onClick={(event) => {
        event.stopPropagation();
        focusCoffeeLounge();
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
        setHoveredLabel(`Zona de Cafe (${idleAgentsCount} libres)`);
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
        setHoveredLabel(null);
      }}
    >
      {/* Barra de cafe de madera calida */}
      <RoundedBox
        args={[1.9, 0.9, 0.78]}
        radius={0.05}
        smoothness={3}
        position={[0, 0.45, -0.75]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={hovered ? '#9C6D46' : '#8A5F3C'} roughness={0.78} />
      </RoundedBox>

      {/* Cubierta crema de la barra */}
      <RoundedBox
        args={[2.0, 0.08, 0.86]}
        radius={0.03}
        smoothness={2}
        position={[0, 0.92, -0.75]}
        castShadow
      >
        <meshStandardMaterial color="#EFE6D8" roughness={0.6} />
      </RoundedBox>

      {/* Cafetera espresso estilizada Terracota */}
      <group position={[-0.45, 0.96, -0.78]}>
        <RoundedBox args={[0.42, 0.48, 0.36]} radius={0.05} smoothness={2} position={[0, 0.24, 0]} castShadow>
          <meshStandardMaterial color="#D97757" roughness={0.5} />
        </RoundedBox>
        <RoundedBox args={[0.3, 0.14, 0.22]} radius={0.02} smoothness={2} position={[0, 0.36, 0.14]} castShadow>
          <meshStandardMaterial color="#464E5D" metalness={0.4} roughness={0.35} />
        </RoundedBox>
      </group>

      {/* Taza de ceramica con vapor animado */}
      <group position={[0.28, 0.96, -0.68]}>
        <mesh position={[0, 0.08, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.065, 0.15, 12]} />
          <meshStandardMaterial color="#FFF9F0" roughness={0.4} />
        </mesh>
        <SteamParticles position={[0, 0.18, 0]} active />
      </group>

      {/* Mesita redonda baja Cozy */}
      <group position={[0.25, 0, 0.78]}>
        <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.52, 0.52, 0.07, 18]} />
          <meshStandardMaterial color="#C89A6D" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.23, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.09, 0.44, 10]} />
          <meshStandardMaterial color="#6D4C32" roughness={0.75} />
        </mesh>
      </group>
    </group>
  );
}
