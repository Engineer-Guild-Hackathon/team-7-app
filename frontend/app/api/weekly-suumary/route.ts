import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { weeklySummary, getStartDate } from '@/lib/reports'

export async function GET() {
  console.log(`[API LOG] GET /api/monthly-summary が呼び出されました。`);
  try {
    const db = await getDb();
    const startDate = getStartDate(28); // 過去4週間 (28日分) のデータを取得

    const rows: { date: string, type: string, duration: number }[] = await db.all(`
      SELECT l.date, c.type, l.duration
      FROM usage_log l
      JOIN app_categories c ON l.app_name = c.app_name
      WHERE l.date >= ?
    `, [startDate]);

    return NextResponse.json(weeklySummary(rows));
  } catch (error) {
    console.error('API [monthly-summary] Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}
