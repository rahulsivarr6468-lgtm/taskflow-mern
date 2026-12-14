import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Briefcase,
  CheckCircle2,
  CalendarClock,
  Clock3,
  Sparkles,
  XCircle,
} from "lucide-react";
import { getStats, apiError } from "../services/api";
import Card from "../components/common/Card";
import Alert from "../components/common/Alert";
import LoadingSpinner from "../components/common/LoadingSpinner";
import StatusBadge from "../components/common/StatusBadge";
import { formatDate } from "../utils/format";

const STATUSES = ["Applied", "Shortlisted", "Interview", "Selected"];

function StatCard({ icon: Icon, label, value, accent }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className={`rounded-md p-1.5 ${accent}`}>
          <Icon className="h-5 w-5" aria-hidden />
        </span>
      </div>
      <p className="mt-1 text-3xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const s = await getStats();
        if (!cancelled) setStats(s);
      } catch (err) {
        if (!cancelled) setError(apiError(err).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <LoadingSpinner label="Loading dashboard…" />;
  if (error) return <Alert message={error} />;

  const byStatus = stats?.byStatus || {};
  const total = stats?.total ?? 0;
  const upcoming = stats?.upcomingInterviews || [];
  const recent = stats?.recent || [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-slate-500">
            Your job search at a glance.
          </p>
        </div>
        <Link
          to="/applications/new"
          className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
        >
          New application
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <StatCard
          icon={Briefcase}
          label="Total"
          value={total}
          accent="bg-indigo-100 text-indigo-700"
        />
        <StatCard
          icon={Clock3}
          label="Applied"
          value={byStatus.Applied ?? 0}
          accent="bg-blue-100 text-blue-700"
        />
        <StatCard
          icon={Sparkles}
          label="Shortlisted"
          value={byStatus.Shortlisted ?? 0}
          accent="bg-amber-100 text-amber-700"
        />
        <StatCard
          icon={CalendarClock}
          label="Interview"
          value={byStatus.Interview ?? 0}
          accent="bg-violet-100 text-violet-700"
        />
        <StatCard
          icon={CheckCircle2}
          label="Selected"
          value={byStatus.Selected ?? 0}
          accent="bg-emerald-100 text-emerald-700"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Status breakdown">
          <ul className="flex flex-col gap-3">
            {STATUSES.map((status) => {
              const count = byStatus[status] ?? 0;
              const pct = total ? Math.round((count / total) * 100) : 0;
              return (
                <li key={status}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <StatusBadge status={status} />
                    <span className="text-slate-500">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </li>
              );
            })}
            <li className="flex items-center justify-between pt-1 text-sm text-slate-500">
              <span className="flex items-center gap-1.5">
                <XCircle className="h-4 w-4 text-rose-500" aria-hidden />
                Rejected
              </span>
              <span>{byStatus.Rejected ?? 0}</span>
            </li>
          </ul>
        </Card>

        <Card title="Upcoming interviews">
          {upcoming.length === 0 ? (
            <p className="text-sm text-slate-500">
              No upcoming interviews scheduled.
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-slate-100">
              {upcoming.map((a) => (
                <li
                  key={a._id}
                  className="flex items-center justify-between py-2"
                >
                  <div>
                    <Link
                      to={`/applications/${a._id}`}
                      className="font-medium text-indigo-700 hover:underline"
                    >
                      {a.companyName}
                    </Link>
                    <p className="text-xs text-slate-500">{a.role}</p>
                  </div>
                  <span className="text-sm font-medium text-slate-700">
                    {formatDate(a.interviewDate)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="pt-3">
            <Link
              to="/interviews"
              className="text-sm font-medium text-indigo-600 hover:underline"
            >
              View all interviews →
            </Link>
          </div>
        </Card>
      </div>

      <Card title="Recent applications">
        {recent.length === 0 ? (
          <p className="text-sm text-slate-500">
            No applications yet — add your first one to see statistics.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-slate-100">
            {recent.map((a) => (
              <li
                key={a._id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <div>
                  <Link
                    to={`/applications/${a._id}`}
                    className="font-medium text-indigo-700 hover:underline"
                  >
                    {a.companyName}
                  </Link>
                  <span className="text-slate-500"> · {a.role}</span>
                  <p className="text-xs text-slate-400">
                    Applied {formatDate(a.applicationDate)}
                    {a.location ? ` · ${a.location}` : ""}
                  </p>
                </div>
                <StatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
