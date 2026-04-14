import { createContext, useContext, useState, useCallback } from "react";

export interface UserProfile {
  phone: string;
  name: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
}

const USER_KEY = "milkcrop_user";

function loadUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

interface UserContextValue {
  user: UserProfile | null;
  setUser: (u: UserProfile) => void;
  updateUser: (patch: Partial<UserProfile>) => void;
  logout: () => void;
  isLoggedIn: boolean;
}

const UserContext = createContext<UserContextValue>({
  user: null,
  setUser: () => {},
  updateUser: () => {},
  logout: () => {},
  isLoggedIn: false,
});

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<UserProfile | null>(loadUser);

  const setUser = useCallback((u: UserProfile) => {
    localStorage.setItem(USER_KEY, JSON.stringify(u));
    setUserState(u);
  }, []);

  const updateUser = useCallback((patch: Partial<UserProfile>) => {
    setUserState((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...patch };
      localStorage.setItem(USER_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(USER_KEY);
    setUserState(null);
  }, []);

  return (
    <UserContext.Provider value={{ user, setUser, updateUser, logout, isLoggedIn: !!user }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  return useContext(UserContext);
}
