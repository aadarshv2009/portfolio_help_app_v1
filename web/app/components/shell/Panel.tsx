export default function Panel({
  title,
  action,
  children,
  className,
}: {
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-lg ${className ?? ""}`}
      style={{ background: "var(--bg-surface)", border: "1px solid var(--border-hairline)" }}
    >
      {title && (
        <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: "1px solid var(--border-hairline)" }}>
          <h3 className="text-sm font-semibold">{title}</h3>
          {action}
        </div>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}
