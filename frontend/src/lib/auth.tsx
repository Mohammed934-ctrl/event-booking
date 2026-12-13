import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { api } from "./api";

export type User = { id: string; name: string; email: string; role: "USER" | "ADMIN" };
type Credentials = { email: string; password: string };
type AuthContextValue = {
  user: User | null;
  signIn: (credentials: Credentials) => Promise<void>;
  register: (details: Credentials & { name: string }) => Promise<void>;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function storedUser(): User | null {
  const value = localStorage.getItem("currentUser");
  if (!value) return null;
  try { return JSON.parse(value) as User; }
  catch { localStorage.removeItem("currentUser"); return null; }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(storedUser);
  async function authenticate(path: string, body: Credentials | (Credentials & { name: string })) {
    const { data } = await api.post<{ user: User; accessToken: string }>(path, body);
    localStorage.setItem("accessToken", data.accessToken);
    localStorage.setItem("currentUser", JSON.stringify(data.user));
    setUser(data.user);
  }
  function signOut() {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("currentUser");
    setUser(null);
  }
  const value = useMemo<AuthContextValue>(() => ({
    user,
    signIn: (credentials) => authenticate("/auth/login", credentials),
    register: (details) => authenticate("/auth/register", details),
    signOut,
  }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
