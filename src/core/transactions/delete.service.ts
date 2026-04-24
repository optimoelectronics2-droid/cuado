import type { CashAccount, CollectionsState, Debt, ExpenseRecord, InventoryItem, Receivable, Transaction } from "./transaction-types";
import { cashRepository, debtRepository, expenseRepository, inventoryRepository, receivableRepository, transactionRepository } from "../../data/repositories/domain.repositories";

type DeleteContext = {
  state: CollectionsState;
};

type DeleteEntityInput =
  | { type: "transaction"; entity: Transaction }
  | { type: "debt"; entity: Debt }
  | { type: "receivable"; entity: Receivable }
  | { type: "cash"; entity: CashAccount }
  | { type: "expense"; entity: ExpenseRecord }
  | { type: "inventory"; entity: InventoryItem };

const deleteTransactions = async (transactions: Transaction[]) => {
  await Promise.all(transactions.map((transaction) => transactionRepository.delete(transaction)));
};

export const deleteEntity = async (context: DeleteContext, input: DeleteEntityInput) => {
  console.log("DELETE REQUEST:", { type: input.type, id: input.entity.id });

  if (!input.entity.id) {
    throw new Error("ID inválido para eliminar.");
  }

  if (input.type === "transaction") {
    await transactionRepository.delete(input.entity);
    return;
  }

  if (input.type === "debt") {
    const relatedTransactions = context.state.transactions.filter((item) => item.relatedEntityId === input.entity.id);
    await deleteTransactions(relatedTransactions);
    await debtRepository.delete(input.entity);
    return;
  }

  if (input.type === "receivable") {
    const relatedTransactions = context.state.transactions.filter((item) => item.relatedEntityId === input.entity.id);
    await deleteTransactions(relatedTransactions);
    await receivableRepository.delete(input.entity);
    return;
  }

  if (input.type === "cash") {
    const relatedTransactions = context.state.transactions.filter((item) => {
      const impact = item.accountImpact || {};
      return impact.cashAccountId === input.entity.id || impact.fromCashAccountId === input.entity.id || impact.toCashAccountId === input.entity.id;
    });
    await deleteTransactions(relatedTransactions);
    await cashRepository.delete(input.entity);
    return;
  }

  if (input.type === "expense") {
    const relatedTransactions = context.state.transactions.filter((item) => item.relatedEntityId === input.entity.id || item.metadata["expenseId"] === input.entity.id);
    await deleteTransactions(relatedTransactions);
    await expenseRepository.delete(input.entity);
    return;
  }

  const relatedTransactions = context.state.transactions.filter((item) => item.relatedEntityId === input.entity.id);
  await deleteTransactions(relatedTransactions);
  await inventoryRepository.delete(input.entity);
};
