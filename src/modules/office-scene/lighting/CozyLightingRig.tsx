import { ContactShadows } from '@react-three/drei';
import type { ResolvedColorScheme } from '../../../shared/theme/color-scheme.service';
import type { OfficeBiomeId } from '../biomes/biome.types';
import { getCozyLightingPreset } from './day-night.service';

interface CozyLightingRigProps {
  resolvedScheme: ResolvedColorScheme;
  biome: OfficeBiomeId;
}

export function CozyLightingRig({ resolvedScheme, biome }: CozyLightingRigProps) {
  const preset = getCozyLightingPreset(resolvedScheme, undefined, biome);

  return (
    <>
      <color attach="background" args={[preset.backgroundHex]} />
      <fog attach="fog" args={[preset.backgroundHex, preset.fogNear, preset.fogFar]} />

      <ambientLight color={preset.ambientColor} intensity={preset.ambientIntensity} />
      <hemisphereLight
        args={[
          preset.ambientColor,
          preset.isNight ? '#1b2030' : '#c8b89e',
          preset.isNight ? 0.38 : 0.58,
        ]}
      />

      <directionalLight
        position={[preset.sunPosition[0], preset.sunPosition[1], preset.sunPosition[2]]}
        color={preset.sunColor}
        intensity={preset.sunIntensity}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={48}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
        shadow-bias={-0.0005}
      />

      {/* Luz calida interior de lamparas y farolas cercanas a la terraza */}
      <pointLight
        position={[0.8, 2.3, -3.2]}
        color="#FFB463"
        intensity={preset.warmLampIntensity}
        distance={10}
        decay={2}
      />
      <pointLight
        position={[5.0, 2.2, -1.1]}
        color="#FFC580"
        intensity={preset.warmLampIntensity * 0.8}
        distance={9}
        decay={2}
      />
      {preset.isNight && (
        <pointLight
          position={[0, 1.8, -6.5]}
          color="#FFB86B"
          intensity={1.35}
          distance={12}
          decay={2}
        />
      )}

      <ContactShadows
        position={[0, 0.01, 0]}
        opacity={preset.isNight ? 0.42 : 0.3}
        scale={20}
        blur={2.2}
        far={6}
      />
    </>
  );
}
