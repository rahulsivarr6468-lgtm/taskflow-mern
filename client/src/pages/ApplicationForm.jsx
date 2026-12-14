import { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  FormField,
  inputClass,
  Button,
  Alert,
  LoadingSpinner,
} from "../components/common";
import {
  createApplication,
  updateApplication,
  deleteApplication,
  getApplication,
  apiError,
} from "../services/api";
import { useAuth } from "../context/AuthContext";
import { toDateInputValue } from "../utils/format";

const STATUSES = ["Applied", "Shortlisted", "Interview", "Selected", "Rejected"];

function makeEmptyValues() {
  return {
    companyName: "",
    role: "",
    description: "",
    location: "",
    jobType: "Full-time",
    // Computed when the form opens, not at module load (avoids a stale
    // "today" if the tab stays open past midnight).
    applicationDate: toDateInputValue(new Date()),
    status: "Applied",
    interviewDate: "",
    url: "",
  };
}

export default function ApplicationForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id;

  const [values, setValues] = useState(makeEmptyValues);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(!isNew);
  const [loadFailed, setLoadFailed] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Prepopulate the form when editing an existing application.
  useEffect(() => {
    if (isNew) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setFormError("");
      try {
        const a = await getApplication(id);
        if (cancelled) return;
        setValues({
          companyName: a.companyName ?? "",
          role: a.role ?? "",
          description: a.description || "",
          location: a.location || "",
          jobType: a.jobType || "Full-time",
          applicationDate: a.applicationDate
            ? toDateInputValue(a.applicationDate)
            : toDateInputValue(new Date()),
          status: a.status || "Applied",
          interviewDate: a.interviewDate ? toDateInputValue(a.interviewDate) : "",
          url: a.url || "",
        });
      } catch (err) {
        if (cancelled) return;
        setFormError(apiError(err).message);
        setLoadFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, isNew]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || deleting) return;
    setFormError("");
    setErrors({});

    // Client-side validation mirroring the backend rules, so empty required
    // fields surface inline instead of bouncing back from the API.
    const URL_RE = /^(https?:\/\/)?[\w.-]+\.[a-zA-Z]{2,}(\/\S*)?$/;
    const clientErrors = {};
    if (!values.companyName.trim())
      clientErrors.companyName = "Company name is required";
    else if (values.companyName.trim().length > 150)
      clientErrors.companyName = "Company name must be at most 150 characters";
    if (!values.role.trim()) clientErrors.role = "Job role is required";
    else if (values.role.trim().length > 150)
      clientErrors.role = "Job role must be at most 150 characters";
    if (!values.applicationDate)
      clientErrors.applicationDate = "Application date is required";
    else if (Number.isNaN(new Date(values.applicationDate).getTime()))
      clientErrors.applicationDate = "Application date must be a valid date";
    if (
      values.interviewDate &&
      Number.isNaN(new Date(values.interviewDate).getTime())
    )
      clientErrors.interviewDate = "Interview date must be a valid date";
    if (values.url.trim() && !URL_RE.test(values.url.trim()))
      clientErrors.url = "Please provide a valid URL";
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    // Trim text fields to match the backend's sanitized expectations.
    const payload = {
      ...values,
      companyName: values.companyName.trim(),
      role: values.role.trim(),
      description: values.description.trim(),
      location: values.location.trim(),
      url: values.url.trim(),
    };

    setSubmitting(true);
    try {
      if (isNew) {
        const created = await createApplication(payload);
        navigate(created?._id ? `/applications/${created._id}` : "/applications", {
          replace: true,
        });
      } else {
        await updateApplication(id, payload);
        navigate("/applications", { replace: true });
      }
    } catch (err) {
      const { message, errors: fieldErrors } = apiError(err);
      setFormError(message);
      setErrors(fieldErrors || {});
    } finally {
      setSubmitting(false);
    }
  };

  const { logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this application?")) return;
    setDeleting(true);
    setFormError("");
    try {
      await deleteApplication(id);
      navigate("/applications", { replace: true });
    } catch (err) {
      setFormError(apiError(err).message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="mx-auto max-w-2xl px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-lg">
            {isNew ? "New application" : values.companyName || "Application"}
          </div>
          <nav className="flex items-center gap-4 text-sm">
            <Link
              to="/"
              className="text-indigo-600 hover:underline"
            >
              Dashboard
            </Link>
            <Button variant="ghost" onClick={handleLogout} aria-label="Log out">
              Logout
            </Button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-6">
        <div className="[&>*]:mb-4">
          <Alert message={formError} />
        </div>

        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          {loadFailed ? (
            <div className="flex flex-col items-start gap-4">
              <p className="text-sm text-slate-600">
                This application could not be loaded. It may not exist, or
                the server may be unreachable.
              </p>
              <Link
                to="/applications"
                className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
              >
                Back to applications
              </Link>
            </div>
          ) : loading ? (
            <LoadingSpinner label="Loading application…" />
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <FormField label="Company name" htmlFor="companyName" error={errors.companyName}>
                <input
                  id="companyName"
                  name="companyName"
                  type="text"
                  className={inputClass}
                  value={values.companyName}
                  onChange={handleChange}
                  required
                />
              </FormField>

              <FormField label="Job role" htmlFor="role" error={errors.role}>
                <input
                  id="role"
                  name="role"
                  type="text"
                  className={inputClass}
                  value={values.role}
                  onChange={handleChange}
                  required
                />
              </FormField>

              <FormField label="Description" htmlFor="description" error={errors.description}>
                <textarea
                  id="description"
                  name="description"
                  className={inputClass}
                  value={values.description}
                  onChange={handleChange}
                  rows={5}
                  placeholder="Job description, notes, requirements…"
                />
              </FormField>

              <FormField label="Job type" htmlFor="jobType" error={errors.jobType}>
                <select
                  id="jobType"
                  name="jobType"
                  className={inputClass}
                  value={values.jobType}
                  onChange={handleChange}
                >
                  <option value="Internship">Internship</option>
                  <option value="Full-time">Full-time</option>
                </select>
              </FormField>

              <FormField label="Status" htmlFor="status" error={errors.status}>
                <select
                  id="status"
                  name="status"
                  className={inputClass}
                  value={values.status}
                  onChange={handleChange}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                label="Application date"
                htmlFor="applicationDate"
                error={errors.applicationDate}
              >
                <input
                  id="applicationDate"
                  name="applicationDate"
                  type="date"
                  className={inputClass}
                  value={values.applicationDate}
                  onChange={handleChange}
                  required
                />
              </FormField>

              <FormField label="Location" htmlFor="location" error={errors.location}>
                <input
                  id="location"
                  name="location"
                  type="text"
                  className={inputClass}
                  value={values.location}
                  onChange={handleChange}
                />
              </FormField>

              <FormField
                label="Interview date"
                htmlFor="interviewDate"
                error={errors.interviewDate}
              >
                <input
                  id="interviewDate"
                  name="interviewDate"
                  type="date"
                  className={inputClass}
                  value={values.interviewDate}
                  onChange={handleChange}
                />
              </FormField>

              <FormField
                label="Job application URL"
                htmlFor="url"
                error={errors.url}
              >
                <input
                  id="url"
                  name="url"
                  type="url"
                  className={inputClass}
                  value={values.url}
                  onChange={handleChange}
                  placeholder="https://company.com/jobs/123"
                />
              </FormField>

              <div className="flex flex-wrap gap-3 pt-2">
                <Button type="submit" disabled={submitting || deleting || loading}>
                  {submitting
                    ? "Saving…"
                    : isNew
                      ? "Create application"
                      : "Update application"}
                </Button>

                {id ? (
                  <Button
                    variant="danger"
                    type="button"
                    onClick={handleDelete}
                    disabled={submitting || deleting || loading}
                  >
                    {deleting ? "Deleting…" : "Delete application"}
                  </Button>
                ) : null}
              </div>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
