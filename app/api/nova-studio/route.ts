export const dynamic = "force-dynamic";

export function GET() {
  return new Response(null, {
    status: 307,
    headers: {
      Location: "/#/private-room",
      "Cache-Control": "private, no-store",
    },
  });
}
