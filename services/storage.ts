/**
 * CampuSync storage service.
 *
 * Migrated to Firebase:
 * - User profiles: Cloud Firestore
 * - Authentication/passwords: Firebase Authentication
 *
 * Temporarily retained in AsyncStorage:
 * - Events
 * - Registrations
 * - Wallets
 * - Transactions
 * - Seed status
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";

import { db } from "@/services/firebase";

const KEYS = {
  EVENTS: "bme_events",
  REGISTRATIONS: "bme_registrations",
  WALLETS: "bme_wallets",
  TRANSACTIONS: "bme_transactions",
  CURRENT_USER: "bme_current_user",
  SEEDED: "bme_seeded",
};

const USERS_COLLECTION = "users";

export type UserRole = "student" | "admin";

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  stream: string;
  createdAt: string;

  /*
   * Kept temporarily as an optional field so old seedData.ts files
   * that contain passwords do not immediately produce TypeScript errors.
   * New Firestore records never store this field.
   */
  password?: string;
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

function generateId(): string {
  return (
    Date.now().toString() +
    Math.random().toString(36).slice(2, 11)
  );
}

function normaliseEvent(event: Partial<Event>): Event {
  return {
    id: event.id ?? generateId(),
    title: event.title ?? "",
    description: event.description ?? "",
    date: event.date ?? new Date().toISOString(),
    fee:
      typeof event.fee === "number"
        ? event.fee
        : 0,
    stream: event.stream ?? "",
    createdBy: event.createdBy ?? "",
    createdAt:
      event.createdAt ?? new Date().toISOString(),
    maxRegistrations:
      typeof event.maxRegistrations === "number" &&
      event.maxRegistrations > 0
        ? event.maxRegistrations
        : 30,
  };
}

function normaliseUser(
  id: string,
  data: Partial<User>
): User {
  return {
    id,
    fullName: data.fullName ?? "",
    email: data.email ?? "",
    role:
      data.role === "admin"
        ? "admin"
        : "student",
    stream: data.stream ?? "",
    createdAt:
      data.createdAt ?? new Date().toISOString(),
  };
}

async function getList<T>(
  key: string
): Promise<T[]> {
  const rawValue = await AsyncStorage.getItem(key);

  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue);

    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error(
      `[Storage] Failed to parse ${key}:`,
      error
    );

    return [];
  }
}

async function setList<T>(
  key: string,
  data: T[]
): Promise<void> {
  await AsyncStorage.setItem(
    key,
    JSON.stringify(data)
  );
}

/* -------------------------------------------------------------------------- */
/* Seed state                                                                  */
/* -------------------------------------------------------------------------- */

export async function isSeeded(): Promise<boolean> {
  const value = await AsyncStorage.getItem(
    KEYS.SEEDED
  );

  return value === "true";
}

export async function markSeeded(): Promise<void> {
  await AsyncStorage.setItem(
    KEYS.SEEDED,
    "true"
  );
}

/* -------------------------------------------------------------------------- */
/* Firestore user profiles                                                     */
/* -------------------------------------------------------------------------- */

export async function getUsers(): Promise<User[]> {
  const snapshot = await getDocs(
    collection(db, USERS_COLLECTION)
  );

  return snapshot.docs
    .map((userDocument) =>
      normaliseUser(
        userDocument.id,
        userDocument.data() as Partial<User>
      )
    )
    .sort((a, b) =>
      a.fullName.localeCompare(b.fullName)
    );
}

export async function findUserById(
  id: string
): Promise<User | null> {
  if (!id) {
    return null;
  }

  const userDocument = await getDoc(
    doc(db, USERS_COLLECTION, id)
  );

  if (!userDocument.exists()) {
    return null;
  }

  return normaliseUser(
    userDocument.id,
    userDocument.data() as Partial<User>
  );
}

export async function findUserByEmail(
  email: string
): Promise<User | undefined> {
  const normalisedEmail = email
    .trim()
    .toLowerCase();

  const usersQuery = query(
    collection(db, USERS_COLLECTION),
    where("email", "==", normalisedEmail)
  );

  const snapshot = await getDocs(usersQuery);
  const firstDocument = snapshot.docs[0];

  if (!firstDocument) {
    return undefined;
  }

  return normaliseUser(
    firstDocument.id,
    firstDocument.data() as Partial<User>
  );
}

