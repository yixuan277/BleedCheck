"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  DEFAULT_SIMULATOR_INPUTS,
  SAMPLE_REVIEW_ITEMS,
  type ReviewItem,
  type SimulatorInputs,
} from "@/data/sampleData";
import {
  formatReviewValue,
  normalizeReviewValue,
  parseLeadingQuantity,
} from "@/lib/format";

export type ReviewStatus = "pending" | "edited" | "approved";

export type ReviewState = ReviewItem & {
  currentValue: string;
  status: ReviewStatus;
};

export type LedgerAction = "Approved" | "Edited";

export type LedgerEntry = {
  id: string;
  itemId: string;
  itemTitle: string;
  oldValue: string;
  newValue: string;
  action: LedgerAction;
  time: string;
};

type PersistedReview = {
  id: string;
  currentValue: string;
  status: ReviewStatus;
};

type PersistedDemo = {
  reviews: PersistedReview[];
  ledger: LedgerEntry[];
};

type DemoState = {
  reviews: ReviewState[];
  ledger: LedgerEntry[];
};

type DemoContextValue = DemoState & {
  simulator: SimulatorInputs;
  /** Changes whenever "Reset demo" is pressed so transient form state can reset too. */
  resetVersion: number;
  approveItem: (itemId: string) => void;
  editItem: (itemId: string, newValue: string) => void;
  updateSimulator: (patch: Partial<SimulatorInputs>) => void;
  resetDemo: () => void;
};

const STORAGE_KEY = "bleedcheck-demo-v2";
const DEMO_CHANGE_EVENT = "bleedcheck-demo-change";
const VALID_STATUSES: ReviewStatus[] = ["pending", "edited", "approved"];

const DemoContext = createContext<DemoContextValue | null>(null);

function createInitialReviews(): ReviewState[] {
  return SAMPLE_REVIEW_ITEMS.map((item) => ({
    ...item,
    currentValue: item.originalValue,
    status: "pending",
  }));
}

function createInitialState(): DemoState {
  return { reviews: createInitialReviews(), ledger: [] };
}

const INITIAL_STATE: DemoState = createInitialState();

function isReviewStatus(value: unknown): value is ReviewStatus {
  return (
    typeof value === "string" &&
    VALID_STATUSES.includes(value as ReviewStatus)
  );
}

function isPersistedReview(value: unknown): value is PersistedReview {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<PersistedReview>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.currentValue === "string" &&
    candidate.currentValue.trim().length > 0 &&
    isReviewStatus(candidate.status)
  );
}

function isLedgerEntry(value: unknown): value is LedgerEntry {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<LedgerEntry>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.itemId === "string" &&
    typeof candidate.itemTitle === "string" &&
    typeof candidate.oldValue === "string" &&
    typeof candidate.newValue === "string" &&
    (candidate.action === "Approved" || candidate.action === "Edited") &&
    typeof candidate.time === "string"
  );
}

function isPristine(state: DemoState): boolean {
  return (
    state.ledger.length === 0 &&
    state.reviews.every((review) => {
      const original = SAMPLE_REVIEW_ITEMS.find(
        (item) => item.id === review.id,
      );
      return (
        review.status === "pending" &&
        review.currentValue === original?.originalValue
      );
    })
  );
}

function parsePersistedDemo(raw: string): DemoState | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return null;
    }

    const candidate = parsed as Partial<PersistedDemo>;
    const savedReviews = Array.isArray(candidate.reviews)
      ? candidate.reviews.filter(isPersistedReview)
      : [];

    const reviews = createInitialReviews().map((review) => {
      const saved = savedReviews.find((item) => item.id === review.id);
      if (!saved) {
        return review;
      }

      const normalized = normalizeReviewValue(
        review.valueType,
        saved.currentValue,
      );
      const validValue =
        review.valueType === "money"
          ? Number.isFinite(Number(normalized)) && Number(normalized) >= 0
          : normalized.length > 0 && parseLeadingQuantity(normalized) !== null;

      return {
        ...review,
        currentValue: validValue ? normalized : review.originalValue,
        status: saved.status,
      };
    });

    const ledger = Array.isArray(candidate.ledger)
      ? candidate.ledger.filter(isLedgerEntry)
      : [];

    const loaded = { reviews, ledger };
    return isPristine(loaded) ? null : loaded;
  } catch {
    return null;
  }
}

