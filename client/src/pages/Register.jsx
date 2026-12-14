import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Briefcase } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { apiError } from "../services/api";
import { Alert, Button, FormField, inputClass } from "../components/common";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Register() {
  const { register, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!loading && isAuthenticated) {
    const from = location.state?.from?.pathname;
    return <Navigate to={from || "/"} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError("");
    setFieldErrors({});

    // Mirror the backend rules + a client-only confirm check.
    const clientErrors = {};
    if (!name.trim()) clientErrors.name = "Name is required";
    if (!email.trim()) clientErrors.email = "Email is required";
    else if (!EMAIL_RE.test(email.trim()))
      clientErrors.email = "Please provide a valid email address";
    if (!password) clientErrors.password = "Password is required";
    else if (password.length < 6)
      clientErrors.password = "Password must be at least 6 characters";
    if (password && confirmPassword !== password)
      clientErrors.confirmPassword = "Passwords do not match";
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password);
      const from = location.state?.from?.pathname;
      navigate(from && from !== "/register" ? from : "/", { replace: true });
    } catch (err) {
      const { message, errors } = apiError(err);
      // 409 (email already registered) has no field map — shows as alert.
      setFieldErrors(errors || {});
      setFormError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="bg-white shadow-sm">
        <div className="mx-auto max-w-2xl px-4 py-3 flex items-center gap-2 font-bold text-lg">
          <Briefcase className="h-6 w-6 text-indigo-600" aria-hidden />
          JobTrack
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-6">
        <h1 className="mb-1 text-2xl font-bold">Create account</h1>
        <p className="mb-6 text-sm text-slate-500">
          Start tracking your job applications in one place.
        </p>

        <div className="[&>*]:mb-4">
          <Alert message={formError} />
        </div>

        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <FormField label="Name" htmlFor="name" error={fieldErrors.name}>
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                className={inputClass}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </FormField>

            <FormField label="Email" htmlFor="email" error={fieldErrors.email}>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                className={inputClass}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </FormField>

            <FormField
              label="Password"
              htmlFor="password"
              error={fieldErrors.password}
            >
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                className={inputClass}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </FormField>

            <FormField
              label="Confirm password"
              htmlFor="confirmPassword"
              error={fieldErrors.confirmPassword}
            >
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                className={inputClass}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </FormField>

            <div className="pt-2">
              <Button type="submit" disabled={submitting}>
                {submitting ? "Creating account…" : "Create account"}
              </Button>
            </div>
          </form>
        </section>

        <p className="mt-4 text-sm text-slate-600">
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-indigo-600 hover:underline">
            Sign in
          </Link>
        </p>
      </main>
    </div>
  );
}
