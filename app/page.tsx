"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { demoTransactions } from "@/lib/demo-data";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Transaction, TransactionType } from "@/lib/types";

type View = "overview" | "transactions" | "budget";
type IconName =
  | "grid"
  | "receipt"
  | "chart"
  | "plus"
  | "bell"
  | "arrow-up"
  | "arrow-down"
  | "wallet"
  | "spark"
  | "food"
  | "home"
  | "car"
  | "heart"
  | "trash"
  | "close"
  | "logout"
  | "login";

const categories = ["Хүнс", "Хоол", "Тээвэр", "Төлбөр", "Худалдан авалт", "Бусад"];
const budgetItems = [
  { name: "Хүнс", limit: 500_000, spent: 328_500, color: "mint", icon: "food" as const },
  { name: "Тээвэр", limit: 200_000, spent: 124_000, color: "blue", icon: "car" as const },
  { name: "Төлбөр", limit: 350_000, spent: 287_000, color: "orange", icon: "home" as const },
  { name: "Хоол", limit: 250_000, spent: 167_500, color: "pink", icon: "heart" as const },
];

function Icon({
  name,
  size = 20,
}: {
  name: IconName;
  size?: number;
}) {
  const shared = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };
  const paths: Record<IconName, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /></>,
    receipt: <><path d="M5 3.5h14v17l-3.5-2-3.5 2-3.5-2L5 20.5z" /><path d="M9 8h6M9 12h6M9 16h3" /></>,
    chart: <><path d="M4 19V5M4 19h17" /><path d="m7 15 4-4 3 2 6-7" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    bell: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    "arrow-up": <><path d="M12 19V5M5 12l7-7 7 7" /></>,
    "arrow-down": <><path d="M12 5v14M19 12l-7 7-7-7" /></>,
    wallet: <><rect x="3" y="5" width="18" height="15" rx="3" /><path d="M3 9h18M16 14h2" /><path d="M6 5V4a2 2 0 0 1 2-2h10" /></>,
    spark: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" /></>,
    food: <><path d="M7 3v7M4.5 3v4a2.5 2.5 0 0 0 5 0V3M7 9.5V21M16 3v18M16 3c3 2 4 5 4 8h-4" /></>,
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v12h14V9M9 21v-7h6v7" /></>,
    car: <><path d="m5 11 1.5-5h11l1.5 5" /><path d="M3 11h18v7H3zM6 18v2M18 18v2M6 14h.01M18 14h.01" /></>,
    heart: <><path d="M20.8 8.6c0 5.2-8.8 11-8.8 11s-8.8-5.8-8.8-11A4.6 4.6 0 0 1 12 6.2a4.6 4.6 0 0 1 8.8 2.4Z" /></>,
    trash: <><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" /><path d="M10 11v5M14 11v5" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
    login: <><path d="m14 7 5 5-5 5M19 12H5" /><path d="M12 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6" /></>,
  };
  return <svg {...shared}>{paths[name]}</svg>;
}

function formatMoney(value: number) {
  return `${new Intl.NumberFormat("mn-MN", { maximumFractionDigits: 0 }).format(value)} ₮`;
}

