export function BrandLogo({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="10" fill="#E6F4F1" />
      {/* Leaf silhouette */}
      <path
        d="M25.5 9.5C18.5 9.5 12.5 13.8 11.2 20.4C10.9 21.9 11.4 23.3 12.3 24.3C13.3 25.2 14.7 25.6 16.2 25.3C22.8 24 27 17.8 27 11C27 10.17 26.33 9.5 25.5 9.5Z"
        fill="#0F766E"
        fillOpacity="0.16"
        stroke="#0F766E"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Leaf stem */}
      <path
        d="M10 26.5C12.5 23.5 16.5 19.5 22 15.5"
        stroke="#0F766E"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      {/* Clean air breeze lines */}
      <path
        d="M8.5 13.5H13.5C14.6 13.5 15.5 12.6 15.5 11.5C15.5 10.4 14.6 9.5 13.5 9.5"
        stroke="#0284C7"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M7.5 16.8H11.5"
        stroke="#0284C7"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
