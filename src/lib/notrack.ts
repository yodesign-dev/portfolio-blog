// Máy của Bin (soi / test trên prod): mở 1 lần với ?notrack=1 là không bị đếm nữa, ?notrack=0 để đếm lại.
// Dùng chung cho Vercel Analytics (SiteAnalytics) và bộ đếm khách quay lại (chill/cohort.ts)
const NOTRACK_KEY = 'site:notrack'

export function notTracked() {
  try {
    const flag = new URLSearchParams(window.location.search).get('notrack')
    if (flag === '1') localStorage.setItem(NOTRACK_KEY, '1')
    if (flag === '0') localStorage.removeItem(NOTRACK_KEY)
    return localStorage.getItem(NOTRACK_KEY) === '1'
  } catch {
    // Không đọc được localStorage (chế độ riêng tư…) → cứ đếm như khách thường
    return false
  }
}
