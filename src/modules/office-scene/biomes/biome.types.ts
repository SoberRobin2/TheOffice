export type OfficeBiomeId = 'garden' | 'leonida_keys';

export interface OfficeBiomeOption {
  readonly id: OfficeBiomeId;
  readonly label: string;
  readonly subtitle: string;
}

export const BIOME_STORAGE_KEY = 'theoffice-biome';

export const OFFICE_BIOMES: readonly OfficeBiomeOption[] = [
  {
    id: 'garden',
    label: 'Jardin Boutique',
    subtitle: 'Pradera serena con arboles al viento, estanque, colinas y luciernagas de noche.',
  },
  {
    id: 'leonida_keys',
    label: 'Leonida Keys',
    subtitle: 'Cayo tropical de arena coralina, mar turquesa, palmeras, muelle con lancha y puente sobre el mar.',
  },
] as const;

export function isValidBiomeId(value: string | null): value is OfficeBiomeId {
  return value === 'garden' || value === 'leonida_keys';
}

export function getStoredBiome(): OfficeBiomeId {
  if (typeof window === 'undefined') return 'garden';
  try {
    const raw = window.localStorage.getItem(BIOME_STORAGE_KEY);
    return isValidBiomeId(raw) ? raw : 'garden';
  } catch {
    return 'garden';
  }
}

export function saveStoredBiome(biome: OfficeBiomeId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BIOME_STORAGE_KEY, biome);
  } catch {
    // Permite cambiar el escenario en memoria aunque storage este restringido
  }
}
