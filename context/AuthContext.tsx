/**
 * AuthContext — Firebase Authentication and Firestore user profiles.
 */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import { FirebaseError } from "firebase/app";

import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

import { auth } from "@/services/firebase";
import {
  createUser,
  findUserById,
  User,
  UserRole,
} from "@/services/storage";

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

interface RegisterData {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  stream: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;

  login: (
    email: string,
    password: string,
    expectedRole: UserRole
  ) => Promise<LoginResult>;

  register: (
    data: RegisterData
  ) => Promise<RegisterResult>;

  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const ALLOWED_EMAIL_DOMAIN = "@bmsce.ac.com";

function isAllowedCollegeEmail(email: string): boolean {
  return email
    .trim()
    .toLowerCase()
    .endsWith(ALLOWED_EMAIL_DOMAIN);
}

function getFirebaseAuthError(
  error: unknown
): string {
  if (!(error instanceof FirebaseError)) {
    console.error(
      "[Auth] Unknown authentication error:",
      error
    );

    return "An unexpected authentication error occurred.";
  }

  switch (error.code) {
    case "auth/email-already-in-use":
      return "An account with this email address already exists.";

    case "auth/invalid-email":
      return "Please enter a valid email address.";

    case "auth/weak-password":
      return "Password must contain at least 6 characters.";

    case "auth/user-not-found":
    case "auth/invalid-credential":
    case "auth/wrong-password":
      return "Incorrect email address or password.";

    case "auth/too-many-requests":
      return "Too many unsuccessful attempts. Please wait and try again.";

    case "auth/network-request-failed":
      return "Network error. Check your internet connection and try again.";

    case "auth/operation-not-allowed":
      return "Email/password login has not been enabled in Firebase.";

    default:
      console.error(
        "[Auth] Firebase error:",
        error.code,
        error.message
      );

      return "Authentication failed. Please try again.";
  }
}

export function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  /*
   * Firebase notifies the app whenever the authenticated account changes.
   * The related CampuSync profile is then loaded from Firestore.
   */
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (firebaseUser) => {
        try {
          if (!firebaseUser) {
            setUser(null);
            return;
          }

          const profile = await findUserById(firebaseUser.uid);

          if (!profile) {
            console.error(
              "[Auth] Firebase account exists but no Firestore profile was found:",
              firebaseUser.uid
            );

            await signOut(auth);
            setUser(null);
            return;
          }

          setUser(profile);
        } catch (error) {
          console.error(
            "[Auth] Failed to restore user profile:",
            error
          );

          setUser(null);
        } finally {
          setLoading(false);
        }
      }
    );

    return unsubscribe;
  }, []);

  const login = useCallback(
    async (
      email: string,
      password: string,
      expectedRole: UserRole
    ): Promise<LoginResult> => {
      const normalisedEmail = email
        .trim()
        .toLowerCase();

      if (!normalisedEmail || !password) {
        return {
          success: false,
          error: "Please enter your email and password.",
        };
      }

      if (!isAllowedCollegeEmail(normalisedEmail)) {
        return {
          success: false,
          error:
            "Only BMSCE email addresses ending with @bmsce.ac.com are allowed.",
        };
      }

      try {
        const credential =
          await signInWithEmailAndPassword(
            auth,
            normalisedEmail,
            password
          );

        const profile = await findUserById(
          credential.user.uid
        );

        if (!profile) {
          await signOut(auth);

          return {
            success: false,
            error:
              "Your account profile could not be found. Please contact the administrator.",
          };
        }

        if (profile.role !== expectedRole) {
          await signOut(auth);

          return {
            success: false,
            error:
              expectedRole === "admin"
                ? "This account is registered as a student. Please use Student login."
                : "This account is registered as an admin. Please use Admin login.",
          };
        }

        setUser(profile);

        return {
          success: true,
          user: profile,
        };
      } catch (error) {
        setUser(null);

        return {
          success: false,
          error: getFirebaseAuthError(error),
        };
      }
    },
    []
  );

  const register = useCallback(
    async (
      data: RegisterData
    ): Promise<RegisterResult> => {
      const fullName = data.fullName.trim();
      const normalisedEmail = data.email
        .trim()
        .toLowerCase();
      const stream = data.stream.trim();

      if (!fullName) {
        return {
          success: false,
          error: "Full name is required.",
        };
      }

      if (!normalisedEmail) {
        return {
          success: false,
          error: "Email is required.",
        };
      }

      if (!isAllowedCollegeEmail(normalisedEmail)) {
        return {
          success: false,
          error:
            "Please sign up using your BMSCE email address ending with @bmsce.ac.com.",
        };
      }

      if (data.password.length < 6) {
        return {
          success: false,
          error:
            "Password must contain at least 6 characters.",
        };
      }

      if (!stream) {
        return {
          success: false,
          error: "Please select or enter your stream.",
        };
      }

      try {
        /*
         * Firebase creates the account and signs the user in.
         */
        const credential =
          await createUserWithEmailAndPassword(
            auth,
            normalisedEmail,
            data.password
          );

        try {
          /*
           * Extra CampuSync profile information is stored in Firestore.
           * The password is never stored in Firestore.
           */
          const newUser = await createUser(
            {
              fullName,
              email: normalisedEmail,
              role: data.role,
              stream,
            },
            credential.user.uid
          );

          setUser(newUser);

          return {
            success: true,
            user: newUser,
          };
        } catch (profileError) {
          /*
           * A Firebase Auth account was created, but its profile failed.
           * Delete it so the user can retry with the same email.
           */
          try {
            await credential.user.delete();
          } catch (deleteError) {
            console.error(
              "[Auth] Failed to roll back Firebase account:",
              deleteError
            );
          }

          console.error(
            "[Auth] Firestore profile creation failed:",
            profileError
          );

          return {
            success: false,
            error:
              "The account profile could not be created. Please try again.",
          };
        }
      } catch (error) {
        return {
          success: false,
          error: getFirebaseAuthError(error),
        };
      }
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
    } finally {
      setUser(null);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const firebaseUser = auth.currentUser;

    if (!firebaseUser) {
      setUser(null);
      return;
    }

    try {
      const refreshedUser = await findUserById(
        firebaseUser.uid
      );

      setUser(refreshedUser);
    } catch (error) {
      console.error(
        "[Auth] Failed to refresh user:",
        error
      );
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}