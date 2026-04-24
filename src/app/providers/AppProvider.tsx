import { type PropsWithChildren, createContext, useContext } from "react";
import { useAppStore } from "../../store/useAppStore";

type AppStore = ReturnType<typeof useAppStore>;
const AppContext = createContext<AppStore | null>(null);

export const AppProvider = ({ children }: PropsWithChildren) => {
  const store = useAppStore();

  return <AppContext.Provider value={store}>{children}</AppContext.Provider>;
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used within AppProvider");
  }
  return context;
};
