const base = {
  width: 18,
  height: 18,
  viewBox: '0 0 20 20',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

export function DriveIcon(props) {
  return (
    <svg {...base} {...props}>
      <rect x="3" y="5" width="14" height="10" rx="2" />
      <path d="M3 11h14" />
      <circle cx="13" cy="13" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ScanIcon(props) {
  return (
    <svg {...base} {...props}>
      <circle cx="9" cy="9" r="5.5" />
      <path d="m17 17-3.5-3.5" />
    </svg>
  );
}

export function DuplicatesIcon(props) {
  return (
    <svg {...base} {...props}>
      <rect x="7" y="7" width="9" height="9" rx="1.5" />
      <path d="M4 12.5V5.5A1.5 1.5 0 0 1 5.5 4h7" />
    </svg>
  );
}

export function SettingsIcon(props) {
  return (
    <svg {...base} {...props}>
      <circle cx="10" cy="10" r="2.4" />
      <path d="M10 3.2v1.6M10 15.2v1.6M16.8 10h-1.6M4.8 10H3.2M14.9 5.1l-1.13 1.13M6.23 13.77 5.1 14.9M14.9 14.9l-1.13-1.13M6.23 6.23 5.1 5.1" />
    </svg>
  );
}

export function ChevronRightIcon(props) {
  return (
    <svg {...base} width={14} height={14} {...props}>
      <path d="m7 4 6 6-6 6" />
    </svg>
  );
}

export function FolderIcon(props) {
  return (
    <svg {...base} {...props}>
      <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h3.6l1.4 1.8H15.5A1.5 1.5 0 0 1 17 8.3v5.2A1.5 1.5 0 0 1 15.5 15h-11A1.5 1.5 0 0 1 3 13.5z" />
    </svg>
  );
}

export function ArrowUpRightIcon(props) {
  return (
    <svg {...base} width={13} height={13} {...props}>
      <path d="M6 14 14 6M8 6h6v6" />
    </svg>
  );
}

export function TrashIcon(props) {
  return (
    <svg {...base} width={13} height={13} {...props}>
      <path d="M4 6h12M8 6V4.5A1.5 1.5 0 0 1 9.5 3h1A1.5 1.5 0 0 1 12 4.5V6m-6.5 0 .6 9.2A1.5 1.5 0 0 0 7.6 16.6h4.8a1.5 1.5 0 0 0 1.5-1.4L14.5 6" />
    </svg>
  );
}

export function CheckIcon(props) {
  return (
    <svg {...base} width={12} height={12} {...props}>
      <path d="m4 10.5 3.5 3.5L16 5.5" />
    </svg>
  );
}

export function AlertIcon(props) {
  return (
    <svg {...base} width={12} height={12} {...props}>
      <path d="M10 3.5 17 15.5H3z" />
      <path d="M10 8.3v3M10 13.6v.1" />
    </svg>
  );
}

export function InboxIcon(props) {
  return (
    <svg {...base} width={32} height={32} {...props}>
      <path d="M4 11 6.5 4h11L20 11M4 11v6a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 17v-6M4 11h4.2l1 2.3h5.6l1-2.3H20" />
    </svg>
  );
}

export function AppsIcon(props) {
  return (
    <svg {...base} {...props}>
      <rect x="3" y="3" width="6" height="6" rx="1.2" />
      <rect x="11" y="3" width="6" height="6" rx="1.2" />
      <rect x="3" y="11" width="6" height="6" rx="1.2" />
      <rect x="11" y="11" width="6" height="6" rx="1.2" />
    </svg>
  );
}

export function MoveIcon(props) {
  return (
    <svg {...base} width={13} height={13} {...props}>
      <path d="M10 3v14M10 3 6.5 6.5M10 3l3.5 3.5M10 17l-3.5-3.5M10 17l3.5-3.5" />
    </svg>
  );
}

export function XIcon(props) {
  return (
    <svg {...base} width={14} height={14} {...props}>
      <path d="M5 5l10 10M15 5 5 15" />
    </svg>
  );
}

export function KeyIcon(props) {
  return (
    <svg {...base} {...props}>
      <circle cx="7" cy="13" r="3" />
      <path d="m9.2 10.8 6.3-6.3M13 8l1.6 1.6M15.3 5.7l1.6 1.6" />
    </svg>
  );
}
