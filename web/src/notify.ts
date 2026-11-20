export type ToastType = "error" | "success" | "info";

export type ToastItem = { id: number; message: string; type: ToastType };

export type ConfirmRequest = {
  message: string;
  confirmLabel: string;
  resolve: (value: boolean) => void;
};

const toastListeners = new Set<(t: ToastItem) => void>();
let confirmListener: ((r: ConfirmRequest) => void) | null = null;
let nextId = 1;

// Afișează un mesaj mic, care dispare singur
export function toast(message: string, type: ToastType = "error") {
  const item: ToastItem = { id: nextId++, message, type };
  toastListeners.forEach((fn) => fn(item));
}

// Întreabă utilizatorul; răspunde true (confirmat) sau false (anulat)
export function confirmDialog(message: string, confirmLabel = "Șterge"): Promise<boolean> {
  return new Promise((resolve) => {
    if (!confirmListener) {
      resolve(window.confirm(message)); // plasă de siguranță, dacă fereastra nu e montată
      return;
    }
    confirmListener({ message, confirmLabel, resolve });
  });
}

export function subscribeToasts(fn: (t: ToastItem) => void) {
  toastListeners.add(fn);
  return () => {
    toastListeners.delete(fn);
  };
}

export function subscribeConfirm(fn: (r: ConfirmRequest) => void) {
  confirmListener = fn;
  return () => {
    if (confirmListener === fn) confirmListener = null;
  };
}