export async function createUser(
  data: Omit<User, "id" | "createdAt" | "password">,
  firebaseUid?: string
): Promise<User> {
  const id = firebaseUid ?? generateId();

  const user: User = {
    id,
    fullName: data.fullName.trim(),
    email: data.email.trim().toLowerCase(),
    role: data.role,
    stream: data.stream.trim(),
    createdAt: new Date().toISOString(),
  };

  await setDoc(
    doc(db, USERS_COLLECTION, id),
    {
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      stream: user.stream,
      createdAt: user.createdAt,
    }
  );

  return user;
}

export async function updateUser(
  id: string,
  updates: Partial<User>
): Promise<void> {
  const safeUpdates: Record<string, unknown> = {};

  if (typeof updates.fullName === "string") {
    safeUpdates.fullName =
      updates.fullName.trim();
  }

  if (typeof updates.email === "string") {
    safeUpdates.email = updates.email
      .trim()
      .toLowerCase();
  }

  if (
    updates.role === "student" ||
    updates.role === "admin"
  ) {
    safeUpdates.role = updates.role;
  }

  if (typeof updates.stream === "string") {
    safeUpdates.stream =
      updates.stream.trim();
  }

  /*
   * Password updates are deliberately ignored here.
   * Firebase Authentication must be used for password changes.
   */
  if (Object.keys(safeUpdates).length === 0) {
    return;
  }

  await updateDoc(
    doc(db, USERS_COLLECTION, id),
    safeUpdates
  );
}

export async function deleteUserProfile(
  id: string
): Promise<void> {
  await deleteDoc(
    doc(db, USERS_COLLECTION, id)
  );
}

/**
 * Transitional helper for existing seedData.ts code.
 *
 * Important:
 * This creates Firestore profiles only. It does not create matching Firebase
 * Authentication accounts, because client applications cannot safely create
 * several Firebase Auth users while keeping the current administrator signed in.
 *
 * New users should register through the app's Firebase registration screen.
 */
export async function seedUsers(
  users: User[]
): Promise<void> {
  if (users.length === 0) {
    return;
  }

  const batch = writeBatch(db);

  for (const user of users) {
    const id = user.id || generateId();

    batch.set(
      doc(db, USERS_COLLECTION, id),
      {
        fullName: user.fullName.trim(),
        email: user.email.trim().toLowerCase(),
        role: user.role,
        stream: user.stream.trim(),
        createdAt:
          user.createdAt ||
          new Date().toISOString(),
      },
      {
        merge: true,
      }
    );
  }

  await batch.commit();
}

/*
 * Legacy functions retained temporarily so older files do not break.
 * Firebase Authentication is now the actual source of the signed-in session.
 */
export async function getCurrentUser(): Promise<User | null> {
  const rawValue = await AsyncStorage.getItem(
    KEYS.CURRENT_USER
  );

  if (!rawValue) {
    return null;
  }

  try {
    return JSON.parse(rawValue) as User;
  } catch {
    return null;
  }
}

export async function setCurrentUser(
  user: User | null
): Promise<void> {
  if (!user) {
    await AsyncStorage.removeItem(
      KEYS.CURRENT_USER
    );

    return;
  }

  const safeUser: User = {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    stream: user.stream,
    createdAt: user.createdAt,
  };

  await AsyncStorage.setItem(
    KEYS.CURRENT_USER,
    JSON.stringify(safeUser)
  );
}

/* -------------------------------------------------------------------------- */
/* Events — temporary AsyncStorage implementation                              */
/* -------------------------------------------------------------------------- */

export async function getEvents(): Promise<Event[]> {
  const events = await getList<Partial<Event>>(
    KEYS.EVENTS
  );

  return events.map(normaliseEvent);
}

export async function createEvent(
  data: Omit<Event, "id" | "createdAt">
): Promise<Event> {
  const events = await getEvents();

  const event: Event = {
    ...data,
    id: generateId(),
    maxRegistrations:
      data.maxRegistrations > 0
        ? data.maxRegistrations
        : 30,
    createdAt: new Date().toISOString(),
  };

  await setList(
    KEYS.EVENTS,
    [...events, event]
  );

  return event;
}

