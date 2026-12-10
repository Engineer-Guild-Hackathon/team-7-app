import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { dailySummary, getLastNDates } from '@/lib/reports'

export async function GET() {
  console.log(`[API LOG] GET /api/weekly-summary が呼び出されました。`);
  try {
    const db = await getDb();
    const last7Days = getLastNDates(7);
    const firstDay = last7Days[0];

    // 過去7日間のログを全て取得
    const rows: { date: string; type: string; duration: number }[] = await db.all(`
      SELECT
        l.date,
        c.type,
        SUM(l.duration) as duration
      FROM
        usage_log l
      JOIN
        app_categories c ON l.app_name = c.app_name
      WHERE
        l.date >= ?
      GROUP BY
        l.date, c.type
    `, [firstDay]);

    return NextResponse.json(dailySummary(rows, last7Days));
  } catch (error) {
    console.error('API [weekly-summary] Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}
