import { useMemo } from "react";
import { useAppContext } from "./providers/AppProvider";
import { AppShell } from "../ui/layout/AppShell";
import { LockScreen } from "../ui/layout/LockScreen";
import { DashboardScreen } from "../modules/dashboard/DashboardScreen";
import { DebtsScreen } from "../modules/debts/DebtsScreen";
import { ReceivablesScreen } from "../modules/receivables/ReceivablesScreen";
import { InventoryScreen } from "../modules/inventory/InventoryScreen";
import { CashScreen } from "../modules/cash/CashScreen";
import { ExpensesScreen } from "../modules/expenses/ExpensesScreen";
import { TransactionsScreen } from "../modules/transactions/TransactionsScreen";
import { SettingsScreen } from "../modules/settings/SettingsScreen";
import { RecordCard } from "../ui/cards/RecordCard";

export const App = () => {
  const { route, session, searchResults, openEntity, openTransaction } = useAppContext();

  const screen = useMemo(() => {
    if (route === "dashboard") return <DashboardScreen />;
    if (route === "debts") return <DebtsScreen />;
    if (route === "receivables") return <ReceivablesScreen />;
    if (route === "inventory") return <InventoryScreen />;
    if (route === "cash") return <CashScreen />;
    if (route === "expenses") return <ExpensesScreen />;
    if (route === "transactions") return <TransactionsScreen />;
    return <SettingsScreen />;
  }, [route]);

  if (!session.unlocked) {
    return <LockScreen />;
  }

  return (
    <AppShell>
      {searchResults.length ? (
        <section className="panel stack search-panel">
          <div className="panel-head">
            <h3>Busqueda global</h3>
          </div>
          {searchResults.map((result) => (
            <RecordCard
              key={result.id}
              title={result.title}
              subtitle={result.subtitle}
              amount={result.amount}
              onOpen={() => {
                if (result.transactionId) {
                  openTransaction(result.transactionId);
                  return;
                }
                if (result.entityId) {
                  openEntity(result.route, result.entityId);
                }
              }}
            />
          ))}
        </section>
      ) : null}
      {screen}
    </AppShell>
  );
};
