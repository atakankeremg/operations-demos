import type { Project } from './types'

export type TurkeyMapPosition = { left: number; top: number }

// Positions are projected against the native 1024 × 500 coordinate system of
// turkey-provinces.svg. Keeping one source of truth prevents dashboard and
// field-operation pins from drifting at different viewport sizes.
export const turkeyCityPositions: Record<string, TurkeyMapPosition> = {
  İstanbul: { left: 18.17, top: 22.2 },
  Kocaeli: { left: 23.11, top: 25.62 },
  Bursa: { left: 18.59, top: 33.67 },
  İzmir: { left: 8.73, top: 58.65 },
  Ankara: { left: 38.11, top: 37.36 },
  Antalya: { left: 27.08, top: 80.18 },
  Adana: { left: 50.76, top: 78.73 },
  Gaziantep: { left: 61.36, top: 77.79 },
  Samsun: { left: 55.94, top: 18.27 },
  Trabzon: { left: 73.35, top: 22.27 },
  Erzurum: { left: 81.32, top: 37.77 },
  Diyarbakır: { left: 75.99, top: 65.83 },
  Van: { left: 92.14, top: 57.55 }
}

export function projectMapPosition(project: Project): TurkeyMapPosition {
  const cityPosition = turkeyCityPositions[project.city]
  if (cityPosition) return cityPosition

  return {
    left: Math.min(96, Math.max(4, (project.coordinates.x / 520) * 100)),
    top: Math.min(94, Math.max(6, (project.coordinates.y / 270) * 100))
  }
}
