import { NextResponse } from "next/server";
import { loadTours } from "@/lib/tours";

export const dynamic = "force-dynamic";

/** Chi tiết 1 tour (mã tour, giới thiệu, lịch trình từng ngày, lưu ý) — chỉ tải khi mở popup. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ stt: string }> }
) {
  const { stt } = await params;
  const num = Number(stt);
  if (!Number.isInteger(num)) {
    return NextResponse.json({ error: "stt khong hop le" }, { status: 400 });
  }
  try {
    const result = await loadTours();
    const tour = result.tours.find((t) => t.stt === num);
    if (!tour) {
      return NextResponse.json({ error: "Khong tim thay tour" }, { status: 404 });
    }
    return NextResponse.json({ tour });
  } catch (err) {
    console.error("loadTour detail failed:", err);
    return NextResponse.json(
      { error: "Khong doc duoc chi tiet tour" },
      { status: 500 }
    );
  }
}
