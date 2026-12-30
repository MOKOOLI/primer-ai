import { connection, NextResponse } from "next/server";

const CAMPAIGN_DURATION_MS = 48 * 60 * 60 * 1000;

export async function GET() {
  await connection();

  const startAt = Date.parse(process.env.CROSS_PROMO_START_AT ?? "");
  const now = Date.now();
  const valid = Number.isFinite(startAt);
  const endAt = valid ? startAt + CAMPAIGN_DURATION_MS : Number.NaN;
  const active = valid && now >= startAt && now < endAt;

  return NextResponse.json(
    {
      active,
      startsInMs: valid && now < startAt ? startAt - now : null,
      remainingMs: active ? endAt - now : null,
    },
    { headers: { "Cache-Control": "no-store, max-age=0, must-revalidate" } },
  );
}
