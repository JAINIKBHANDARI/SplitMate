import { createContext, useContext, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Outlet } from "react-router-dom";
import { api, token, saveToken } from "../lib/api";

const AuthContext = createContext(null);
export function AuthProvider() {
  const client = useQueryClient();
  const [active, setActive] = useState(token);
  const [signedOut, mark] = useState(false);
  const me = useQuery({
    queryKey: ["auth"],
    queryFn: () => api.get("/auth/me"),
    enabled: !!active,
    retry: false,
    staleTime: 300000,
  });
  useEffect(() => {
    function sync(e) {
      if (e.key === "splitmate_token" || e.key === null) {
        client.clear();
        setActive(token());
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [client]);
  function accept(data, remember = true) {
    if (!data.token || !data.user) throw new Error("Unable to start your session.");
    saveToken(data.token, remember);
    client.clear();
    client.setQueryData(["auth"], { user: data.user });
    mark(false);
    setActive(data.token);
  }
  function signOut() {
    saveToken(null);
    mark(true);
    setActive(null);
    client.clear();
  }
  const user = active ? me.data?.user : null;
  return (
    <AuthContext.Provider
      value={{ signedOut, user, accept, signOut, me, loading: !!active && me.isLoading }}
    >
      <Outlet />
    </AuthContext.Provider>
  );
}
export const useAuth = () => useContext(AuthContext);