function readRawStorage(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/*
 * Demo state lives in localStorage and is read through useSyncExternalStore.
 * The server snapshot is always the pristine sample, so hydration is stable;
 * React switches to the saved browser snapshot right after hydration.
 */
let hasReadClientSnapshot = false;
let clientSnapshot: DemoState = INITIAL_STATE;

function getClientSnapshot(): DemoState {
  if (!hasReadClientSnapshot) {
    hasReadClientSnapshot = true;
    const raw = readRawStorage();
    clientSnapshot = raw
      ? (parsePersistedDemo(raw) ?? INITIAL_STATE)
      : INITIAL_STATE;
  }

  return clientSnapshot;
}

function getServerSnapshot(): DemoState {
  return INITIAL_STATE;
}

function subscribeToDemo(onStoreChange: () => void): () => void {
  function handleStorage(event: StorageEvent) {
    if (event.key !== null && event.key !== STORAGE_KEY) {
      return;
    }

    hasReadClientSnapshot = false;
    onStoreChange();
  }

  function handleLocalChange() {
    onStoreChange();
  }

  window.addEventListener("storage", handleStorage);
  window.addEventListener(DEMO_CHANGE_EVENT, handleLocalChange);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(DEMO_CHANGE_EVENT, handleLocalChange);
  };
}

function publishState(next: DemoState): void {
  const persisted: PersistedDemo | null = isPristine(next)
    ? null
    : {
        reviews: next.reviews.map(({ id, currentValue, status }) => ({
          id,
          currentValue,
          status,
        })),
        ledger: next.ledger,
      };

  try {
    if (persisted === null) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    }
  } catch {
    // The demo still works in memory if storage is blocked or full.
  }

  clientSnapshot = next;
  hasReadClientSnapshot = true;
  window.dispatchEvent(new Event(DEMO_CHANGE_EVENT));
}

function createLedgerId(): string {
  return `ledger-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(
    subscribeToDemo,
    getClientSnapshot,
    getServerSnapshot,
  );
  const [simulator, setSimulator] = useState<SimulatorInputs>(() => ({
    ...DEFAULT_SIMULATOR_INPUTS,
  }));
  const [resetVersion, setResetVersion] = useState(0);

  const approveItem = useCallback((itemId: string) => {
    const previous = getClientSnapshot();
    const target = previous.reviews.find((item) => item.id === itemId);
    if (!target || target.status === "approved") {
      return;
    }

    const shownValue = formatReviewValue(target.valueType, target.currentValue);

    publishState({
      reviews: previous.reviews.map((item) =>
        item.id === itemId ? { ...item, status: "approved" } : item,
      ),
      ledger: [
        ...previous.ledger,
        {
          id: createLedgerId(),
          itemId: target.id,
          itemTitle: target.title,
          oldValue: shownValue,
          newValue: shownValue,
          action: "Approved",
          time: new Date().toISOString(),
        },
      ],
    });
  }, []);

  const editItem = useCallback((itemId: string, newValue: string) => {
    const previous = getClientSnapshot();
    const target = previous.reviews.find((item) => item.id === itemId);
    if (!target || target.status === "approved") {
      return;
    }

    const normalized = normalizeReviewValue(target.valueType, newValue);
    if (target.valueType === "money") {
      const amount = Number(normalized);
      if (!Number.isFinite(amount) || amount < 0) {
        return;
      }
    } else if (
      normalized.length === 0 ||
      parseLeadingQuantity(normalized) === null
    ) {
      return;
    }

    const oldShown = formatReviewValue(target.valueType, target.currentValue);
    const newShown = formatReviewValue(target.valueType, normalized);
    if (oldShown === newShown) {
      return;
    }

    publishState({
      reviews: previous.reviews.map((item) =>
        item.id === itemId
          ? { ...item, currentValue: normalized, status: "edited" }
          : item,
      ),
      ledger: [
        ...previous.ledger,
        {
          id: createLedgerId(),
          itemId: target.id,
          itemTitle: target.title,
          oldValue: oldShown,
          newValue: newShown,
          action: "Edited",
          time: new Date().toISOString(),
        },
      ],
    });
  }, []);

  const updateSimulator = useCallback(
    (patch: Partial<SimulatorInputs>) => {
      setSimulator((previous) => ({ ...previous, ...patch }));
    },
    [],
  );

  const resetDemo = useCallback(() => {
    publishState(createInitialState());
    setSimulator({ ...DEFAULT_SIMULATOR_INPUTS });
    setResetVersion((version) => version + 1);
  }, []);

  const value = useMemo<DemoContextValue>(
    () => ({
      ...state,
      simulator,
      resetVersion,
      approveItem,
      editItem,
      updateSimulator,
      resetDemo,
    }),
    [
      state,
      simulator,
      resetVersion,
      approveItem,
      editItem,
      updateSimulator,
      resetDemo,
    ],
  );

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo(): DemoContextValue {
  const context = useContext(DemoContext);

  if (!context) {
    throw new Error("useDemo must be used inside DemoProvider.");
  }

  return context;
}
