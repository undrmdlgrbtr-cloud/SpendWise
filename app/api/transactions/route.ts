import { NextResponse, type NextRequest } from "next/server";
import { createAuthenticatedSupabaseClient } from "@/lib/supabase/server";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function getClient(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  const accessToken = authorization?.match(/^Bearer (.+)$/i)?.[1];

  if (!accessToken) {
    return { error: NextResponse.json({ error: "Нэвтэрнэ үү." }, { status: 401 }) };
  }

  const client = createAuthenticatedSupabaseClient(accessToken);
  if (!client) {
    return {
      error: NextResponse.json(
        { error: "Supabase тохиргоо олдсонгүй." },
        { status: 503 },
      ),
    };
  }

  return { client };
}

export async function GET(request: NextRequest) {
  const result = getClient(request);
  if ("error" in result) return result.error;

  const { data, error } = await result.client
    .from("transactions")
    .select("id, title, category, amount, type, date")
    .order("date", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ transactions: data });
}

export async function POST(request: NextRequest) {
  const result = getClient(request);
  if ("error" in result) return result.error;

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Хүсэлтийн өгөгдөл буруу байна." },
      { status: 400 },
    );
  }
  if (!isRecord(payload)) {
    return NextResponse.json(
      { error: "Хүсэлтийн өгөгдөл буруу байна." },
      { status: 400 },
    );
  }

  const { title, category, amount, type, date } = payload;
  if (
    typeof title !== "string" ||
    !title.trim() ||
    title.length > 100 ||
    typeof category !== "string" ||
    !category.trim() ||
    category.length > 60 ||
    typeof amount !== "number" ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    (type !== "expense" && type !== "income") ||
    !isValidDate(date)
  ) {
    return NextResponse.json(
      { error: "Гүйлгээний мэдээлэл буруу байна." },
      { status: 400 },
    );
  }

  const transactionCategory = type === "income" ? "Орлого" : category;
  const { data, error } = await result.client
    .from("transactions")
    .insert({
      title: title.trim(),
      category: transactionCategory.trim(),
      amount,
      type,
      date,
    })
    .select("id, title, category, amount, type, date")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ transaction: data }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const result = getClient(request);
  if ("error" in result) return result.error;

  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Гүйлгээний ID шаардлагатай." }, { status: 400 });
  }

  const { error } = await result.client.from("transactions").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
