import { NextResponse } from "next/server";
import { loadTours } from "@/lib/tours";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await loadTours();
    return NextResponse.json(result);
  } catch (err) {
    console.error("loadTours failed:", err);
    return NextResponse.json(
      { error: "Khong doc duoc danh sach tour", tours: [], source: "local", count: 0 },
      { status: 500 }
    );
  }
}
