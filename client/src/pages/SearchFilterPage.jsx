import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { listApplications, apiError } from "../services/api";
import Card from "../components/common/Card";
import LoadingSpinner from "../components/common/LoadingSpinner";
import Alert from "../components/common/Alert";
import EmptyState from "../components/common/EmptyState";
import StatusBadge from "../components/common/StatusBadge";
import { formatDate } from "../utils/format";

const STATUSES = ["Applied", "Shortlisted", "Interview", "Selected", "Rejected"];
const JOB_TYPES = ["Internship", "Full-time"];
const DEBOUNCE_MS = 350;

export default function SearchFilterPage() {
  const [params, setParams] = useState({
    search: "",
    status: "",
    jobType: "",
    sort: "-applicationDate",
  });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);

    // Debounce typing so we don't call the API on every keystroke. The
    // cleanup clears a pending fetch, and the request-id guard drops any
    // response that arrives after a newer one was issued.
    const timer = setTimeout(async () => {
      try {
        const res = await listApplications(params);
        if (requestId !== requestIdRef.current) return;
        setData(res);
        setLoading(false);
      } catch (err) {
        if (requestId !== requestIdRef.current) return;
        setError(apiError(err).message);
        setData(null);
        setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [params]);

  const update = (patch) => {
    setParams((p) => ({ ...p, ...patch }));
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Search &amp; Filter</h1>
        <Link
          to="/applications/new"
          className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
        >
          New application
        </Link>
      </div>

      <Card title="Filters">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="search"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Search (company or role)
            </label>
            <input
              id="search"
              type="text"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              placeholder="e.g. Acme or Frontend"
              value={params.search}
              onChange={(e) => update({ search: e.target.value })}
            />
          </div>
          <div>
            <label
              htmlFor="status"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Status
            </label>
            <select
              id="status"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              value={params.status}
              onChange={(e) => update({ status: e.target.value })}
            >
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="jobType"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Job type
            </label>
            <select
              id="jobType"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              value={params.jobType}
              onChange={(e) => update({ jobType: e.target.value })}
            >
              <option value="">All job types</option>
              {JOB_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="sort"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Sort by
            </label>
            <select
              id="sort"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              value={params.sort}
              onChange={(e) => update({ sort: e.target.value })}
            >
              <option value="-applicationDate">Date (newest first)</option>
              <option value="applicationDate">Date (oldest first)</option>
              <option value="company">Company (A–Z)</option>
              <option value="-company">Company (Z–A)</option>
            </select>
          </div>
        </div>
      </Card>

      {error ? <Alert message={error} /> : null}
      {loading && !data ? (
        <LoadingSpinner label="Loading applications…" />
      ) : !data ? null : data.count === 0 ? (
        <EmptyState
          title="No matches"
          message="Try a different search term, status, job type, or sort order."
        />
      ) : (
        <Card title={`Results (${data.count})`}>
          <ul className="flex flex-col divide-y divide-slate-100">
            {data.applications.map((a) => (
              <li key={a._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <Link
                    to={`/applications/${a._id}`}
                    className="font-medium text-indigo-700 hover:underline"
                  >
                    {a.companyName}
                  </Link>
                  <span className="text-slate-500"> · {a.role}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-slate-500">{formatDate(a.applicationDate)}</span>
                  <StatusBadge status={a.status} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
