import { safeJSON } from './../../../node_modules/openai/src/internal/utils/values';
/* eslint-disable @typescript-eslint/no-explicit-any */
// app/api/chat/route.ts
import { PrismaClient } from "@prisma/client";
import { NextRequest } from "next/server";

// Fix BigInt serialization
(BigInt.prototype as any).toJSON = function() {
  return this.toString();
};

const prisma = new PrismaClient({
  log: [
    {
      emit: 'stdout',
      level: 'query',
    },
    {
      emit: 'stdout',
      level: 'error',
    },
    {
      emit: 'stdout',
      level: 'info',
    },
    {
      emit: 'stdout',
      level: 'warn',
    },
  ],
});

type OfferResult = {
  title: string;
  location: string;
  validFrom: string;
  validTo: string;
  variations: string[];
  link: string;
  image: string | null;
};

export async function POST(req: NextRequest) {
  try {
    console.log('=== API Chat Route Called ===');
    
    const body = await req.json();
    console.log('Request body:', body);
    const { location, checkIn, checkOut, adults, children } = body;

    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);
    const totalGuests = adults + (children?.length || 0);

    console.log('Dates:', { checkInDate, checkOutDate, totalGuests });

    // 1. Намираме оферти (products) за дадена локация
    console.log('Searching for offers...');
    
   const offers = await prisma.post.findMany({
  where: {
    post_type: "product",
    post_status: "publish",
    OR: [
      {
        postmeta: {
          some: {
            meta_value: { contains: location },
          },
        },
      },
      {
        termRels: {
          some: {
            taxonomy: {
              taxonomy: "shop_vendor",
              term: {
                name: { contains: location },
              },
            },
          },
        },
      },
    ],
  },
  include: {
    postmeta: true,
  },
  // take: 10,
});


    console.log(`Found ${offers.length} offers`);

    const results: OfferResult[] = [];

    for (const offer of offers) {
      try {
        console.log(`Processing offer: ${offer.post_title}`);
        
        const offerMeta = Object.fromEntries(
          offer.postmeta.map((m: { meta_key: any; meta_value: any; }) => [m.meta_key ?? "", m.meta_value ?? ""])
        );

        console.log('Offer meta keys:', Object.keys(offerMeta));

        // Валидност - опростена версия
        const validFrom = offerMeta["validfrom"] || offerMeta["_sale_price_dates_from"];
        const validTo = offerMeta["validto"] || offerMeta["_sale_price_dates_to"];
        console.log(validFrom);
        let validFromDate: Date | null = null;
        let validToDate: Date | null = null;
        
        if (validFrom) {
          try {
            validFromDate = new Date(validFrom);
            //validFromDate = new Date(Number(validFrom) * 1000);
          } catch (e) {
            console.warn('Invalid validFrom date:', validFrom);
          }
        }
        
        if (validTo) {
          try {
            validToDate = new Date(validTo);
            //validToDate = new Date(Number(validTo) * 1000);
          } catch (e) {
            console.warn('Invalid validTo date:', validTo);
          }
        }

        const isWithinDates =
          (!validFromDate || checkInDate >= validFromDate) &&
          (!validToDate || checkOutDate <= validToDate);

        console.log('Date validation:', { validFromDate, validToDate, isWithinDates });

        if (!isWithinDates) {
          console.log('Offer skipped - outside date range');
          //continue;
        }

        // 📸 Намираме снимката (thumbnail)
        let imageUrl: string | null = null;
        if (offerMeta["_thumbnail_id"]) {
          try {
            const thumbnailId = parseInt(offerMeta["_thumbnail_id"] as string);
            console.log('Looking for thumbnail ID:', thumbnailId);
            
            const attachment = await prisma.post.findUnique({
              where: { ID: BigInt(thumbnailId) },
            });
            
            if (attachment?.guid) {
              // WordPress обикновено пази URL-а в guid или в postmeta
              imageUrl = `${attachment.guid}`;
            }
          } catch (imgError) {
            console.warn('Error fetching image:', imgError);
          }
        }

        // 📍 Локация - проверяваме различни meta keys
        const hotelLocation = offerMeta["location"] || 
                             offerMeta["_location"] || 
                             offerMeta["hotel_location"] ||
                             "Неизвестна локация";

        // 2. Вариации - опростена версия без сложни queries
        console.log('Looking for variations...');
        
        const variations = await prisma.post.findMany({
          where: {
            post_type: "product_variation",
            post_parent: offer.ID,
          },
          include: {
            postmeta: true,
          },
          take: 5, // Ограничаваме за тест
        });

        console.log(`Found ${variations.length} variations for offer ${offer.post_title}`);

        const variationsFormatted: string[] = [];

        for (const variation of variations) {
          const vMeta = Object.fromEntries(
            variation.postmeta.map((m: { meta_key: any; meta_value: any; }) => [m.meta_key ?? "", m.meta_value ?? ""])
          );

          const price =
            vMeta["_sale_price"] && vMeta["_sale_price"] !== "0"
              ? vMeta["_sale_price"]
              : vMeta["_regular_price"];

          const capacity = parseInt(vMeta["attribute_pa_person"] || "0", 10);
          
          // Временно не филтрираме по capacity за да видим всички резултати
          // if (capacity < totalGuests) continue;

          const roomType = vMeta["attribute_pa_room"] || vMeta["pa_room"] || "Стая";
          const diner = vMeta["attribute_pa_diner"] || vMeta["pa_diner"] || "без изхранване";

          if(diner != "_divider")
          variationsFormatted.push(
            `- ${roomType} със ${diner}: ${price ?? "N/A"} лв/вечер (за ${capacity || "?"} души)`
          );
        }

        // Добавяме офертата дори и без вариации за тест
        if (variationsFormatted.length > 0 || true) { // true за тест
          results.push({
            title: offer.post_title || "Без заглавие",
            location: hotelLocation,
            validFrom: validFromDate?.toLocaleDateString("bg-BG") ?? "?",
            validTo: validToDate?.toLocaleDateString("bg-BG") ?? "?",
            variations: variationsFormatted.length > 0 ? variationsFormatted : ["Няма налични вариации"],
            link: `/product/${offer.post_name}`,
            image: imageUrl,
          });
        }

        console.log(`Added offer: ${offer.post_title}`);

      } catch (offerError) {
        console.error('Error processing offer:', offerError);
        continue;
      }
    }

    console.log(`=== Returning ${results.length} results ===`);
    console.log('Results preview:', results.map(r => ({ title: r.title, variations: r.variations.length })));

    return Response.json({ results });

  } catch (error) {
    console.error('=== API ERROR ===');
    console.error('Error type:', error?.constructor?.name);
    console.error('Error message:', error instanceof Error ? error.message : error);
    console.error('Error stack:', error instanceof Error ? error.stack : 'No stack');
    
    return Response.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error',
        type: error?.constructor?.name || 'Unknown'
      }, 
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}