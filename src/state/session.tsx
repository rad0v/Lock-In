import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useRef,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth, useUser } from "@clerk/expo";
import { clearReminders } from "../lib/notifications";
import { privateStorage } from "../lib/private-storage";

type Identity = {
  key: string;
  mode: "device" | "cloud";
  name: string;
  email?: string;
  joinedAt?: string;
};
type Context = {
  identity: Identity | null;
  loading: boolean;
  error: string | null;
  getToken: () => Promise<string | null>;
  enterDevice: () => Promise<void>;
  signOut: () => Promise<void>;
  updateName: (name: string) => Promise<void>;
};
const SessionContext = createContext<Context | null>(null);
const localSessionKey = "lockin.device-session.v1";

export function SessionProvider({ children }: React.PropsWithChildren) {
  const auth = useAuth();
  const { user } = useUser();
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const lastCloud = useRef<string | null>(null);
  useEffect(() => {
    if (!auth.isLoaded) return;
    const previous = lastCloud.current;
    const next = auth.isSignedIn ? auth.userId : null;
    lastCloud.current = next || null;
    if (previous && previous !== next)
      void privateStorage.clear(previous).catch(() => {});
  }, [auth.isLoaded, auth.isSignedIn, auth.userId]);
  useEffect(() => {
    let alive = true;
    const initialize = async () => {
      try {
        const local = await AsyncStorage.getItem(localSessionKey);
        const localName = await AsyncStorage.getItem("lockin.device-name.v1");
        if (!alive) return;
        if (auth.isLoaded && auth.isSignedIn && auth.userId) {
          privateStorage.activate(auth.userId);
          setIdentity({
            key: auth.userId,
            mode: "cloud",
            name: user?.fullName || user?.firstName || "",
            email: user?.primaryEmailAddress?.emailAddress,
            joinedAt: user?.createdAt?.toISOString(),
          });
          await AsyncStorage.removeItem(localSessionKey);
        } else
          setIdentity(
            local
              ? { key: "device", mode: "device", name: localName || "" }
              : null,
          );
        if (auth.isLoaded) setError(null);
      } catch {
        if (alive)
          setError("Your session could not be restored. Please sign in again.");
      } finally {
        if (alive) setLoading(false);
      }
    };
    void initialize();
    return () => {
      alive = false;
    };
  }, [auth.isLoaded, auth.isSignedIn, auth.userId, user]);
  const enterDevice = async () => {
    await AsyncStorage.setItem(localSessionKey, "1");
    setError(null);
    privateStorage.activate("device");
    const name = await AsyncStorage.getItem("lockin.device-name.v1");
    setIdentity({ key: "device", mode: "device", name: name || "" });
  };
  const getToken = useCallback(() => auth.getToken(), [auth.getToken]);
  const signOut = async () => {
    await clearReminders().catch(() => {});
    if (identity?.mode === "cloud") {
      await auth.signOut();
      await privateStorage.clear(identity.key);
    }
    await AsyncStorage.removeItem(localSessionKey);
    setIdentity(null);
  };
  const updateName = async (value: string) => {
    const name = value.trim();
    if (!name || name.length > 80)
      throw new Error("Enter a name between 1 and 80 characters.");
    if (identity?.mode === "cloud") {
      if (!user)
        throw new Error("Your account is still loading. Please retry.");
      await user.update({ firstName: name, lastName: "" });
    } else await AsyncStorage.setItem("lockin.device-name.v1", name);
    setIdentity((current) => (current ? { ...current, name } : current));
  };
  return (
    <SessionContext.Provider
      value={{
        identity,
        loading,
        error,
        getToken,
        enterDevice,
        signOut,
        updateName,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}
export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error("Missing SessionProvider");
  return value;
}
