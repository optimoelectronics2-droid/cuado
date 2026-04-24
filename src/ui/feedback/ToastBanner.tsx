import { useEffect } from "react";
import { useAppContext } from "../../app/providers/AppProvider";

export const ToastBanner = () => {
  const { toast, dismissToast } = useAppContext();

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = window.setTimeout(dismissToast, 2800);
    return () => window.clearTimeout(timer);
  }, [toast, dismissToast]);

  if (!toast) {
    return null;
  }

  return <div className={`toast-banner visible ${toast.tone}`}>{toast.message}</div>;
};