export async function updateEvent(
  id: string,
  updates: Partial<Event>
): Promise<void> {
  const events = await getEvents();

  const updatedEvents = events.map((event) =>
    event.id === id
      ? normaliseEvent({
          ...event,
          ...updates,
          id: event.id,
        })
      : event
  );

  await setList(
    KEYS.EVENTS,
    updatedEvents
  );
}

export async function deleteEvent(
  id: string
): Promise<void> {
  const events = await getEvents();

  await setList(
    KEYS.EVENTS,
    events.filter((event) => event.id !== id)
  );
}

export async function seedEvents(
  events: Event[]
): Promise<void> {
  await setList(
    KEYS.EVENTS,
    events.map(normaliseEvent)
  );
}

/* -------------------------------------------------------------------------- */
/* Registrations — temporary AsyncStorage implementation                       */
/* -------------------------------------------------------------------------- */

export async function getRegistrations(): Promise<
  Registration[]
> {
  return getList<Registration>(
    KEYS.REGISTRATIONS
  );
}

export async function createRegistration(
  data: Omit<
    Registration,
    "id" | "registrationDate"
  >
): Promise<Registration> {
  const registrations =
    await getRegistrations();

  const registration: Registration = {
    ...data,
    id: generateId(),
    registrationDate:
      new Date().toISOString(),
  };

  await setList(
    KEYS.REGISTRATIONS,
    [...registrations, registration]
  );

  return registration;
}

/* -------------------------------------------------------------------------- */
/* Wallets — temporary AsyncStorage implementation                             */
/* -------------------------------------------------------------------------- */

export async function getWallet(
  userId: string
): Promise<Wallet> {
  const wallets = await getList<Wallet>(
    KEYS.WALLETS
  );

  const existingWallet = wallets.find(
    (wallet) => wallet.userId === userId
  );

  return (
    existingWallet ?? {
      userId,
      balance: 0,
      totalAdded: 0,
      totalSpent: 0,
    }
  );
}

export async function upsertWallet(
  wallet: Wallet
): Promise<void> {
  const wallets = await getList<Wallet>(
    KEYS.WALLETS
  );

  const existingIndex = wallets.findIndex(
    (item) => item.userId === wallet.userId
  );

  if (existingIndex >= 0) {
    wallets[existingIndex] = wallet;
  } else {
    wallets.push(wallet);
  }

  await setList(KEYS.WALLETS, wallets);
}

export async function getAllWallets(): Promise<
  Wallet[]
> {
  return getList<Wallet>(KEYS.WALLETS);
}

/* -------------------------------------------------------------------------- */
/* Transactions — temporary AsyncStorage implementation                        */
/* -------------------------------------------------------------------------- */

export async function getTransactions(
  userId: string
): Promise<Transaction[]> {
  const transactions =
    await getList<Transaction>(
      KEYS.TRANSACTIONS
    );

  return transactions
    .filter(
      (transaction) =>
        transaction.userId === userId
    )
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() -
        new Date(a.timestamp).getTime()
    );
}

export async function getAllTransactions(): Promise<
  Transaction[]
> {
  return getList<Transaction>(
    KEYS.TRANSACTIONS
  );
}

export async function createTransaction(
  data: Omit<
    Transaction,
    "id" | "timestamp"
  >
): Promise<Transaction> {
  const transactions =
    await getAllTransactions();

  const transaction: Transaction = {
    ...data,
    id: generateId(),
    timestamp: new Date().toISOString(),
  };

  await setList(
    KEYS.TRANSACTIONS,
    [...transactions, transaction]
  );

  return transaction;
}

export async function addFunds(
  userId: string,
  amount: number,
  description: string
): Promise<void> {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error(
      "Top-up amount must be greater than zero."
    );
  }

  const wallet = await getWallet(userId);

  await upsertWallet({
    ...wallet,
    balance: wallet.balance + amount,
    totalAdded:
      wallet.totalAdded + amount,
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
  if (!Number.isFinite(amount) || amount < 0) {
    return false;
  }

  const wallet = await getWallet(userId);

  if (wallet.balance < amount) {
    return false;
  }

  await upsertWallet({
    ...wallet,
    balance: wallet.balance - amount,
    totalSpent:
      wallet.totalSpent + amount,
  });

  await createTransaction({
    userId,
    amount,
    type: "debit",
    description,
  });

  return true;
}
