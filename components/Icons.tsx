// Crisp vector icons for native mobile feel (inactive: clean stroke, active: filled).
// Zero external dependencies; inherits currentColor so light, dark, and festival themes stay intact.

type IconProps = {
  active?: boolean;
  size?: number;
};

export function HomeTabIcon({ active = false, size = 21 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M3.75 10.6L12 3.75l8.25 6.85V19.5a1.5 1.5 0 0 1-1.5 1.5h-4.25v-5.75a1.5 1.5 0 0 0-1.5-1.5h-2a1.5 1.5 0 0 0-1.5 1.5V21H5.25a1.5 1.5 0 0 1-1.5-1.5v-8.9Z"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={active ? 1.6 : 1.85}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PanchangTabIcon({ active = false, size = 21 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <rect
        x="3.5"
        y="5"
        width="17"
        height="15.5"
        rx="3"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? 0.16 : 0}
        stroke="currentColor"
        strokeWidth={1.85}
      />
      <path d="M8 3.25V6.5M16 3.25V6.5M3.5 9.75h17" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" />
      <path
        d="M14.2 13.4a3.1 3.1 0 1 0 2.85 4.3 2.55 2.55 0 0 1-2.85-4.3Z"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={1.55}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PujaTabIcon({ active = false, size = 21 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M12 3.5c1.65 2.15 2.4 3.7 2.4 5a2.4 2.4 0 1 1-4.8 0c0-1.3.75-2.85 2.4-5Z"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.25 13.5h15.5c-.45 3.65-3.6 6.25-7.75 6.25s-7.3-2.6-7.75-6.25Z"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? 0.22 : 0}
        stroke="currentColor"
        strokeWidth={1.85}
        strokeLinejoin="round"
      />
      <path d="M9 20.5h6" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" />
    </svg>
  );
}

export function KundliTabIcon({ active = false, size = 21 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <rect
        x="4"
        y="4"
        width="16"
        height="16"
        rx="2.75"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? 0.14 : 0}
        stroke="currentColor"
        strokeWidth={1.85}
      />
      <path
        d="M12 4.25 19.75 12 12 19.75 4.25 12 12 4.25Z"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? 0.22 : 0}
        stroke="currentColor"
        strokeWidth={1.55}
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" />
    </svg>
  );
}

export function ProfileTabIcon({ active = false, size = 21 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <circle
        cx="12"
        cy="8.25"
        r="3.5"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={1.85}
      />
      <path
        d="M5 19.5c.85-3.35 3.65-5.25 7-5.25s6.15 1.9 7 5.25"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? 0.2 : 0}
        stroke="currentColor"
        strokeWidth={1.85}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PlayGlyph({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M7.5 5.45a1 1 0 0 1 1.52-.85l10.2 6.55a1 1 0 0 1 0 1.7l-10.2 6.55a1 1 0 0 1-1.52-.85V5.45Z" />
    </svg>
  );
}

export function PauseGlyph({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      <rect x="6.5" y="5" width="4" height="14" rx="1.4" />
      <rect x="13.5" y="5" width="4" height="14" rx="1.4" />
    </svg>
  );
}

export function PrevGlyph({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      <rect x="5" y="5.5" width="2.4" height="13" rx="1.2" />
      <path d="M18.25 6.1a1 1 0 0 0-1.52-.85l-8.2 5.9a1 1 0 0 0 0 1.7l8.2 5.9a1 1 0 0 0 1.52-.85V6.1Z" />
    </svg>
  );
}

export function NextGlyph({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      <rect x="16.6" y="5.5" width="2.4" height="13" rx="1.2" />
      <path d="M5.75 6.1a1 1 0 0 1 1.52-.85l8.2 5.9a1 1 0 0 1 0 1.7l-8.2 5.9a1 1 0 0 1-1.52-.85V6.1Z" />
    </svg>
  );
}

export function CloseGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <path d="M6.5 6.5l11 11m0-11l-11 11" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
