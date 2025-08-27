/* eslint-disable @typescript-eslint/no-explicit-any */
// app/api/debug-data/route.ts
import { PrismaClient } from "@prisma/client";
import { NextRequest } from "next/server";

// Fix BigInt serialization
(BigInt.prototype as any).toJSON = function() {
  return this.toString();
};

const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error'],
});

export async function GET(req: NextRequest) {
  try {
    console.log('=== Database Debug ===');

    // 1. Провери общ брой записи
    const totalPosts = await prisma.post.count();
    console.log(`Total posts: ${totalPosts}`);

    // 2. Провери post_type разпределението
    const postTypes = await prisma.$queryRaw`
      SELECT post_type, COUNT(*) as count 
      FROM wp_posts 
      GROUP BY post_type
    ` as Array<{ post_type: string; count: number }>;
    
    console.log('Post types:', postTypes);

    // 3. Провери post_status разпределението
    const postStatuses = await prisma.$queryRaw`
      SELECT post_status, COUNT(*) as count 
      FROM wp_posts 
      GROUP BY post_status
    ` as Array<{ post_status: string; count: number }>;
    
    console.log('Post statuses:', postStatuses);

    // 4. Провери конкретни products
    const sampleProducts = await prisma.$queryRaw`
      SELECT ID, post_title, post_type, post_status, post_name
      FROM wp_posts 
      WHERE post_type = 'product'
      LIMIT 10
    ` as Array<{
      ID: bigint;
      post_title: string;
      post_type: string;
      post_status: string;
      post_name: string;
    }>;
    
    console.log('Sample products:', sampleProducts);

    // 5. Провери термини/таксономии
    const taxonomies = await prisma.$queryRaw`
      SELECT taxonomy, COUNT(*) as count
      FROM wp_term_taxonomy
      GROUP BY taxonomy
    ` as Array<{ taxonomy: string; count: number }>;
    
    console.log('Available taxonomies:', taxonomies);

    return Response.json({
      success: true,
      data: {
        totalPosts,
        postTypes,
        postStatuses,
        sampleProducts,
        taxonomies
      }
    });

  } catch (error) {
    console.error('Debug Error:', error);
    return Response.json(
      { 
        error: 'Debug failed',
        message: error instanceof Error ? error.message : 'Unknown error'
      }, 
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}