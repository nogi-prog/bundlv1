import type { SVGProps } from 'react';

const svg = (children: React.ReactNode) => (p: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}>
    {children}
  </svg>
);

export const Bell       = svg(<><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></>);
export const User       = svg(<><circle cx={12} cy={8} r={4} /><path d="M4 21c0-4 4-7 8-7s8 3 8 7" /></>);
export const SearchIcon = svg(<><circle cx={11} cy={11} r={7} /><path d="m21 21-4.3-4.3" /></>);
export const Plus       = svg(<path d="M12 5v14M5 12h14" />);
export const Minus      = svg(<path d="M5 12h14" />);
export const Clock      = svg(<><circle cx={12} cy={12} r={10} /><path d="M12 6v6l4 2" /></>);
export const Users      = svg(<><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx={9} cy={7} r={4} /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>);
export const Check      = svg(<path d="M20 6 9 17l-5-5" />);
export const X          = svg(<path d="M18 6 6 18M6 6l12 12" />);
export const MapPin     = svg(<><path d="M20 10c0 7-8 12-8 12s-8-5-8-12a8 8 0 0 1 16 0Z" /><circle cx={12} cy={10} r={3} /></>);
export const Shield     = svg(<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />);
export const Star       = (p: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...p}>
    <path d="m12 17.27 6.18 3.73-1.64-7.03L22 9.24l-7.19-.62L12 2 9.19 8.62 2 9.24l5.46 4.73L5.82 21z" />
  </svg>
);
export const CreditCard = svg(<><rect x={2} y={5} width={20} height={14} rx={2} /><path d="M2 10h20" /></>);
export const Info       = svg(<><circle cx={12} cy={12} r={10} /><path d="M12 16v-4M12 8h.01" /></>);
export const Alert      = svg(<><path d="m10.29 3.86-8.12 14a2 2 0 0 0 1.71 3h16.24a2 2 0 0 0 1.71-3l-8.12-14a2 2 0 0 0-3.42 0Z" /><path d="M12 9v4M12 17h.01" /></>);
export const Sparkle    = svg(<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8" />);
export const Flame      = svg(<><path d="M8.5 14.5A2.5 2.5 0 0 0 11 17c1.5 0 2.8-1 3.2-2.5.7-2.2-2.2-4-1.2-6 .5-1 1-3-1-3-1.5 0-3 1-4 3-1 2-1 5 .5 6" /><path d="M14.5 2a6 6 0 0 1 2 5c0 1.5-1.5 3.5-3 5-1.5 1.5-3 3-3 5a4 4 0 0 0 8 0c0-2-1.5-3.5-1.5-5" /></>);
export const Chevron      = svg(<path d="m9 18 6-6-6-6" />);
export const ChevronRight = svg(<path d="m9 18 6-6-6-6" />);
export const ChevronLeft  = svg(<path d="m15 18-6-6 6-6" />);
export const Loader2      = svg(<path d="M21 12a9 9 0 1 1-6.219-8.56" />);
export const QrCode       = svg(<><rect x={3}  y={3}  width={7} height={7} /><rect x={14} y={3}  width={7} height={7} /><rect x={3}  y={14} width={7} height={7} /><path d="M14 14h3v3h-3zM17 17h4v4h-4zM14 20h3" /></>);
export const Copy         = svg(<><rect x={9} y={9} width={13} height={13} rx={2} /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>);
export const TrendUp      = svg(<><path d="m22 7-8.5 8.5-5-5L2 17" /><path d="M16 7h6v6" /></>);
export const Settings     = svg(<><circle cx={12} cy={12} r={3} /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></>);
export const Package    = svg(<><path d="m7.5 4.27 9 5.15" /><path d="M21 8 12 13 3 8" /><path d="M3 8v8l9 5 9-5V8" /><path d="M12 22V13" /></>);
export const Store      = svg(<><path d="m2 7 2-4h16l2 4" /><path d="M4 7v13a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V7" /><path d="M2 7a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" /></>);
export const Receipt    = svg(<><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" /><path d="M8 8h8M8 12h8M8 16h5" /></>);
export const LogOut     = svg(<><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></>);
