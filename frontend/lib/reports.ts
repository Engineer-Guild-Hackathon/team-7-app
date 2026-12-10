/**
 * タイムゾーンを考慮した過去N日間の日付リストを 'YYYY-MM-DD' 形式で生成します。
 * @param days 遡る日数
 * @returns {string[]} 日付文字列の配列
 */
export function getLastNDates(days: number): string[] {
  const dates: string[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    dates.push(`${year}-${month}-${day}`);
  }
  return dates.reverse(); // 古い日付から順に並べる
}

/**
 * タイムゾーンを考慮した過去N日間の開始日を 'YYYY-MM-DD' 形式で取得します。
 * @param daysAgo 遡る日数
 * @returns {string} 'YYYY-MM-DD'形式の日付文字列
 */
export function getStartDate(daysAgo: number): string {
  const date = new Date();
  date.setDate(date.getDate() - (daysAgo - 1)); // N日前なのでN-1を引く
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * 特定の日付が、今日から見て第何週目に当たるかを計算します (今週が第4週)。
 * @param dateStr 'YYYY-MM-DD'形式の日付
 * @returns {number} 週番号 (1-4)
 */
function getWeekNumber(dateStr: string): number {
  const today = new Date();
  const targetDate = new Date(dateStr + 'T00:00:00');
  const diffTime = today.getTime() - targetDate.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 7) return 4;   // 今週
  if (diffDays < 14) return 3;  // 先週
  if (diffDays < 21) return 2;  // 2週間前
  if (diffDays < 28) return 1;  // 3週間前
  return 0; // 範囲外
}

export interface ReportRow {
  date: string
  type: string
  duration: number
}

export function dailySummary(rows: ReportRow[], last7Days: string[]) {
  // 曜日を取得するためのヘルパー
  const dayOfWeek = ['日', '月', '火', '水', '木', '金', '土'];

  // 過去7日間分のデータを整形
  const weeklyData = last7Days.map(dateStr => {
    const dateObj = new Date(dateStr + 'T00:00:00'); // タイムゾーンのズレを防ぐためT00:00:00を付与
    const name = dayOfWeek[dateObj.getDay()];

    const dailyLogs = rows.filter(r => r.date === dateStr);

    const studyTime = dailyLogs
      .filter(log => log.type === 'study')
      .reduce((sum, log) => sum + log.duration, 0);

    const nonStudyTime = dailyLogs
      .filter(log => log.type !== 'study')
      .reduce((sum, log) => sum + log.duration, 0);

    return {
      name: name,
      // 時間（秒）を時間（hour）に変換し、小数点以下2桁に丸める
      study: parseFloat((studyTime / 3600).toFixed(2)),
      nonStudy: parseFloat((nonStudyTime / 3600).toFixed(2)),
    };
  });

  return weeklyData
}

export function weeklySummary(rows: ReportRow[]) {
  // 週ごとのデータを集計するオブジェクト
  const weeklyTotals: { [key: number]: { study: number, nonStudy: number } } = {
    1: { study: 0, nonStudy: 0 },
    2: { study: 0, nonStudy: 0 },
    3: { study: 0, nonStudy: 0 },
    4: { study: 0, nonStudy: 0 },
  };

  // 日ごとの勉強時間を集計
  const dailyStudyTimes: { [date: string]: number } = {};

  rows.forEach(row => {
    const week = getWeekNumber(row.date);
    if (week > 0) {
      if (row.type === 'study') {
        weeklyTotals[week].study += row.duration;
        dailyStudyTimes[row.date] = (dailyStudyTimes[row.date] || 0) + row.duration;
      } else {
        weeklyTotals[week].nonStudy += row.duration;
      }
    }
  });

  // グラフ用のデータに変換
  const chartData = Object.entries(weeklyTotals).map(([week, times]) => ({
    week: `第${week}週`,
    study: parseFloat((times.study / 3600).toFixed(2)),
    nonStudy: parseFloat((times.nonStudy / 3600).toFixed(2)),
  }));

  // サマリーデータを計算
  const totalStudyTimeSeconds = Object.values(weeklyTotals).reduce((sum, week) => sum + week.study, 0);
  const totalTimeSeconds = Object.values(weeklyTotals).reduce((sum, week) => sum + week.study + week.nonStudy, 0);
  const studyDays = Object.keys(dailyStudyTimes).length;

  const summary = {
    totalStudyHours: parseFloat((totalStudyTimeSeconds / 3600).toFixed(1)),
    averageStudyHours: studyDays > 0 ? parseFloat((totalStudyTimeSeconds / studyDays / 3600).toFixed(1)) : 0,
    longestStudyHours: studyDays > 0 ? parseFloat((Math.max(...Object.values(dailyStudyTimes)) / 3600).toFixed(1)) : 0,
    studyPercentage: totalTimeSeconds > 0 ? Math.round((totalStudyTimeSeconds / totalTimeSeconds) * 100) : 0,
  };

  // AI改善提案 (簡易版)
  const suggestions = [];
  if (summary.studyPercentage < 50) {
      suggestions.push({
          title: "集中力を高めましょう",
          description: `月間の勉強時間の割合は${summary.studyPercentage}%でした。休憩時間のアプリを見直して、学習効率を上げる工夫をしてみましょう。`
      });
  } else {
      suggestions.push({
          title: "継続的な成長",
          description: "素晴らしいペースで学習ができています！この調子で目標達成を目指しましょう。"
      });
  }
   if (chartData[3].study > chartData[2].study) {
      suggestions.push({
          title: "良い傾向です",
          description: "先週と比較して今週の勉強時間が増えています。学習習慣が身についていますね！"
      });
  }


  return { chartData, summary, suggestions }
}
