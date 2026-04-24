export interface SmartDraft {
  kind:
    | "createDebt"
    | "payDebt"
    | "increaseDebt"
    | "createExpense"
    | "inventorySale"
    | "inventoryPurchase"
    | "inventoryLoss";
  fields: Record<string, string | number>;
  summary: string;
  missing: string[];
}

const amountPattern = /(\d+(?:[.,]\d+)?)/;

const parseAmount = (input: string) => {
  const match = input.match(amountPattern);
  return match ? Number(match[1].replace(",", ".")) : null;
};

const parseAfterKeyword = (input: string, keyword: string) => {
  const index = input.indexOf(keyword);
  if (index === -1) {
    return "";
  }
  return input.slice(index + keyword.length).trim();
};

export const parseSmartCommand = (input: string): SmartDraft | null => {
  const normalized = input.trim().toLowerCase();
  const amount = parseAmount(normalized);

  if (!normalized) {
    return null;
  }

  if (normalized.includes("deuda") && (normalized.includes("registr") || normalized.includes("crea"))) {
    const name = parseAfterKeyword(normalized, "de ");
    return {
      kind: "createDebt",
      fields: {
        name: name.replace(amountPattern, "").trim(),
        initialAmount: amount || ""
      },
      summary: `Nueva deuda para ${name.replace(amountPattern, "").trim() || "sin nombre"} por ${amount || 0}`,
      missing: [!name ? "nombre" : "", !amount ? "monto" : ""].filter(Boolean)
    };
  }

  if (normalized.includes("abono")) {
    const name = parseAfterKeyword(normalized, "de ");
    return {
      kind: "payDebt",
      fields: {
        name: name.replace(amountPattern, "").trim(),
        amount: amount || ""
      },
      summary: `Abono de deuda para ${name.replace(amountPattern, "").trim() || "sin nombre"} por ${amount || 0}`,
      missing: [!name ? "deudor" : "", !amount ? "monto" : ""].filter(Boolean)
    };
  }

  if (normalized.includes("sube deuda") || normalized.includes("aumenta deuda")) {
    const name = parseAfterKeyword(normalized, "deuda ");
    return {
      kind: "increaseDebt",
      fields: {
        name: name.replace(amountPattern, "").trim(),
        amount: amount || ""
      },
      summary: `Aumento de deuda para ${name.replace(amountPattern, "").trim() || "sin nombre"} por ${amount || 0}`,
      missing: [!name ? "deudor" : "", !amount ? "monto" : ""].filter(Boolean)
    };
  }

  if (normalized.includes("gasto")) {
    const tail = parseAfterKeyword(normalized, "gasto");
    return {
      kind: "createExpense",
      fields: {
        name: tail.replace(amountPattern, "").trim(),
        amount: amount || "",
        category: "Operativo"
      },
      summary: `Gasto ${tail.replace(amountPattern, "").trim() || "sin nombre"} por ${amount || 0}`,
      missing: [!tail ? "detalle" : "", !amount ? "monto" : ""].filter(Boolean)
    };
  }

  if (normalized.includes("venta")) {
    const name = parseAfterKeyword(normalized, "de ");
    return {
      kind: "inventorySale",
      fields: {
        name: name.replace(amountPattern, "").trim(),
        quantity: amount || ""
      },
      summary: `Venta de stock ${name.replace(amountPattern, "").trim() || "sin nombre"} por ${amount || 0} unidades`,
      missing: [!name ? "producto" : "", !amount ? "cantidad" : ""].filter(Boolean)
    };
  }

  return null;
};
