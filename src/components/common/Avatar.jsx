import { useState } from "react";

const SIZES = {
  sm: "w-8 h-8 text-sm",
  md: "w-12 h-12 text-lg",
  lg: "w-24 h-24 text-3xl",
};

// User picture, or the name's initial on an indigo circle (also when the image fails to load).
const Avatar = ({ src, name, size = "md", className = "" }) => {
  const [failedSrc, setFailedSrc] = useState(null);
  const sizeClasses = SIZES[size] || SIZES.md;
  const base = `${sizeClasses} rounded-full flex-shrink-0 ${className}`;
  const initial = name?.trim().charAt(0).toUpperCase() || "?";

  if (src && src !== failedSrc) {
    return (
      <img
        src={src}
        alt={name || "Avatar"}
        className={`${base} object-cover bg-slate-100`}
        onError={() => setFailedSrc(src)}
      />
    );
  }

  return (
    <span
      role="img"
      aria-label={name || "Avatar"}
      className={`${base} inline-flex items-center justify-center bg-indigo-600 text-white font-semibold select-none`}
    >
      {initial}
    </span>
  );
};

export default Avatar;
