/**
 * AuthContext — manages the currently signed-in user session.
 * The active session is cleared whenever the app starts, so users must sign in again.
 */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  getCurrentUser,
  setCurrentUser,
  findUserByEmail,
  createUser,
  User,
  UserRole,
} from "@/services/storage";
import { seedDatabase } from "@/services/seedData";

interface LoginResult {
  success: boolean;
  error?: string;
  user?: User;
}

interface RegisterResult {
  success: boolean;
  error?: string;
  user?: User;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string, expectedRole: UserRole) => Promise<LoginResult>;
  register: (data: RegisterData) => Promise<RegisterResult>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

interface RegisterData {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  stream: string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const ALLOWED_EMAIL_DOMAIN = "@bmsce.ac.com";

function isAllowedCollegeEmail(email: string) {
  return email.trim().toLowerCase().endsWith(ALLOWED_EMAIL_DOMAIN);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        await seedDatabase();

        // Clear any previously saved session whenever the app/site starts.
        // This ensures the login screen is shown every time the app is reopened
        // or the website is refreshed.
        await setCurrentUser(null);
        setUser(null);

        console.log("[Auth] Previous session cleared. Sign-in is required.");
      } catch (e) {
        console.error("[Auth] Boot error:", e);
        setUser(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = useCallback(
    async (
      email: string,
      password: string,
      expectedRole: UserRole
    ): Promise<LoginResult> => {
      const trimmedEmail = email.trim().toLowerCase();

      console.log("[Auth] Login attempt — email:", trimmedEmail, "expected role:", expectedRole);

      if (!trimmedEmail || !password) {
        return {
          success: false,
          error: "Please enter your email and password.",
        };
      }

      if (!isAllowedCollegeEmail(trimmedEmail)) {
        return {
          success: false,
          error: "Only BMSCE email addresses ending with @bmsce.ac.com are allowed.",
        };
      }

      const found = await findUserByEmail(trimmedEmail);

      if (!found) {
        return {
          success: false,
          error: "No account found with this email address.",
        };
      }

      if (found.role !== expectedRole) {
        return {
          success: false,
          error:
            expectedRole === "admin"
              ? "This account is registered as a student. Please use Student login."
              : "This account is registered as an admin. Please use Admin login.",
        };
      }

      const passwordMatch = found.password === password;

      if (!passwordMatch) {
        return {
          success: false,
          error: "Incorrect password. Please try again.",
        };
      }

      // Save the user for the current session. It will be cleared on the next app start.
      await setCurrentUser(found);
      setUser(found);

      console.log("[Auth] Login successful — role:", found.role);

      return {
        success: true,
        user: found,
      };
    },
    []
  );

  const register = useCallback(async (data: RegisterData): Promise<RegisterResult> => {
    const trimmedEmail = data.email.trim().toLowerCase();

    if (!data.fullName.trim()) {
      return {
        success: false,
        error: "Full name is required.",
      };
    }

    if (!trimmedEmail) {
      return {
        success: false,
        error: "Email is required.",
      };
    }

    if (!isAllowedCollegeEmail(trimmedEmail)) {
      return {
        success: false,
        error: "Please sign up using your BMSCE email address ending with @bmsce.ac.com.",
      };
    }

    if (data.password.length < 6) {
      return {
        success: false,
        error: "Password must be at least 6 characters.",
      };
    }

    const existing = await findUserByEmail(trimmedEmail);

    if (existing) {
      return {
        success: false,
        error: "An account with this email already exists.",
      };
    }

    const newUser = await createUser({
      fullName: data.fullName.trim(),
      email: trimmedEmail,
      password: data.password,
      role: data.role,
      stream: data.stream,
    });

    // Keep the newly registered user signed in for the current session only.
    await setCurrentUser(newUser);
    setUser(newUser);

    return {
      success: true,
      user: newUser,
    };
  }, []);

  const logout = useCallback(async () => {
    await setCurrentUser(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const saved = await getCurrentUser();
    setUser(saved);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return ctx;
}