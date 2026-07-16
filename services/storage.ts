/**
 * AsyncStorage service — all persistence lives here.
 * Keys are namespaced to avoid collisions.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEYS = {
  USERS: "bme_users",
  EVENTS: "bme_events",
  REGISTRATIONS: "bme_registrations",
  WALLETS: "bme_wallets",
  TRANSACTIONS: "bme_transactions",
  CURRENT_USER: "bme_current_user",
  SEEDED: "bme_seeded",
};

export type UserRole = "student" | "admin";

export interface User {
  id: string;
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  stream: string;
  createdAt: string;
}

export interface Event {
  id: string;
  title: string;
  description: string;
  date: string;
  fee: number;
  stream: string;
  createdBy: string;
  createdAt: string;
  maxRegistrations: number;
}

export interface Registration {
  id: string;
  userId: string;
  eventId: string;
  registrationDate: string;
  amountPaid: number;
}

export interface Wallet {
  userId: string;
  balance: number;
  totalAdded: number;
  totalSpent: number;
}

export interface Transaction {
  id: string;
  userId: string;
  amount: number;
  type: "credit" | "debit";
  description: string;
  timestamp: string;
}

function genId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

function normalizeEvent(event: any): Event {
  return {
    ...event,
    maxRegistrations:
      typeof event.maxRegistrations === "number" && event.maxRegistrations > 0
        ? event.maxRegistrations
        : 30,
  };
}

async function getList<T>(key: string): Promise<T[]> {
  const raw = await AsyncStorage.getItem(key);
  return raw ? JSON.parse(raw) : [];
}

async function setList<T>(key: string, data: T[]): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(data));
}

export async function isSeeded(): Promise<boolean> {
  const val = await AsyncStorage.getItem(KEYS.SEEDED);
  return val === "true";
}

export async function markSeeded(): Promise<void> {
  await AsyncStorage.setItem(KEYS.SEEDED, "true");
}

export async function getUsers(): Promise<User[]> {
  return getList<User>(KEYS.USERS);
}

export async function createUser(
  data: Omit<User, "id" | "createdAt">
): Promise<User> {
  const users = await getUsers();
  const user: User = {
    ...data,
    id: genId(),
    createdAt: new Date().toISOString(),
  };
  await setList(KEYS.USERS, [...users, user]);
  return user;
}

export async function findUserByEmail(email: string): Promise<User | undefined> {
  const users = await getUsers();
  return users.find((u) => u.email.toLowerCase() === email.toLowerCase());
}

export async function updateUser(id: string, updates: Partial<User>): Promise<void> {
  const users = await getUsers();
  const updated = users.map((u) => (u.id === id ? { ...u, ...updates } : u));
  await setList(KEYS.USERS, updated);
}

export async function seedUsers(list: User[]): Promise<void> {
  await setList(KEYS.USERS, list);
}

export async function getCurrentUser(): Promise<User | null> {
  const raw = await AsyncStorage.getItem(KEYS.CURRENT_USER);
  return raw ? JSON.parse(raw) : null;
}

export async function setCurrentUser(user: User | null): Promise<void> {
  if (user) {
    await AsyncStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(user));
  } else {
    await AsyncStorage.removeItem(KEYS.CURRENT_USER);
  }
}

export async function getEvents(): Promise<Event[]> {
  const events = await getList<any>(KEYS.EVENTS);
  return events.map(normalizeEvent);
}

export async function createEvent(
  data: Omit<Event, "id" | "createdAt">
): Promise<Event> {
  const events = await getEvents();

  const event: Event = {
    ...data,
    maxRegistrations: data.maxRegistrations || 30,
    id: genId(),
    createdAt: new Date().toISOString(),
  };

  await setList(KEYS.EVENTS, [...events, event]);
  return event;
}

export async function updateEvent(id: string, updates: Partial<Event>): Promise<void> {
  const events = await getEvents();

  const updated = events.map((e) =>
    e.id === id
      ? normalizeEvent({ ...e, ...updates })
      : e
  );

  await setList(KEYS.EVENTS, updated);
}

export async function deleteEvent(id: string): Promise<void> {
  const events = await getEvents();
  await setList(KEYS.EVENTS, events.filter((e) => e.id !== id));
}

export async function seedEvents(list: Event[]): Promise<void> {
  const normalized = list.map(normalizeEvent);
  await setList(KEYS.EVENTS, normalized);
}

export async function getRegistrations(): Promise<Registration[]> {
  return getList<Registration>(KEYS.REGISTRATIONS);
}

export async function createRegistration(
  data: Omit<Registration, "id" | "registrationDate">
): Promise<Registration> {
  const regs = await getRegistrations();

  const reg: Registration = {
    ...data,
    id: genId(),
    registrationDate: new Date().toISOString(),
  };

  await setList(KEYS.REGISTRATIONS, [...regs, reg]);
  return reg;
}

export async function getWallet(userId: string): Promise<Wallet> {
  const wallets = await getList<Wallet>(KEYS.WALLETS);
  const existing = wallets.find((w) => w.userId === userId);
  return existing ?? {
    userId,
    balance: 0,
    totalAdded: 0,
    totalSpent: 0,
  };
}

export async function upsertWallet(wallet: Wallet): Promise<void> {
  const wallets = await getList<Wallet>(KEYS.WALLETS);
  const idx = wallets.findIndex((w) => w.userId === wallet.userId);

  if (idx >= 0) {
    wallets[idx] = wallet;
  } else {
    wallets.push(wallet);
  }

  await setList(KEYS.WALLETS, wallets);
}

export async function getAllWallets(): Promise<Wallet[]> {
  return getList<Wallet>(KEYS.WALLETS);
}

export async function getTransactions(userId: string): Promise<Transaction[]> {
  const all = await getList<Transaction>(KEYS.TRANSACTIONS);

  return all
    .filter((t) => t.userId === userId)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export async function getAllTransactions(): Promise<Transaction[]> {
  return getList<Transaction>(KEYS.TRANSACTIONS);
}

export async function createTransaction(
  data: Omit<Transaction, "id" | "timestamp">
): Promise<Transaction> {
  const all = await getList<Transaction>(KEYS.TRANSACTIONS);

  const tx: Transaction = {
    ...data,
    id: genId(),
    timestamp: new Date().toISOString(),
  };

  await setList(KEYS.TRANSACTIONS, [...all, tx]);
  return tx;
}

export async function addFunds(
  userId: string,
  amount: number,
  description: string
): Promise<void> {
  const wallet = await getWallet(userId);

  await upsertWallet({
    ...wallet,
    balance: wallet.balance + amount,
    totalAdded: wallet.totalAdded + amount,
  });

  await createTransaction({
    userId,
    amount,
    type: "credit",
    description,
  });
}

export async function deductFunds(
  userId: string,
  amount: number,
  description: string
): Promise<boolean> {
  const wallet = await getWallet(userId);

  if (wallet.balance < amount) return false;

  await upsertWallet({
    ...wallet,
    balance: wallet.balance - amount,
    totalSpent: wallet.totalSpent + amount,
  });

  await createTransaction({
    userId,
    amount,
    type: "debit",
    description,
  });

  return true;
}
