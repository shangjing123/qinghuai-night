import { CASE_ID } from "@/lib/night-script";
export function GET() {
  return Response.json({
    dungeons: [{ id: CASE_ID, title: "青槐中学", subtitle: "第六张学生证", source: "fixed" }],
    canGenerate: false,
  });
}
