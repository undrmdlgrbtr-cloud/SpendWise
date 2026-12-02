export type Database = {
  public: {
    Tables: {
      transactions: {
        Row: {
          amount: number;
          category: string;
          created_at: string;
          date: string;
          id: string;
          title: string;
          type: "expense" | "income";
          user_id: string;
        };
        Insert: {
          amount: number;
          category: string;
          created_at?: string;
          date: string;
          id?: string;
          title: string;
          type: "expense" | "income";
          user_id?: string;
        };
        Update: {
          amount?: number;
          category?: string;
          created_at?: string;
          date?: string;
          id?: string;
          title?: string;
          type?: "expense" | "income";
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