function formatShortMoney(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}сая`;
  return `${Math.round(value / 1_000)}м`;
}

function formatDate(date: string) {
  const parsed = new Date(`${date}T00:00:00`);
  return new Intl.DateTimeFormat("mn-MN", { month: "short", day: "numeric" }).format(parsed);
}

function todayString() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function categoryIcon(category: string): IconName {
  if (category === "Хүнс") return "food";
  if (category === "Тээвэр") return "car";
  if (category === "Төлбөр") return "home";
  if (category === "Хоол") return "heart";
  return "wallet";
}

export default function Home() {
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  const [activeView, setActiveView] = useState<View>("overview");
  const [demoEntries, setDemoEntries] = useState<Transaction[]>(demoTransactions);
  const [remoteEntries, setRemoteEntries] = useState<Transaction[]>([]);
  const [session, setSession] = useState<Session | null>(null);
  const [storageReady, setStorageReady] = useState(false);
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authMessage, setAuthMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [type, setType] = useState<TransactionType>("expense");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(categories[0]);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayString());
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [transactionFilter, setTransactionFilter] = useState<"all" | TransactionType>("all");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("spendwise-transactions");
      if (saved) setDemoEntries(JSON.parse(saved) as Transaction[]);
    } catch {
      setNotice("Хадгалсан demo өгөгдлийг уншиж чадсангүй.");
    } finally {
      setStorageReady(true);
    }
  }, []);

  useEffect(() => {
    if (!storageReady || session) return;
    try {
      window.localStorage.setItem("spendwise-transactions", JSON.stringify(demoEntries));
    } catch {
      setNotice("Demo өгөгдлийг энэ төхөөрөмжид хадгалж чадсангүй.");
    }
  }, [demoEntries, session, storageReady]);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setNotice(`Нэвтрэлтийн төлөв шалгаж чадсангүй: ${error.message}`);
      setSession(data.session);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setShowAuthModal(false);
      setAuthMessage("");
    });
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  const fetchRemoteTransactions = useCallback(async (activeSession: Session) => {
    const response = await fetch("/api/transactions", {
      headers: { Authorization: `Bearer ${activeSession.access_token}` },
    });
    const result = (await response.json()) as {
      transactions?: Transaction[];
      error?: string;
    };
    if (!response.ok) throw new Error(result.error ?? "Гүйлгээ татаж чадсангүй.");
    setRemoteEntries(result.transactions ?? []);
  }, []);

  useEffect(() => {
    if (!session) return;
    fetchRemoteTransactions(session).catch((error: unknown) => {
      setNotice(error instanceof Error ? error.message : "Гүйлгээ татаж чадсангүй.");
    });
  }, [session, fetchRemoteTransactions]);

  const transactions = session ? remoteEntries : demoEntries;
  const income = transactions
    .filter((item) => item.type === "income")
    .reduce((sum, item) => sum + item.amount, 0);
  const expenses = transactions
    .filter((item) => item.type === "expense")
    .reduce((sum, item) => sum + item.amount, 0);
  const balance = income - expenses;
  const filteredTransactions = transactions
    .filter((item) => transactionFilter === "all" || item.type === transactionFilter)
    .filter((item) => `${item.title} ${item.category}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date));
  const recentTransactions = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);
  const categorySpending = budgetItems.map((item) => ({
    ...item,
    actualSpent: transactions
      .filter((transaction) => transaction.type === "expense" && transaction.category === item.name)
      .reduce((sum, transaction) => sum + transaction.amount, 0),
  }));
  const categorizedTotal = categorySpending.reduce((sum, item) => sum + item.actualSpent, 0);
  const spendingRows = [
    ...categorySpending,
    { name: "Бусад", color: "other", actualSpent: Math.max(expenses - categorizedTotal, 0) },
  ];
  const chartColors: Record<string, string> = {
    mint: "#62a581",
    blue: "#7fa8c3",
    orange: "#f3b17d",
    pink: "#d992a0",
    other: "#e8eee8",
  };
  let chartOffset = 0;
  const chartStops = spendingRows.map((item) => {
    const start = chartOffset;
    chartOffset += expenses > 0 ? (item.actualSpent / expenses) * 100 : 0;
    return `${chartColors[item.color]} ${start}% ${chartOffset}%`;
  });
  const spendingChartStyle = {
    background: expenses > 0 ? `conic-gradient(${chartStops.join(", ")})` : "#e8eee8",
  };

  async function saveTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError("Дүн 0-ээс их тоо байх ёстой.");
      return;
    }

    setBusy(true);
    try {
      if (session) {
        const response = await fetch("/api/transactions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ title, category, amount: parsedAmount, type, date }),
        });
        const result = (await response.json()) as {
          transaction?: Transaction;
          error?: string;
        };
        if (!response.ok || !result.transaction) {
          throw new Error(result.error ?? "Гүйлгээ хадгалж чадсангүй.");
        }
        setRemoteEntries((current) => [result.transaction!, ...current]);
      } else {
        const newTransaction: Transaction = {
          id: crypto.randomUUID(),
          title: title.trim(),
          category: type === "income" ? "Орлого" : category,
          amount: parsedAmount,
          type,
          date,
        };
        setDemoEntries((current) => [newTransaction, ...current]);
      }
      setTitle("");
      setAmount("");
      setShowTransactionModal(false);
      setNotice("Гүйлгээ амжилттай хадгалагдлаа.");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Гүйлгээ хадгалж чадсангүй.");
    } finally {
      setBusy(false);
    }
  }

  async function removeTransaction(id: string) {
    if (session) {
      try {
        const response = await fetch(`/api/transactions?id=${encodeURIComponent(id)}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        const result = (await response.json()) as { error?: string };
        if (!response.ok) throw new Error(result.error ?? "Гүйлгээ устгаж чадсангүй.");
      } catch (error) {
        setNotice(error instanceof Error ? error.message : "Гүйлгээ устгаж чадсангүй.");
        return;
      }
    }
    if (session) {
      setRemoteEntries((current) => current.filter((item) => item.id !== id));
    } else {
      setDemoEntries((current) => current.filter((item) => item.id !== id));
    }
    setNotice("Гүйлгээ устгагдлаа.");
  }

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setAuthMessage("");
    try {
      const result =
        authMode === "login"
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({ email, password });
      if (result.error) throw result.error;
      if (authMode === "signup" && !result.data.session) {
        setAuthMessage("Бүртгэл үүслээ. Имэйлээ шалгаад баталгаажуулсны дараа нэвтэрнэ үү.");
      } else {
        setShowAuthModal(false);
      }
    } catch (error) {
      setAuthMessage(error instanceof Error ? error.message : "Нэвтрэх үед алдаа гарлаа.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) setNotice(`Гарах үед алдаа гарлаа: ${error.message}`);
    else setNotice("Demo горимд шилжлээ.");
  }

  const navItems: { id: View; label: string; icon: IconName }[] = [
    { id: "overview", label: "Тойм", icon: "grid" },
    { id: "transactions", label: "Гүйлгээ", icon: "receipt" },
    { id: "budget", label: "Төсөв", icon: "chart" },
  ];

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="SpendWise нүүр хуудас">
          <span className="brand-mark"><Icon name="wallet" size={22} /></span>
          <span>spend<span>wise</span></span>
        </a>
        <div className="workspace-label">ҮНДСЭН ЦЭС</div>
        <nav className="side-nav" aria-label="Үндсэн цэс">
          {navItems.map((item) => (
            <button
              aria-label={item.label}
              className={`nav-item ${activeView === item.id ? "active" : ""}`}
              key={item.id}
              onClick={() => setActiveView(item.id)}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
              {item.id === "transactions" && <span className="nav-count">{transactions.length}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="tip-card">
            <div className="tip-icon"><Icon name="spark" size={17} /></div>
            <p>Жижиг алхам бүр<br />том өөрчлөлт авчирна.</p>
            <span>Өнөөдрийн зарлагаа бүртгээрэй</span>
          </div>
          <div className="profile">
            <div className="avatar">С</div>
            <div className="profile-copy">
              <strong>{session?.user.email?.split("@")[0] ?? "Сайн уу!"}</strong>
              <span>{session ? "Supabase бүртгэл" : "Demo хэрэглэгч"}</span>
            </div>
            {session ? (
              <button className="icon-button profile-action" onClick={signOut} aria-label="Гарах" title="Гарах">
                <Icon name="logout" size={17} />
              </button>
            ) : supabase ? (
              <button className="icon-button profile-action" onClick={() => setShowAuthModal(true)} aria-label="Нэвтрэх" title="Нэвтрэх">
                <Icon name="login" size={17} />
              </button>
            ) : null}
          </div>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumb"><span>Санхүү</span><span className="crumb-slash">/</span><strong>
            {navItems.find((item) => item.id === activeView)?.label}
          </strong></div>
          <div className="topbar-actions">
            <span className={`mode-pill ${session ? "connected" : ""}`}>
              <i />{session ? "Холбогдсон" : "Demo горим"}
            </span>
            <span className="icon-button notification-indicator" aria-label="Мэдэгдэл">
              <Icon name="bell" size={19} /><span />
            </span>
            <div className="avatar top-avatar" aria-label="Профайл">С</div>
          </div>
        </header>

        <div className="content">
          {notice && (
            <div className="notice" role="status">
              <span>{notice}</span>
              <button onClick={() => setNotice("")} aria-label="Мэдэгдэл хаах"><Icon name="close" size={16} /></button>
            </div>
          )}

          {activeView === "overview" && (
            <>
              <div className="page-heading">
                <div>
                  <p className="eyebrow">Жишээ өгөгдөл · 2025 оны 3 сар</p>
                  <h1>Өдрийн мэнд, Сайн уу! <span className="wave">✦</span></h1>
                  <p className="subheading">Таны санхүүгийн байдал өнөөдөр ямар байна?</p>
                </div>
                <button className="primary-button" onClick={() => setShowTransactionModal(true)}>
                  <Icon name="plus" size={18} />Гүйлгээ нэмэх
                </button>
              </div>

              <section className="summary-grid" aria-label="Санхүүгийн хураангуй">
                <article className="summary-card balance-card">
                  <div className="summary-top"><span>Нийт үлдэгдэл</span><span className="summary-icon"><Icon name="wallet" size={18} /></span></div>
                  <strong className="summary-amount">{formatMoney(balance)}</strong>
                  <div className="summary-foot"><span className="trend positive">↗ 12.8%</span><span>өмнөх сараас</span></div>
                  <div className="balance-decoration"><i /><i /><i /></div>
                </article>
                <article className="summary-card">
                  <div className="summary-top"><span>Нийт орлого</span><span className="summary-icon income-icon"><Icon name="arrow-down" size={18} /></span></div>
                  <strong className="summary-amount">{formatMoney(income)}</strong>
                  <div className="summary-foot"><span className="trend positive">↗ 8.2%</span><span>өмнөх сараас</span></div>
                  <div className="mini-chart income-chart"><i style={{ height: "36%" }} /><i style={{ height: "53%" }} /><i style={{ height: "45%" }} /><i style={{ height: "70%" }} /><i style={{ height: "62%" }} /><i style={{ height: "82%" }} /><i style={{ height: "100%" }} /></div>
                </article>
                <article className="summary-card">
                  <div className="summary-top"><span>Нийт зарлага</span><span className="summary-icon expense-icon"><Icon name="arrow-up" size={18} /></span></div>
                  <strong className="summary-amount">{formatMoney(expenses)}</strong>
                  <div className="summary-foot"><span className="trend negative">↘ 4.3%</span><span>өмнөх сараас</span></div>
                  <div className="mini-chart expense-chart"><i style={{ height: "75%" }} /><i style={{ height: "47%" }} /><i style={{ height: "67%" }} /><i style={{ height: "38%" }} /><i style={{ height: "56%" }} /><i style={{ height: "34%" }} /><i style={{ height: "45%" }} /></div>
                </article>
              </section>

              <section className="middle-grid">
                <article className="panel spending-panel">
                  <div className="section-heading">
                    <div><h2>Зарлагын тойм</h2><p>Энэ сарын зарцуулалт</p></div>
                    <span className="select-button">2025 оны 3 сар</span>
                  </div>
                  <div className="spending-content">
                    <div className="donut-wrap">
                      <div className="donut" style={spendingChartStyle}><div className="donut-center"><strong>{formatShortMoney(expenses)}</strong><span>нийт зарлага</span></div></div>
                    </div>
                    <div className="spending-legend">
                      {spendingRows.map((item) => (
                        <div className="legend-row" key={item.name}>
                          <span className={`legend-dot ${item.color}`} />
                          <span>{item.name}</span>
                          <strong>{expenses > 0 ? Math.round(item.actualSpent / expenses * 100) : 0}%</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                </article>
                <article className="panel budget-panel">
                  <div className="section-heading">
                    <div><h2>Төсвийн явц</h2><p>Сарын хязгаарын хяналт</p></div>
                    <button className="text-button" onClick={() => setActiveView("budget")}>Бүгдийг харах <span>→</span></button>
                  </div>
                  <div className="budget-list">
                    {budgetItems.slice(0, 3).map((item) => (
                      <div className="budget-row" key={item.name}>
                        <span className={`category-icon ${item.color}`}><Icon name={item.icon} size={17} /></span>
                        <div className="budget-details">
                          <div className="budget-label"><strong>{item.name}</strong><span>{formatMoney(item.spent)} <i>/ {formatMoney(item.limit)}</i></span></div>
                          <div className="progress-track"><span className={item.color} style={{ width: `${Math.min(item.spent / item.limit * 100, 100)}%` }} /></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              </section>

              <section className="panel transactions-panel">
                <div className="section-heading">
                  <div><h2>Сүүлийн гүйлгээнүүд</h2><p>Таны бүртгэсэн хамгийн сүүлийн үйлдлүүд</p></div>
                  <button className="text-button" onClick={() => setActiveView("transactions")}>Бүгдийг харах <span>→</span></button>
                </div>
                <TransactionTable items={recentTransactions} onDelete={removeTransaction} />
              </section>
              <footer className="page-footer"><span>© 2025 SpendWise</span><span>Санхүүгээ өөрийнхөөрөө удирд.</span></footer>
            </>
          )}

          {activeView === "transactions" && (
            <>
              <div className="page-heading">
                <div><p className="eyebrow">Таны санхүү</p><h1>Гүйлгээнүүд</h1><p className="subheading">Орлого, зарлагаа нэг дороос хянаарай.</p></div>
                <button className="primary-button" onClick={() => setShowTransactionModal(true)}><Icon name="plus" size={18} />Гүйлгээ нэмэх</button>
              </div>
              <section className="panel transactions-panel full-transactions">
                <div className="transaction-toolbar">
                  <div className="filter-tabs">
                    {(["all", "expense", "income"] as const).map((filter) => (
                      <button key={filter} className={transactionFilter === filter ? "selected" : ""} onClick={() => setTransactionFilter(filter)}>
                        {filter === "all" ? "Бүгд" : filter === "expense" ? "Зарлага" : "Орлого"}
                      </button>
                    ))}
                  </div>
                  <input className="search-input" placeholder="Гүйлгээ хайх..." value={search} onChange={(event) => setSearch(event.target.value)} />
                </div>
                <TransactionTable items={filteredTransactions} onDelete={removeTransaction} />
              </section>
            </>
          )}

          {activeView === "budget" && (
            <>
              <div className="page-heading">
                <div><p className="eyebrow">Жишээ өгөгдөл · 2025 оны 3 сар</p><h1>Төсвийн хяналт</h1><p className="subheading">Төлөвлөсөн төсөвтэйгөө зарцуулалтаа харьцуулаарай.</p></div>
              </div>
              <section className="budget-summary">
                <article className="summary-card"><div className="summary-top"><span>Нийт төсөв</span><span className="summary-icon"><Icon name="chart" size={18} /></span></div><strong className="summary-amount">{formatMoney(1_300_000)}</strong><div className="summary-foot"><span>4 ангилал</span></div></article>
                <article className="summary-card"><div className="summary-top"><span>Зарцуулсан</span><span className="summary-icon expense-icon"><Icon name="arrow-up" size={18} /></span></div><strong className="summary-amount">{formatMoney(907_000)}</strong><div className="summary-foot"><span className="trend negative">69.8%</span><span>төсвийн ашиглалт</span></div></article>
                <article className="summary-card"><div className="summary-top"><span>Үлдсэн төсөв</span><span className="summary-icon income-icon"><Icon name="wallet" size={18} /></span></div><strong className="summary-amount">{formatMoney(393_000)}</strong><div className="summary-foot"><span className="trend positive">30.2%</span><span>зарцуулах боломжтой</span></div></article>
              </section>
              <section className="budget-cards">
                {budgetItems.map((item) => (
                  <article className="panel budget-card" key={item.name}>
                    <div className="budget-card-top"><span className={`category-icon ${item.color}`}><Icon name={item.icon} size={18} /></span></div>
                    <h2>{item.name}</h2><p>Энэ сарын төсөв</p>
                    <div className="budget-card-amount"><strong>{formatMoney(item.spent)}</strong><span>/ {formatMoney(item.limit)}</span></div>
                    <div className="progress-track large"><span className={item.color} style={{ width: `${Math.min(item.spent / item.limit * 100, 100)}%` }} /></div>
                    <div className="budget-card-foot"><span>{Math.round(item.spent / item.limit * 100)}% ашигласан</span><span>{formatMoney(item.limit - item.spent)} үлдсэн</span></div>
                  </article>
                ))}
              </section>
            </>
          )}
        </div>
      </section>

      {showTransactionModal && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowTransactionModal(false); }}>
          <section className="modal" role="dialog" aria-modal="true" aria-labelledby="transaction-modal-title">
            <div className="modal-heading"><div><span className="modal-kicker">САНХҮҮГИЙН БҮРТГЭЛ</span><h2 id="transaction-modal-title">Гүйлгээ нэмэх</h2></div><button className="icon-button" onClick={() => setShowTransactionModal(false)} aria-label="Хаах"><Icon name="close" /></button></div>
            <form onSubmit={saveTransaction}>
              <div className="type-switch"><button type="button" className={type === "expense" ? "active expense-tab" : ""} onClick={() => setType("expense")}><Icon name="arrow-up" size={16} />Зарлага</button><button type="button" className={type === "income" ? "active income-tab" : ""} onClick={() => setType("income")}><Icon name="arrow-down" size={16} />Орлого</button></div>
              <label className="field-label">Гүйлгээний нэр<input required maxLength={100} placeholder="Жишээ: Өдрийн хоол" value={title} onChange={(event) => setTitle(event.target.value)} /></label>
              {type === "expense" && <label className="field-label">Ангилал<select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>}
              <label className="field-label">Дүн (₮)<input required type="number" min="1" step="1" placeholder="0" value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
              <label className="field-label">Огноо<input required type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <button className="primary-button modal-submit" type="submit" disabled={busy}>{busy ? "Хадгалж байна..." : "Гүйлгээ хадгалах"}</button>
              {!session && <p className="demo-caption">Demo мэдээлэл энэ төхөөрөмжид хадгалагдана.</p>}
            </form>
          </section>
        </div>
      )}

      {showAuthModal && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowAuthModal(false); }}>
          <section className="modal auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
            <div className="modal-heading"><div><span className="modal-kicker">SPENDWISE БҮРТГЭЛ</span><h2 id="auth-modal-title">{authMode === "login" ? "Тавтай морил" : "Бүртгэл үүсгэх"}</h2></div><button className="icon-button" onClick={() => setShowAuthModal(false)} aria-label="Хаах"><Icon name="close" /></button></div>
            <form onSubmit={handleAuth}>
              <label className="field-label">Имэйл<input required type="email" autoComplete="email" placeholder="name@example.com" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
              <label className="field-label">Нууц үг<input required type="password" minLength={6} autoComplete={authMode === "login" ? "current-password" : "new-password"} placeholder="Хамгийн багадаа 6 тэмдэгт" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
              {authMessage && <p className={authMessage.startsWith("Бүртгэл үүслээ") ? "auth-message" : "form-error"} role="status">{authMessage}</p>}
              <button className="primary-button modal-submit" type="submit" disabled={busy}>{busy ? "Түр хүлээнэ үү..." : authMode === "login" ? "Нэвтрэх" : "Бүртгүүлэх"}</button>
              <button type="button" className="auth-toggle" onClick={() => { setAuthMode(authMode === "login" ? "signup" : "login"); setAuthMessage(""); }}>
                {authMode === "login" ? "Бүртгэлгүй юу? Бүртгүүлэх" : "Бүртгэлтэй юу? Нэвтрэх"}
              </button>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

function TransactionTable({
  items,
  onDelete,
}: {
  items: Transaction[];
  onDelete: (id: string) => void;
}) {
  if (items.length === 0) {
    return <div className="empty-state"><span className="empty-icon"><Icon name="receipt" size={23} /></span><strong>Гүйлгээ олдсонгүй</strong><span>Шинэ гүйлгээгээ нэмээд эхлээрэй.</span></div>;
  }
  return (
    <div className="table-scroll">
      <table className="transaction-table">
        <thead><tr><th>ГҮЙЛГЭЭ</th><th>АНГИЛАЛ</th><th>ОГНОО</th><th className="amount-cell">ДҮН</th><th aria-label="Үйлдэл" /></tr></thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td><div className="transaction-name"><span className={`transaction-icon ${item.type}`}><Icon name={categoryIcon(item.category)} size={17} /></span><strong>{item.title}</strong></div></td>
              <td><span className="category-tag">{item.category}</span></td>
              <td className="date-cell">{formatDate(item.date)}</td>
              <td className={`amount-cell transaction-amount ${item.type}`}>{item.type === "income" ? "+" : "−"}{formatMoney(item.amount)}</td>
              <td>              <button className="icon-button row-action" title="Гүйлгээ устгах" aria-label={`${item.title} гүйлгээг устгах`} onClick={() => { if (window.confirm(`${item.title} гүйлгээг устгах уу?`)) onDelete(item.id); }}><Icon name="trash" size={16} /></button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
