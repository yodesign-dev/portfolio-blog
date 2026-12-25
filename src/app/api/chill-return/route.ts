import {NextRequest, NextResponse} from "next/server";
import {COHORT_BROWSERS, COHORT_EVENTS, COHORT_SOURCES, COHORT_TYPE, cohortId, isOpenWeek} from "@/components/chill/cohort-shared";
import {overLimit, redis} from "@/lib/chillChat";
import {hashIp} from "@/lib/guard";
import {writeClient} from "@/sanity/lib/writeClient";

// Đếm khách quay lại /chill (src/components/chill/cohort.ts).
//
// POST {week, events, src, br} → cộng 1 vào từng mốc của tuần đó. Trả {counted}.
//   400 = tuần / mốc không hợp lệ (máy khách khỏi gửi lại) · 429, 500 = lần ghé sau gửi lại.
//
// Lưu ở Sanity, mỗi tuần 1 tài liệu `chillCohort.<thứ Hai>`. _id có dấu chấm nên không đọc được khi
// chưa đăng nhập — xem ở Studio → "Khách quay lại". Không lưu gì về từng khách; mã băm IP chỉ nằm
// trong Redis 1 giờ để chặn gửi bừa. Máy dev chạy thử (dryRun), không ghi vào số thật.

const RATE = {count: 40, seconds: 3600};
const BOT_RE = /bot|crawl|spider|slurp|lighthouse|headless|preview/i;

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as {week?: unknown; events?: unknown; src?: unknown; br?: unknown} | null;
  const week = body?.week;
  const events = COHORT_EVENTS.filter((e) => Array.isArray(body?.events) && body.events.includes(e));
  const src = COHORT_SOURCES.find((s) => s === body?.src);
  const br = COHORT_BROWSERS.find((b) => b === body?.br);
  if (!isOpenWeek(week) || !events.length || !src || !br) return NextResponse.json({counted: false}, {status: 400});
  if (BOT_RE.test(request.headers.get("user-agent") ?? "")) return NextResponse.json({counted: false});

  const dev = process.env.NODE_ENV === "development";
  if (!dev && (await overLimit(redis(), `chill:return:rl:${hashIp(request, "return")}`, RATE.count, RATE.seconds))) {
    return NextResponse.json({counted: false}, {status: 429});
  }

  const paths = events.flatMap((e) => (e === "new" || e === "back7" ? [e, `src.${src}.${e}`, `br.${br}.${e}`] : [e]));
  const id = cohortId(week);
  try {
    const docs = await writeClient
      .transaction()
      .createIfNotExists({_id: id, _type: COHORT_TYPE, week})
      .patch(id, (p) =>
        p
          .setIfMissing({src: {}, br: {}})
          .setIfMissing({[`src.${src}`]: {}, [`br.${br}`]: {}})
          .setIfMissing(Object.fromEntries(paths.map((path) => [path, 0])))
          .inc(Object.fromEntries(paths.map((path) => [path, 1]))),
      )
      .commit({dryRun: dev, visibility: "async", returnDocuments: true, autoGenerateArrayKeys: false});
    if (dev) console.log("chill-return (dry run)", JSON.stringify(docs));
    return NextResponse.json({counted: true});
  } catch (error) {
    console.error("chill-return error:", error);
    return NextResponse.json({counted: false}, {status: 500});
  }
}
