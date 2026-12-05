const Logo = ({ className = "" }) => {
  return (
    <img
      src="/favicon.svg"
      alt="Lafz Diary"
      className={`w-9 h-9 rounded-lg flex-shrink-0 ${className}`}
    />
  );
};

export default Logo;
