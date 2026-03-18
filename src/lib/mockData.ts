import type { CaptionWithScore } from './captions'
import type { DayRow } from './db'

type MockArchiveRow = {
  id: string
  day_key: string
  version: string
  seed: string
  winnerText: string
  winnerAuthor: string
  winnerScore: number
  chaosAvg: number
}

type MockDayDetail = {
  day: DayRow
  avg: number
  captions: CaptionWithScore[]
}

export const mockArchiveRows: MockArchiveRow[] = [
  {
    id: 'm1',
    day_key: '2026-03-06',
    version: 'v2026.03.06',
    seed: '“_____ gündeme düştü.”',
    winnerText: 'Update geldi ama changelog yine kayıp.',
    winnerAuthor: 'patchmaster',
    winnerScore: 214,
    chaosAvg: 74,
  },
  {
    id: 'm2',
    day_key: '2026-03-05',
    version: 'v2026.03.05',
    seed: '“Bugün herkes _____ konuşuyor.”',
    winnerText: 'Ekonomi patch’i yüklenmedi, cache temizleyin.',
    winnerAuthor: 'nightshift',
    winnerScore: 187,
    chaosAvg: 69,
  },
  {
    id: 'm3',
    day_key: '2026-03-04',
    version: 'v2026.03.04',
    seed: '“_____ için hotfix bekleniyor.”',
    winnerText: 'Toplantı başladı, internet event’e girdi.',
    winnerAuthor: 'deployci',
    winnerScore: 162,
    chaosAvg: 63,
  },
]

export function getMockDayDetail(dayKey: string): MockDayDetail | null {
  const row = mockArchiveRows.find((r) => r.day_key === dayKey)
  if (!row) return null

  return {
    day: {
      id: row.id,
      day_key: row.day_key,
      version: row.version,
      seed_prompt: row.seed,
    },
    avg: row.chaosAvg,
    captions: [
      {
        id: `${row.id}-c1`,
        text: row.winnerText,
        score: row.winnerScore,
        createdAt: Date.now() - 2 * 60 * 60 * 1000,
      },
      {
        id: `${row.id}-c2`,
        text: 'Bug fix değil, karakter gelişimi.',
        score: Math.max(0, row.winnerScore - 37),
        createdAt: Date.now() - 3 * 60 * 60 * 1000,
      },
      {
        id: `${row.id}-c3`,
        text: 'Sistem stabil, kullanıcılar değil.',
        score: Math.max(0, row.winnerScore - 58),
        createdAt: Date.now() - 4 * 60 * 60 * 1000,
      },
    ],
  }
}
