import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getStats, apiError } from "../services/api";
import Card from "../components/common/Card";
import LoadingSpinner from "../components/common/LoadingSpinner";
import Alert from "../components/common/Alert";
import EmptyState from "../components/common/EmptyState";
import { formatDate } from "../utils/format";

export default function Interviews() {
  const [upcoming, setUpcoming] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stats = await getStats();
        if (!cancelled) setUpcoming(stats?.upcomingInterviews || []);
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

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Interview Tracking</h1>

      {error ? (
        <Alert message={error} />
      ) : loading ? (
        <LoadingSpinner label="Loading interviews…" />
      ) : !upcoming || upcoming.length === 0 ? (
        <EmptyState
          title="No upcoming interviews"
          message="Applications with future interview dates will appear here."
        />
      ) : (
        <Card title={`Upcoming interviews (${upcoming.length})`}>
          <ul className="flex flex-col divide-y divide-slate-100">
            {upcoming.map((a) => (
              <li
                key={a._id}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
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
                    Job type: {a.jobType}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-slate-800">
                    {formatDate(a.interviewDate)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {a.status === "Interview" ? "Status: Interview" : "Status: pending interview"}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
