import { ContactShadows } from '@react-three/drei';
import type { ResolvedColorScheme } from '../../../shared/theme/color-scheme.service';
import { getCozyLightingPreset } from './day-night.service';

interface CozyLightingRigProps {
  resolvedScheme: ResolvedColorScheme;
}

export function CozyLightingRig({ resolvedScheme }: CozyLightingRigProps) {
  const preset = getCozyLightingPreset(resolvedScheme);

  return (
    <>
      <color attach="background" args={[preset.backgroundHex]} />
      <fog attach="fog" args={[preset.backgroundHex, 24, 42]} />

      <ambientLight color={preset.ambientColor} intensity={preset.ambientIntensity} />
      <hemisphereLight
        args={[preset.ambientColor, preset.isNight ? '#1b2030' : '#d6c1a5', preset.isNight ? 0.35 : 0.55]}
      />

      <directionalLight
        position={[preset.sunPosition[0], preset.sunPosition[1], preset.sunPosition[2]]}
        color={preset.sunColor}
        intensity={preset.sunIntensity}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={34}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-bias={-0.0005}
      />

      {/* Luz calida interior de lampara en escritorio del Jefe y zona de cafe */}
      <pointLight
        position={[0.8, 2.3, -3.2]}
        color="#FFB463"
        intensity={preset.warmLampIntensity}
        distance={9}
        decay={2}
      />
      <pointLight
        position={[5.0, 2.2, -1.1]}
        color="#FFC580"
        intensity={preset.warmLampIntensity * 0.75}
        distance={8}
        decay={2}
      />

      <ContactShadows
        position={[0, 0.01, 0]}
        opacity={preset.isNight ? 0.45 : 0.32}
        scale={18}
        blur={2.2}
        far={6}
      />
    </>
  );
}
