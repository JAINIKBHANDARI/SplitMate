import { lazy, Suspense, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "./providers/auth";
import { Protected } from "./components/Protected";
import { Skeleton } from "./components/ui";
import "./workspace.css";

const AppShell = lazy(() => import("./layouts/AppShell"));
const Auth = lazy(() => import("./pages/Auth"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Groups = lazy(() => import("./pages/Groups"));
const GroupDetail = lazy(() => import("./pages/GroupDetail"));
const JoinGroup = lazy(() => import("./pages/JoinGroup"));
const Settlements = lazy(() => import("./pages/Settlements"));
const Profile = lazy(() => import("./pages/Profile"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Legal = lazy(() => import("./pages/Legal"));
const client = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000,
      retry: (n, e) => n < 1 && (!e.status || e.status >= 500),
      refetchOnWindowFocus: false,
    },
  },
});

export default function Workspace() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <QueryClientProvider client={client}>
      <div className="workspace">
        <Suspense fallback={<Skeleton />}>
          <Routes>
            <Route path="/privacy" element={<Legal />} />
            <Route path="/terms" element={<Legal />} />
            <Route element={<AuthProvider />}>
              <Route path="/login" element={<Auth mode="login" />} />
              <Route path="/signup" element={<Auth mode="signup" />} />
              <Route path="/forgot-password" element={<Auth mode="forgot" />} />
              <Route path="/reset-password" element={<Auth mode="reset" />} />
              <Route element={<Protected />}>
                <Route path="/app" element={<AppShell />}>
                  <Route index element={<Dashboard />} />
                  <Route path="groups" element={<Groups />} />
                  <Route path="groups/join/:inviteCode" element={<JoinGroup />} />
                  <Route path="groups/:groupId/*" element={<GroupDetail />} />
                  <Route path="settlements" element={<Settlements />} />
                  <Route path="profile" element={<Profile />} />
                </Route>
              </Route>
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </div>
    </QueryClientProvider>
  );
}
