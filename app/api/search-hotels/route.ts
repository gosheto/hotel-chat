import { parseUserQueryAI } from "@/app/lib/parseUserQueryAI";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
function normalizeBigInt(obj: any) {
  return JSON.parse(
    JSON.stringify(obj, (_, value) =>
      typeof value === "bigint" ? value.toString() : value
    )
  );
}
export async function POST(req: Request) {
  try {
    const query = await req.json();
console.log(query);
    // 1. Парсваме с AI
    const { city, check_in, check_out, adults, children } =
      await parseUserQueryAI(query);

    console.log("AI Parsed:", {
      city,
      check_in,
      check_out,
      adults,
      children,
    });

    // 2. Търсим хотели по локация
    const vendors = await prisma.$queryRaw<any[]>`
      SELECT tt.term_id, t.name, t.slug, tt.term_taxonomy_id
      FROM wp_term_taxonomy tt
      JOIN wp_terms t ON t.term_id = tt.term_id
      WHERE tt.taxonomy = 'shop_vendor'
        AND t.name LIKE ${"%" + city + "%"}
    `;

    return Response.json({ vendors: normalizeBigInt(vendors) });
  } catch (error) {
    console.error(error);
    return new Response("Server error", { status: 500 });
  }
}
