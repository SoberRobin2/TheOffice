import { MorphIcon, type IconInput, type MorphIconProps } from 'morphicons/react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Briefcase,
  Car,
  Check,
  CheckCircle2,
  ClipboardList,
  Coffee,
  Copy,
  Cpu,
  Download,
  Eye,
  FileText,
  Key,
  LayoutGrid,
  Menu,
  Moon,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide';

export const COZY_ICONS = {
  alert: AlertTriangle,
  arrowRight: ArrowRight,
  award: Award,
  briefcase: Briefcase,
  car: Car,
  check: Check,
  checkCircle: CheckCircle2,
  clipboard: ClipboardList,
  coffee: Coffee,
  copy: Copy,
  cpu: Cpu,
  download: Download,
  eye: Eye,
  fileText: FileText,
  grid: LayoutGrid,
  key: Key,
  menu: Menu,
  moon: Moon,
  pause: Pause,
  play: Play,
  plus: Plus,
  refresh: RefreshCw,
  send: Send,
  settings: Settings,
  shieldCheck: ShieldCheck,
  sparkles: Sparkles,
  sun: Sun,
  trash: Trash2,
  upload: Upload,
  userPlus: UserPlus,
  users: Users,
  close: X,
} as const satisfies Record<string, IconInput>;

export type CozyIconName = keyof typeof COZY_ICONS;

export interface CozyIconProps
  extends Omit<MorphIconProps, 'icon' | 'strokeLinecap' | 'strokeLinejoin'> {
  name: CozyIconName;
}

/**
 * Envoltorio armonizado de morphicons + lucide para el estilo Cozy Low-Poly:
 * trazos redondeados suaves, fisica de resorte organica y respeto a prefers-reduced-motion.
 */
export function CozyIcon({
  name,
  size = 18,
  strokeWidth = 1.85,
  reducedMotion = 'user',
  ...rest
}: CozyIconProps) {
  return (
    <MorphIcon
      icon={COZY_ICONS[name]}
      size={size}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      reducedMotion={reducedMotion}
      {...rest}
    />
  );
}
