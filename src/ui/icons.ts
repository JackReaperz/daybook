import {
  ArrowUpDown,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Flame,
  HelpCircle,
  Inbox,
  Kanban,
  LayoutDashboard,
  List,
  Mail,
  MessageCircle,
  MessageSquare,
  Moon,
  Palette,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Sun,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide';

type IconNode = [string, Record<string, string | number>][];

const ICONS: Record<string, IconNode> = {
  dashboard: LayoutDashboard as unknown as IconNode,
  find: Compass as unknown as IconNode,
  pipeline: Users as unknown as IconNode,
  templates: FileText as unknown as IconNode,
  settings: Settings as unknown as IconNode,
  plus: Plus as unknown as IconNode,
  download: Download as unknown as IconNode,
  upload: Upload as unknown as IconNode,
  sun: Sun as unknown as IconNode,
  moon: Moon as unknown as IconNode,
  phone: Phone as unknown as IconNode,
  whatsapp: MessageCircle as unknown as IconNode,
  vcard: UserPlus as unknown as IconNode,
  calendar: CalendarPlus as unknown as IconNode,
  copy: Copy as unknown as IconNode,
  check: Check as unknown as IconNode,
  trash: Trash2 as unknown as IconNode,
  close: X as unknown as IconNode,
  search: Search as unknown as IconNode,
  external: ExternalLink as unknown as IconNode,
  csv: FileSpreadsheet as unknown as IconNode,
  list: List as unknown as IconNode,
  kanban: Kanban as unknown as IconNode,
  collapse: ChevronLeft as unknown as IconNode,
  expand: ChevronRight as unknown as IconNode,
  flame: Flame as unknown as IconNode,
  help: HelpCircle as unknown as IconNode,
  soundOn: Volume2 as unknown as IconNode,
  soundOff: VolumeX as unknown as IconNode,
  inbox: Inbox as unknown as IconNode,
  roleplay: MessageSquare as unknown as IconNode,
  sort: ArrowUpDown as unknown as IconNode,
  palette: Palette as unknown as IconNode,
  mail: Mail as unknown as IconNode,
  reset: RotateCcw as unknown as IconNode,
};

export function iconSvg(name: keyof typeof ICONS, size = 16): string {
  const nodes = ICONS[name];
  if (!nodes) return '';
  const inner = nodes
    .map(([tag, attrs]) => {
      const attrStr = Object.entries(attrs)
        .map(([k, v]) => `${k}="${String(v)}"`)
        .join(' ');
      return `<${tag} ${attrStr}></${tag}>`;
    })
    .join('');

  return `<svg class="icon" xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}
