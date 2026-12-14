import { BrowserRouter, Route, Routes } from "react-router-dom";
import AppLayout from "./components/layout/AppLayout";
import Dashboard from "./pages/Dashboard";
import SearchFilterPage from "./pages/SearchFilterPage";
import Interviews from "./pages/Interviews";
import ApplicationForm from "./pages/ApplicationForm";
import NotFound from "./pages/NotFound";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="applications" element={<SearchFilterPage />} />
          <Route path="search" element={<SearchFilterPage />} />
          <Route path="interviews" element={<Interviews />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* ApplicationForm renders its own full-page shell (header + form),
            so it lives outside AppLayout. /applications/:id serves both
            view (via Dashboard links) and edit (form prefills by id). */}
        <Route path="applications/new" element={<ApplicationForm />} />
        <Route path="applications/:id" element={<ApplicationForm />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
