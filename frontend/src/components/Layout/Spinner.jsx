const Spinner = ({
  size = "md",
  text = "Loading...",
  fullScreen = true,
}) => {
  const sizeClasses = {
    sm: "w-6 h-6 border-2",
    md: "w-10 h-10 border-4",
    lg: "w-16 h-16 border-4",
  };

  return (
    <div
      className={`flex flex-col justify-center items-center text-center gap-4 ${
        fullScreen ? "h-screen" : ""
      }`}
    >
      <div
        className={`animate-spin rounded-full border-t-transparent border-blue-500 ${sizeClasses[size]}`}
      />

      <p className="text-gray-600 text-sm sm:text-base">{text}</p>
    </div>
  );
};

export default Spinner;