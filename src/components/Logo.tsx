export default function Logo({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className="h-6 w-6 rounded-md bg-brand" />
      <span className="font-semibold">Study Circle</span>
    </div>
  );
}


