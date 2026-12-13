"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { login, currentAccount } from "@/lib/wallet";
import { request, type Session } from "@/lib/api";

type Theme = "light" | "dark" | "system";
interface Preferences {
  theme: Theme;
  changeTheme(value: Theme): void;
}
interface Wallet {
  session: Session | null;
  busy: boolean;
  error: string;
  connect(): Promise<void>;
  disconnect(): void;
}
const WalletContext = createContext<Wallet | null>(null);
const ThemeContext = createContext<Preferences | null>(null);
export const useWallet = () => useContext(WalletContext)!;
export const useTheme = () => useContext(ThemeContext)!;

export function Providers({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [theme, setTheme] = useState<Theme>("dark");
  useEffect(() => {
    const saved = localStorage.getItem("relaybase.theme");
    if (saved === "light" || saved === "system") setTheme(saved);
  }, []);
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const apply = () =>
      document.documentElement.classList.toggle(
        "dark",
        theme === "dark" || (theme === "system" && media.matches),
      );
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);
  const disconnect = useCallback(() => {
    setSession(null);
    if (session)
      void request("/auth/logout", {
        method: "POST",
        token: session.accessToken,
      }).catch(() =>
        setError(
          "Signed out locally. Server revocation could not be confirmed.",
        ),
      );
  }, [session]);
  useEffect(() => {
    if (!session) return;
    let active = true;
    const timer = setTimeout(
      () => {
        setError("Session expired. Connect again.");
        setSession(null);
      },
      Math.max(0, Date.parse(session.expiresAt) - Date.now()),
    );
    async function checkAccount() {
      try {
        if ((await currentAccount()).address === session?.address) return;
      } catch {
        /* Wallet unavailable or a different network. */
      }
      if (active) {
        disconnect();
        setError("Wallet account or network changed. Connect again.");
      }
    }
    window.addEventListener("focus", checkAccount);
    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener("focus", checkAccount);
    };
  }, [session, disconnect]);
  async function connect() {
    setBusy(true);
    setError("");
    try {
      setSession(await login());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Wallet connection failed.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <ThemeContext.Provider
      value={{
        theme,
        changeTheme(value) {
          localStorage.setItem("relaybase.theme", value);
          setTheme(value);
        },
      }}
    >
      <WalletContext.Provider
        value={{ session, busy, error, connect, disconnect }}
      >
        {children}
      </WalletContext.Provider>
    </ThemeContext.Provider>
  );
}
