import { NextResponse } from "next/server";
import { loadTours } from "@/lib/tours";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await loadTours();
    // Danh sách chỉ cần trường cơ bản; chi tiết (giới thiệu, lịch trình, lưu ý)
    // nặng ~3MB nên chỉ tải khi mở popup, qua /api/tours/[stt].
    const tours = result.tours.map(
      ({ code, intro, itinerary, notes, ...basic }) => basic
    );
    return NextResponse.json({ ...result, tours });
  } catch (err) {
    console.error("loadTours failed:", err);
    return NextResponse.json(
      { error: "Khong doc duoc danh sach tour", tours: [], source: "local", count: 0 },
      { status: 500 }
    );
  }
}
