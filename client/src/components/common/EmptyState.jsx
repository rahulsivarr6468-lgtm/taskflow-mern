import { Inbox } from "lucide-react";

export default function EmptyState({ title, message, action }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
      <Inbox className="h-8 w-8 text-slate-300" aria-hidden />
      <p className="font-medium text-slate-700">{title}</p>
      {message ? <p className="max-w-sm text-sm text-slate-500">{message}</p> : null}
      {action}
    </div>
  );
}
