import type { ReactNode } from "react";

const svg = (path: ReactNode) =>
  function Icon({ className = "h-5 w-5" }: { className?: string }) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
        {path}
      </svg>
    );
  };

export const HomeIcon = svg(<path d="M4 11l8-7 8 7M6 9.5V20h12V9.5" />);
export const FolderIcon = svg(<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />);
export const ChatIcon = svg(<path d="M4 5h16v11H9l-5 4V5z" />);
export const PenIcon = svg(<path d="M4 20l4-1 11-11-3-3L5 16l-1 4zM14 6l3 3" />);
export const UserIcon = svg(
  <>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" />
  </>,
);
export const UploadIcon = svg(<path d="M12 16V4M7 9l5-5 5 5M5 20h14" />);
export const PlusIcon = svg(<path d="M12 5v14M5 12h14" />);
export const RedoIcon = svg(<path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4" />);
export const CheckIcon = svg(<path d="M5 12.5l4.5 4.5L19 7.5" />);
export const LockIcon = svg(
  <>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </>,
);
export const SearchIcon = svg(
  <>
    <circle cx="11" cy="11" r="6" />
    <path d="M20 20l-4.5-4.5" />
  </>,
);
export const FileIcon = svg(
  <>
    <path d="M7 3h7l5 5v13H7z" />
    <path d="M14 3v5h5" />
  </>,
);
export const PhoneIcon = svg(
  <>
    <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
    <path d="M11 18h2" />
  </>,
);
