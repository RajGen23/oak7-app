import React, { createContext, useContext, useEffect, useState } from "react";
import { storage } from "@/src/utils/storage";
import { get, post, put, TOKEN_KEY } from "@/src/api";
import { persistThemeForGender } from "@/src/utils/applyTheme";
import { registerForPush } from "@/src/utils/push";

type User = {
  id: string;
  name: string;
  email: string;
  language: string;
  weekly_goal: number;
  target_weight: number;
  role?: string;
  gender?: string | null;
  country?: string;
  currency?: string;
  on_boarded?: boolean;
  email_verified?: boolean;
  subscription: { plan: string; status: string };
};

type AuthCtx = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string, path?: string) => Promise<User>;
  register: (
    name: string,
    email: string,
    password: string,
    marketing_consent?: boolean
  ) => Promise<{ user: User; verification_required?: boolean; email_sent?: boolean }>;
  logout: () => Promise<void>;
  updateProfile: (updates: object) => Promise<void>;
  refreshUser: () => Promise<void>;
};

const Ctx = createContext<AuthCtx>(null as unknown as AuthCtx);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const token = await storage.secureGet(TOKEN_KEY, null);
      if (token) {
        try {
          const me = await get("/auth/me");
          setUser(me);
          // Apply the member's palette straight away.
          persistThemeForGender(me?.gender);
          void registerForPush(me.id);
        } catch {
          await storage.secureRemove(TOKEN_KEY);
        }
      }
      setLoading(false);
    })();
  }, []);

  const login = async (email: string, password: string, path = "/auth/login") => {
    const data = await post(path, { email, password });
    await storage.secureSet(TOKEN_KEY, data.access_token);
    setUser(data.user);
    persistThemeForGender(data.user?.gender);
    void registerForPush(data.user.id);
    return data.user as User;
  };

  const register = async (name: string, email: string, password: string, marketing_consent = false) => {
    const data = await post("/auth/register", { name, email, password, marketing_consent });
    await storage.secureSet(TOKEN_KEY, data.access_token);
    setUser(data.user);
    void registerForPush(data.user.id);
    return data as { user: User; verification_required?: boolean; email_sent?: boolean };
  };

  const logout = async () => {
    await storage.secureRemove(TOKEN_KEY);
    setUser(null);
    persistThemeForGender(null);
  };

  const updateProfile = async (updates: object) => {
    setUser(await put("/auth/profile", updates));
  };

  const refreshUser = async () => {
    try {
      setUser(await get("/auth/me"));
    } catch {}
  };

  return (
    <Ctx.Provider value={{ user, loading, login, register, logout, updateProfile, refreshUser }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
