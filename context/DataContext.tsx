/**
 * DataContext — provides events, registrations, wallet, and transactions
 * to the whole app. Data is refreshed after mutations, with immediate
 * local state updates where necessary.
 */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  getEvents,
  getRegistrations,
  getWallet,
  getTransactions,
  getAllTransactions,
  getAllWallets,
  createRegistration,
  createEvent,
  updateEvent,
  deleteEvent,
  addFunds,
  deductFunds,
  getUsers,
  Event,
  Registration,
  Wallet,
  Transaction,
  User,
} from "@/services/storage";
import { useAuth } from "./AuthContext";

interface DataContextValue {
  events: Event[];
  allEvents: Event[];
  registrations: Registration[];
  wallet: Wallet;
  transactions: Transaction[];
  allUsers: User[];
  allTransactions: Transaction[];
  allWallets: Wallet[];
  loading: boolean;
  refresh: () => Promise<void>;
  registerForEvent: (
    event: Event
  ) => Promise<{ success: boolean; error?: string }>;
  topUpWallet: (amount: number) => Promise<void>;
  addEvent: (data: Omit<Event, "id" | "createdAt">) => Promise<void>;
  editEvent: (id: string, updates: Partial<Event>) => Promise<void>;
  removeEvent: (id: string) => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

const EMPTY_WALLET: Wallet = {
  userId: "",
  balance: 0,
  totalAdded: 0,
  totalSpent: 0,
};


const EVENT_VISIBILITY_DAYS_AFTER_COMPLETION = 2;
const AUTO_REFRESH_INTERVAL_MS = 60 * 60 * 1000;

function isEventVisible(event: Event): boolean {
  const eventDate = new Date(event.date);

  if (Number.isNaN(eventDate.getTime())) {
    return true;
  }

  const hideAfter = new Date(eventDate);
  hideAfter.setDate(
    hideAfter.getDate() + EVENT_VISIBILITY_DAYS_AFTER_COMPLETION
  );

  return new Date().getTime() < hideAfter.getTime();
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  const [events, setEvents] = useState<Event[]>([]);
  const [allEvents, setAllEvents] = useState<Event[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [wallet, setWallet] = useState<Wallet>(EMPTY_WALLET);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);
  const [allWallets, setAllWallets] = useState<Wallet[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setEvents([]);
      setAllEvents([]);
      setRegistrations([]);
      setWallet(EMPTY_WALLET);
      setTransactions([]);
      setAllUsers([]);
      setAllTransactions([]);
      setAllWallets([]);
      return;
    }

    setLoading(true);

    try {
      const [evts, regs, wlt, txns, users, allTxns, allWlts] =
        await Promise.all([
          getEvents(),
          getRegistrations(),
          getWallet(user.id),
          getTransactions(user.id),
          getUsers(),
          getAllTransactions(),
          getAllWallets(),
        ]);

      const sortedAllEvents = [...evts].sort(
        (a, b) =>
          new Date(a.date).getTime() - new Date(b.date).getTime()
      );

      const visibleEvents = sortedAllEvents.filter(isEventVisible);

      setAllEvents(sortedAllEvents);
      setEvents(visibleEvents);

      // Keep every registration in state so historical revenue and
      // registration totals remain available after an event is hidden.
      setRegistrations(regs);
      setWallet(wlt);
      setTransactions(txns);
      setAllUsers(users);
      setAllTransactions(allTxns);
      setAllWallets(allWlts);
    } catch (error) {
      console.error("[DataContext] Refresh failed:", error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refresh();

    const intervalId = setInterval(() => {
      void refresh();
    }, AUTO_REFRESH_INTERVAL_MS);

    return () => clearInterval(intervalId);
  }, [refresh]);

  const registerForEvent = useCallback(
    async (
      event: Event
    ): Promise<{ success: boolean; error?: string }> => {
      if (!user) {
        return {
          success: false,
          error: "Not logged in.",
        };
      }

      try {
        /*
         * Read the latest registrations directly from storage before checking.
         * This prevents stale context state from allowing duplicate or
         * over-limit registrations.
         */
        const latestRegistrations = await getRegistrations();

        const alreadyRegistered = latestRegistrations.some(
          (registration) =>
            registration.userId === user.id &&
            registration.eventId === event.id
        );

        if (alreadyRegistered) {
          return {
            success: false,
            error: "Already registered.",
          };
        }

        const currentRegistrationCount = latestRegistrations.filter(
          (registration) => registration.eventId === event.id
        ).length;

        const maxRegistrations = event.maxRegistrations ?? 30;

        if (currentRegistrationCount >= maxRegistrations) {
          return {
            success: false,
            error: "Registration limit reached. This event is full.",
          };
        }

        const now = new Date();
        const eventDate = new Date(event.date);
        const registrationOpenDate = new Date(eventDate);

        registrationOpenDate.setDate(
          registrationOpenDate.getDate() - 14
        );

        if (now < registrationOpenDate) {
          return {
            success: false,
            error: `Registration opens on ${registrationOpenDate.toLocaleDateString(
              "en-IN"
            )}.`,
          };
        }

        if (now > eventDate) {
          return {
            success: false,
            error: "Event has already passed.",
          };
        }

        const paymentSuccessful = await deductFunds(
          user.id,
          event.fee,
          `Registration: ${event.title}`
        );

        if (!paymentSuccessful) {
          return {
            success: false,
            error: "Insufficient wallet balance.",
          };
        }

        const newRegistration = await createRegistration({
          userId: user.id,
          eventId: event.id,
          amountPaid: event.fee,
        });

        /*
         * Update registration state immediately so every event card re-renders
         * without waiting for another screen refresh.
         */
        setRegistrations((currentRegistrations) => {
          const alreadyPresent = currentRegistrations.some(
            (registration) => registration.id === newRegistration.id
          );

          if (alreadyPresent) {
            return currentRegistrations;
          }

          return [...currentRegistrations, newRegistration];
        });

        /*
         * Refresh wallet and transaction information after the payment.
         * We also reload registrations from storage to keep all state aligned.
         */
        const [latestRegs, updatedWallet, updatedTransactions, allTxns, allWlts] =
          await Promise.all([
            getRegistrations(),
            getWallet(user.id),
            getTransactions(user.id),
            getAllTransactions(),
            getAllWallets(),
          ]);

        setRegistrations(latestRegs);
        setWallet(updatedWallet);
        setTransactions(updatedTransactions);
        setAllTransactions(allTxns);
        setAllWallets(allWlts);

        return {
          success: true,
        };
      } catch (error) {
        console.error("[DataContext] Registration failed:", error);

        return {
          success: false,
          error: "Unable to complete registration. Please try again.",
        };
      }
    },
    [user]
  );

  const topUpWallet = useCallback(
    async (amount: number) => {
      if (!user) return;

      await addFunds(
        user.id,
        amount,
        `Wallet top-up ₹${amount}`
      );

      const [updatedWallet, updatedTransactions, allTxns, allWlts] =
        await Promise.all([
          getWallet(user.id),
          getTransactions(user.id),
          getAllTransactions(),
          getAllWallets(),
        ]);

      setWallet(updatedWallet);
      setTransactions(updatedTransactions);
      setAllTransactions(allTxns);
      setAllWallets(allWlts);
    },
    [user]
  );

  const addEvent = useCallback(
    async (data: Omit<Event, "id" | "createdAt">) => {
      const createdEvent = await createEvent(data);

      setAllEvents((currentEvents) =>
        [...currentEvents, createdEvent].sort(
          (a, b) =>
            new Date(a.date).getTime() -
            new Date(b.date).getTime()
        )
      );

      setEvents((currentEvents) =>
        [...currentEvents, createdEvent]
          .filter(isEventVisible)
          .sort(
            (a, b) =>
              new Date(a.date).getTime() -
              new Date(b.date).getTime()
          )
      );
    },
    []
  );

  const editEvent = useCallback(
    async (id: string, updates: Partial<Event>) => {
      await updateEvent(id, updates);

      setAllEvents((currentEvents) =>
        currentEvents
          .map((event) =>
            event.id === id
              ? { ...event, ...updates }
              : event
          )
          .sort(
            (a, b) =>
              new Date(a.date).getTime() -
              new Date(b.date).getTime()
          )
      );

      setEvents((currentEvents) =>
        currentEvents
          .map((event) =>
            event.id === id
              ? { ...event, ...updates }
              : event
          )
          .filter(isEventVisible)
          .sort(
            (a, b) =>
              new Date(a.date).getTime() -
              new Date(b.date).getTime()
          )
      );
    },
    []
  );

  const removeEvent = useCallback(async (id: string) => {
    await deleteEvent(id);

    setEvents((currentEvents) =>
      currentEvents.filter((event) => event.id !== id)
    );

    setAllEvents((currentEvents) =>
      currentEvents.filter((event) => event.id !== id)
    );

    setRegistrations((currentRegistrations) =>
      currentRegistrations.filter(
        (registration) => registration.eventId !== id
      )
    );
  }, []);

  return (
    <DataContext.Provider
      value={{
        events,
        allEvents,
        registrations,
        wallet,
        transactions,
        allUsers,
        allTransactions,
        allWallets,
        loading,
        refresh,
        registerForEvent,
        topUpWallet,
        addEvent,
        editEvent,
        removeEvent,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);

  if (!context) {
    throw new Error(
      "useData must be used inside DataProvider"
    );
  }

  return context;
}