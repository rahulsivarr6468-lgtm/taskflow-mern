const styles = {
  Applied: "bg-blue-100 text-blue-800",
  Shortlisted: "bg-amber-100 text-amber-800",
  Interview: "bg-violet-100 text-violet-800",
  Selected: "bg-emerald-100 text-emerald-800",
  Rejected: "bg-rose-100 text-rose-800",
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        styles[status] || "bg-slate-100 text-slate-700"
      }`}
    >
      {status}
    </span>
  );
}
