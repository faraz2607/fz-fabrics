"use client";

type LoaderProps = {
  size?: "xs" | "sm" | "md" | "lg";
  label?: string;
  className?: string;
};

const sizeClasses = {
  xs: "h-3 w-3 border-2",
  sm: "h-4 w-4 border-2",
  md: "h-6 w-6 border-2",
  lg: "h-9 w-9 border-[3px]",
};

export default function Loader({ size = "md", label = "Loading", className = "" }: LoaderProps) {
  return (
    <span role="status" aria-label={label} className={`inline-flex shrink-0 items-center justify-center ${className}`}>
      <span aria-hidden="true" className={`animate-spin rounded-full border-current border-t-transparent ${sizeClasses[size]}`} />
      <span className="sr-only">{label}</span>
    </span>
  );
}
