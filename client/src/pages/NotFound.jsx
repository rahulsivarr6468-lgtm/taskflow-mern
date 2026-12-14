import { Link } from "react-router-dom";
import EmptyState from "../components/common/EmptyState";

export default function NotFound() {
  return (
    <EmptyState
      title="Page not found"
      message="The page you are looking for does not exist."
      action={
        <Link
          to="/"
          className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
        >
          Go to dashboard
        </Link>
      }
    />
  );
}
