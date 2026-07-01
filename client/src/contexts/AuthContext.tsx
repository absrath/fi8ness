import React, { createContext, useContext, useState, useCallback } from "react";
import { trpc } from "@/lib/trpc";

export type Fi8Role = "member" | "partner_admin" | "developer";

export interface Fi8User {
  id: number;
  email: string;
  name: string | null;
  role: Fi8Role;
}

interface AuthContextValue {
  user: Fi8User | null;
  loading: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<{ role: Fi8Role } | null>;
  signOut: () => Promise<void>;
  refreshProfile: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function Fi8AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Fi8User | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signInMutation = trpc.fi8auth.signIn.useMutation();
  const signOutMutation = trpc.fi8auth.signOut.useMutation();
  const profileQuery = trpc.fi8auth.profile.useQuery(undefined, {
    enabled: !!user,
    retry: false,
  });

  const signIn = useCallback(async (email: string, password: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await signInMutation.mutateAsync({ email, password });
      if (result.success && result.user) {
        setUser(result.user as Fi8User);
        pendo.identify({
          visitor: {
            id: result.user.id,
            email: result.user.email,
            full_name: result.user.name,
            role: result.user.role,
          },
        });
        return { role: result.user.role as Fi8Role };
      }
      setError(result.error || "Invalid credentials");
      return null;
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Sign in failed";
      setError(msg);
      return null;
    } finally {
      setLoading(false);
    }
  }, [signInMutation]);

  const signOut = useCallback(async () => {
    setLoading(true);
    try {
      await signOutMutation.mutateAsync();
      setUser(null);
      pendo.clearSession();
    } finally {
      setLoading(false);
    }
  }, [signOutMutation]);

  const refreshProfile = useCallback(() => {
    profileQuery.refetch();
  }, [profileQuery]);

  return (
    <AuthContext.Provider value={{ user, loading, error, signIn, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useFi8Auth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useFi8Auth must be used inside Fi8AuthProvider");
  return ctx;
}
