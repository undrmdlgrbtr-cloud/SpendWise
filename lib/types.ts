export type TransactionType = "expense" | "income";

export type Transaction = {
  id: string;
  title: string;
  category: string;
  amount: number;
  type: TransactionType;
  date: string;
};
