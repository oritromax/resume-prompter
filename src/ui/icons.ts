import {
  ArrowLeft, ArrowRight, Briefcase, BrainCircuit, Building2, Check, ChevronDown, CircleCheck, Clock, Code, Copy,
  Download, ExternalLink, Eye, FileText, Globe, GraduationCap, Handshake, Image, ImageOff, Info, Layers,
  Lightbulb, ListChecks, Lock, MessagesSquare, Palette, Plus, Rocket, RotateCcw, Route, Search, ShieldCheck,
  Sparkles, Star, Terminal, TriangleAlert, Type, Users, WandSparkles, Wrench, X,
} from 'lucide-static';

/** Strip Lucide's fixed size and class so CSS controls both. */
const clean = (svg: string) => svg
  .replace(/\s(width|height)="24"/g, '')
  .replace(/class="[^"]*"/, 'class="i" aria-hidden="true" focusable="false"')
  .replace(/\n\s*/g, ' ');

const raw = {
  arrowLeft: ArrowLeft, arrowRight: ArrowRight, briefcase: Briefcase, check: Check, chevron: ChevronDown,
  checkCircle: CircleCheck, clock: Clock, copy: Copy, download: Download, external: ExternalLink, eye: Eye,
  file: FileText, globe: Globe, image: Image, imageOff: ImageOff, info: Info, bulb: Lightbulb, list: ListChecks,
  lock: Lock, chat: MessagesSquare, palette: Palette, plus: Plus, reset: RotateCcw, search: Search,
  shield: ShieldCheck, sparkles: Sparkles, star: Star, terminal: Terminal, warn: TriangleAlert, type: Type,
  wand: WandSparkles, wrench: Wrench, x: X, route: Route, layers: Layers,
  // job types
  AI: Sparkles, ML: BrainCircuit, SWE: Code, STF: Layers, EM: Users, NG: GraduationCap, CS: Route,
  SUP: Rocket, FDE: Handshake, ENT: Building2,
};
export type IconName = keyof typeof raw;
const cache: Partial<Record<IconName, string>> = {};
export const icon = (n: IconName | string) => (cache[n as IconName] ??= clean(raw[n as IconName] || Info));
