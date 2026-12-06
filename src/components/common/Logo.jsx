// Size comes from className (default w-9 h-9) so callers can resize it.
const Logo = ({ className = "w-9 h-9" }) => {
  return (
    <img
      src="/favicon.svg"
      alt="Lafz Diary"
      className={`rounded-lg flex-shrink-0 ${className}`}
    />
  );
};

export default Logo;
