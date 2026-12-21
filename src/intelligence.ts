import { money, normalize } from './data';
import type { Investor, Project } from './data';

export type FactorStatus = 'match' | 'partial' | 'mismatch' | 'missing';

export interface MatchFactor {
  key: 'industry' | 'stage' | 'range' | 'region';
  label: string;
  weight: number;
  score: number;
  status: FactorStatus;
  detail: string;
}

export interface MatchResult {
  score: number;
  factors: MatchFactor[];
  missingCount: number;
  knownWeight: number;
  summary: string;
}

const STAGE_ORDER = ['G‘oya', 'Prototip', 'MVP', 'Ilk mijozlar', 'O‘sish'];

function normalizeRegion(value: string): string {
  // The catalog distinguishes the capital from its surrounding region.
  if (normalize(value) === 'toshkent viloyati') return 'toshkent viloyati';
  return normalize(value)
    .replace(/\b(shahri|viloyati|respublikasi)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchStartupInvestor(
  project: Pick<Project, 'category' | 'stage' | 'city' | 'funding' | 'amount' | 'currency'>,
  investor: Pick<Investor, 'sectors' | 'stage' | 'currency' | 'min_amount' | 'max_amount' | 'regions' | 'city'>
): MatchResult {
  const factors: MatchFactor[] = [];

  // 1. Industry compatibility: 35%
  const sectors = Array.isArray(investor.sectors) ? investor.sectors : [];
  if (!project.category || sectors.length === 0) {
    factors.push({
      key: 'industry',
      label: 'Soha mosligi',
      weight: 35,
      score: 0,
      status: 'missing',
      detail: !project.category
        ? 'Loyiha sohasi kiritilmagan.'
        : 'Investor qiziqish sohalari ko‘rsatilmagan.',
    });
  } else if (sectors.includes(project.category)) {
    factors.push({
      key: 'industry',
      label: 'Soha mosligi',
      weight: 35,
      score: 35,
      status: 'match',
      detail: `${project.category} sohasi investor qiziqishlariga to‘liq mos keladi.`,
    });
  } else if (sectors.includes('Boshqa')) {
    factors.push({
      key: 'industry',
      label: 'Soha mosligi',
      weight: 35,
      score: 15,
      status: 'partial',
      detail: `Investor «Boshqa» yo‘nalishlarni ham ko‘rib chiqadi (asosiy: ${sectors.join(', ')}).`,
    });
  } else {
    factors.push({
      key: 'industry',
      label: 'Soha mosligi',
      weight: 35,
      score: 0,
      status: 'mismatch',
      detail: `Investor ${sectors.join(', ')} sohalariga yo‘naltirilgan (loyiha: ${project.category}).`,
    });
  }

  // 2. Startup stage compatibility: 25%
  const pStageIdx = STAGE_ORDER.indexOf(project.stage);
  const iStageIdx = STAGE_ORDER.indexOf(investor.stage);
  if (!project.stage) {
    factors.push({
      key: 'stage',
      label: 'Bosqich mosligi',
      weight: 25,
      score: 0,
      status: 'missing',
      detail: 'Loyihaning rivojlanish bosqichi ko‘rsatilmagan.',
    });
  } else if (!investor.stage) {
    factors.push({
      key: 'stage',
      label: 'Bosqich mosligi',
      weight: 25,
      score: 25,
      status: 'match',
      detail: 'Investor barcha rivojlanish bosqichlarini ko‘rib chiqadi.',
    });
  } else if (investor.stage === project.stage) {
    factors.push({
      key: 'stage',
      label: 'Bosqich mosligi',
      weight: 25,
      score: 25,
      status: 'match',
      detail: `${project.stage} bosqichi investor mezoniga to‘liq mos.`,
    });
  } else if (pStageIdx >= 0 && iStageIdx >= 0 && Math.abs(pStageIdx - iStageIdx) === 1) {
    factors.push({
      key: 'stage',
      label: 'Bosqich mosligi',
      weight: 25,
      score: 13,
      status: 'partial',
      detail: `Bosqich yaqin (${project.stage} ↔ ${investor.stage}).`,
    });
  } else {
    factors.push({
      key: 'stage',
      label: 'Bosqich mosligi',
      weight: 25,
      score: 0,
      status: 'mismatch',
      detail: `Investor ${investor.stage} bosqichini afzal ko‘radi (loyiha: ${project.stage}).`,
    });
  }

  // 3. Investment range compatibility: 25%
  const hasMin = investor.min_amount !== null && investor.min_amount !== undefined;
  const hasMax = investor.max_amount !== null && investor.max_amount !== undefined;
  if (!project.funding) {
    factors.push({
      key: 'range',
      label: 'Investitsiya oralig‘i',
      weight: 25,
      score: 0,
      status: 'missing',
      detail: 'Loyiha hozir investitsiya izlamayapti.',
    });
  } else if (!project.amount || project.amount <= 0) {
    factors.push({
      key: 'range',
      label: 'Investitsiya oralig‘i',
      weight: 25,
      score: 0,
      status: 'missing',
      detail: 'Loyiha uchun maqsadli summa kiritilmagan.',
    });
  } else if (!hasMin && !hasMax) {
    factors.push({
      key: 'range',
      label: 'Investitsiya oralig‘i',
      weight: 25,
      score: 0,
      status: 'missing',
      detail: 'Investor aniq investitsiya diapazonini ko‘rsatmagan (kelishuv asosida).',
    });
  } else if (project.currency !== investor.currency) {
    factors.push({
      key: 'range',
      label: 'Investitsiya oralig‘i',
      weight: 25,
      score: 0,
      status: 'mismatch',
      detail: `Valyuta mos emas (loyiha: ${project.currency}, investor: ${investor.currency}).`,
    });
  } else {
    const low = investor.min_amount ?? 0;
    const high = investor.max_amount ?? Number.POSITIVE_INFINITY;
    const amt = project.amount;
    const rangeLabel =
      hasMin && hasMax
        ? `${money(low, '')}–${money(high, investor.currency)}`
        : hasMin
          ? `${money(low, investor.currency)} dan`
          : `${money(high, investor.currency)} gacha`;

    if (amt >= low && amt <= high) {
      factors.push({
        key: 'range',
        label: 'Investitsiya oralig‘i',
        weight: 25,
        score: 25,
        status: 'match',
        detail: `${money(amt, project.currency)} investor diapazoniga (${rangeLabel}) to‘liq mos.`,
      });
    } else if (amt >= low * 0.65 && (high === Number.POSITIVE_INFINITY || amt <= high * 1.35)) {
      factors.push({
        key: 'range',
        label: 'Investitsiya oralig‘i',
        weight: 25,
        score: 12,
        status: 'partial',
        detail: `${money(amt, project.currency)} investor diapazoniga (${rangeLabel}) yaqin.`,
      });
    } else {
      factors.push({
        key: 'range',
        label: 'Investitsiya oralig‘i',
        weight: 25,
        score: 0,
        status: 'mismatch',
        detail: `${money(amt, project.currency)} investor diapazonidan (${rangeLabel}) tashqarida.`,
      });
    }
  }

  // 4. Regional compatibility: 15%
  const regions = Array.isArray(investor.regions) ? investor.regions : [];
  const pCityNorm = normalizeRegion(project.city || '');
  if (!pCityNorm) {
    factors.push({
      key: 'region',
      label: 'Hududiy moslik',
      weight: 15,
      score: 0,
      status: 'missing',
      detail: 'Loyiha hududi ko‘rsatilmagan.',
    });
  } else if (regions.length === 0) {
    const iCityNorm = normalizeRegion(investor.city || '');
    if (iCityNorm && iCityNorm === pCityNorm) {
      factors.push({
        key: 'region',
        label: 'Hududiy moslik',
        weight: 15,
        score: 12,
        status: 'partial',
        detail: `Investor profilidagi shahar (${investor.city}) mos, maqsadli hududlar ro‘yxati alohida belgilanmagan.`,
      });
    } else {
      factors.push({
        key: 'region',
        label: 'Hududiy moslik',
        weight: 15,
        score: 0,
        status: 'missing',
        detail: 'Investor maqsadli hududlarni kiritmagan.',
      });
    }
  } else if (regions.some((r) => normalizeRegion(r) === pCityNorm || normalize(r) === 'barcha hududlar')) {
    factors.push({
      key: 'region',
      label: 'Hududiy moslik',
      weight: 15,
      score: 15,
      status: 'match',
      detail: `${project.city} hududi investorning maqsadli hududlariga kiradi.`,
    });
  } else {
    factors.push({
      key: 'region',
      label: 'Hududiy moslik',
      weight: 15,
      score: 0,
      status: 'mismatch',
      detail: `Investor ${regions.join(', ')} hududlarini belgilagan (loyiha: ${project.city}).`,
    });
  }

  const score = factors.reduce((sum, f) => sum + f.score, 0);
  const missingCount = factors.filter((f) => f.status === 'missing').length;
  const knownWeight = factors.filter((f) => f.status !== 'missing').reduce((sum, f) => sum + f.weight, 0);

  let summary = 'Moslik past';
  if (knownWeight < 50) summary = 'Ma’lumotlar yetarli emas';
  else if (score >= 80) summary = 'Yuqori moslik';
  else if (score >= 55) summary = 'Yaxshi moslik';
  else if (score >= 30) summary = 'Qisman moslik';

  return { score, factors, missingCount, knownWeight, summary };
}

export interface ReadinessCriterion {
  key: 'problemSolution' | 'mvpPrototype' | 'businessModel' | 'team' | 'market' | 'pitchDeck';
  label: string;
  score: number;
  maxScore: number;
  detail: string;
}

export interface ReadinessRecommendation {
  criterion: string;
  gain: number;
  tip: string;
  stepIndex: number;
}

export interface ReadinessResult {
  score: number;
  level: string;
  criteria: ReadinessCriterion[];
  recommendations: ReadinessRecommendation[];
  disclaimer: string;
}

export const READINESS_DISCLAIMER =
  'Ushbu ball platforma mezonlari asosida loyihaning tayyorlik darajasini ko‘rsatadi va investitsiya jalb qilishni kafolatlamaydi.';

export function evaluateReadiness(
  project: Pick<
    Project,
    'problem' | 'solution' | 'stage' | 'demo' | 'business_model' | 'plan' | 'funding' | 'amount' | 'team' | 'market' | 'asset'
  >
): ReadinessResult {
  const recommendations: ReadinessRecommendation[] = [];

  // 1. Problem & Solution (20 pts)
  const probLen = (project.problem || '').trim().length;
  const solLen = (project.solution || '').trim().length;
  const probScore = probLen >= 120 ? 10 : probLen >= 60 ? 8 : probLen >= 15 ? 5 : 0;
  const solScore = solLen >= 120 ? 10 : solLen >= 60 ? 8 : solLen >= 15 ? 5 : 0;
  const psScore = probScore + solScore;
  if (psScore < 20) {
    recommendations.push({
      criterion: 'Muammo va yechim',
      gain: 20 - psScore,
      tip:
        probScore < 10 || solScore < 10
          ? 'Muammo va yechimni aniq faktlar va kamida 120 belgi bilan batafsil yoritib bering.'
          : 'Muammo va yechim tavsifini boyiting.',
      stepIndex: 1,
    });
  }

  // 2. MVP or Prototype (25 pts)
  const stageBase: Record<string, number> = {
    'G‘oya': 5,
    Prototip: 14,
    MVP: 20,
    'Ilk mijozlar': 23,
    'O‘sish': 25,
  };
  const baseStagePts = STAGE_ORDER.includes(project.stage) ? stageBase[project.stage] : 0;
  let hasValidDemo = false;
  if (project.demo) {
    try {
      const u = new URL(project.demo);
      hasValidDemo = u.protocol === 'https:' && Boolean(u.hostname) && !u.username && !u.password;
    } catch {
      hasValidDemo = false;
    }
  }
  const mvpScore = Math.min(25, baseStagePts + (hasValidDemo ? 5 : 0));
  if (mvpScore < 25) {
    const missingStage = !STAGE_ORDER.includes(project.stage);
    const tip = missingStage
      ? 'Loyihaning rivojlanish bosqichini (G‘oya, Prototip, MVP…) belgilang.'
      : !hasValidDemo
        ? 'Ishlaydigan prototip yoki MVP uchun HTTPS demo havolasini biriktiring.'
        : 'Prototipdan MVP va ilk mijozlar bosqichiga o‘tish natijalarini yangilang.';
    recommendations.push({
      criterion: 'MVP yoki prototip',
      gain: 25 - mvpScore,
      tip,
      stepIndex: missingStage || hasValidDemo ? 0 : 3,
    });
  }

  // 3. Business Model (15 pts)
  const bmText = (project.business_model || '').trim();
  const planText = (project.plan || '').trim();
  const combinedBizLen = Math.max(bmText.length, planText.length) + Math.min(bmText.length, planText.length) * 0.5;
  const bizNarrative = combinedBizLen >= 100 ? 10 : combinedBizLen >= 40 ? 6 : combinedBizLen >= 12 ? 3 : 0;
  const fundingClarity = project.funding ? (project.amount && project.amount > 0 ? 5 : 0) : bizNarrative ? 3 : 0;
  const bmScore = Math.min(15, bizNarrative + fundingClarity);
  if (bmScore < 15) {
    recommendations.push({
      criterion: 'Biznes model',
      gain: 15 - bmScore,
      tip:
        bizNarrative < 10
          ? 'Daromad manbalari, narxlash va mablag‘dan foydalanish rejasini batafsil yozing.'
          : 'Investitsiya maqsadi va summasini aniq belgilang.',
      stepIndex: 2,
    });
  }

  // 4. Team (15 pts)
  const teamText = (project.team || '').trim();
  const memberSeparators = (teamText.match(/[,;\n—-]/g) || []).length;
  let teamScore = 0;
  if (teamText.length >= 80 || (teamText.length >= 35 && memberSeparators >= 2)) teamScore = 15;
  else if (teamText.length >= 30 || (teamText.length >= 15 && memberSeparators >= 1)) teamScore = 11;
  else if (teamText.length >= 3) teamScore = 7;
  if (teamScore < 15) {
    recommendations.push({
      criterion: 'Jamoa',
      gain: 15 - teamScore,
      tip: 'Jamoa a’zolari, ularning rollari va tajribasini kengroq ko‘rsating.',
      stepIndex: 2,
    });
  }

  // 5. Market Analysis (10 pts)
  const marketText = (project.market || '').trim();
  const marketScore = marketText.length >= 80 ? 10 : marketText.length >= 20 ? 5 : 0;
  if (marketScore < 10) {
    recommendations.push({
      criterion: 'Bozor tahlili',
      gain: 10 - marketScore,
      tip: 'Maqsadli bozor hajmi, raqobatchilar va dastlabki natijalarni qo‘shing.',
      stepIndex: 1,
    });
  }

  // 6. Pitch Deck (15 pts)
  const hasDeck = Boolean(project.asset);
  const deckScore = hasDeck ? 15 : 0;
  if (deckScore < 15) {
    recommendations.push({
      criterion: 'Pitch deck',
      gain: 15,
      tip: 'Taqdimot (Pitch deck PDF) faylini yuklang.',
      stepIndex: 3,
    });
  }

  const criteria: ReadinessCriterion[] = [
    {
      key: 'problemSolution',
      label: 'Muammo va yechim',
      score: psScore,
      maxScore: 20,
      detail: `${psScore}/20 · Muammo (${probScore}/10) va yechim (${solScore}/10)`,
    },
    {
      key: 'mvpPrototype',
      label: 'MVP yoki prototip',
      score: mvpScore,
      maxScore: 25,
      detail: `${mvpScore}/25 · Bosqich (${project.stage || 'ko‘rsatilmagan'})${hasValidDemo ? ' + Demo' : ''}`,
    },
    {
      key: 'businessModel',
      label: 'Biznes model',
      score: bmScore,
      maxScore: 15,
      detail: `${bmScore}/15 · Monetizatsiya va moliyaviy reja`,
    },
    {
      key: 'team',
      label: 'Jamoa',
      score: teamScore,
      maxScore: 15,
      detail: `${teamScore}/15 · Tarkib va rollar tavsifi`,
    },
    {
      key: 'market',
      label: 'Bozor tahlili',
      score: marketScore,
      maxScore: 10,
      detail: `${marketScore}/10 · Bozor va raqobat tahlili`,
    },
    {
      key: 'pitchDeck',
      label: 'Pitch deck',
      score: deckScore,
      maxScore: 15,
      detail: hasDeck ? '15/15 · PDF taqdimot biriktirilgan' : '0/15 · PDF taqdimot yuklanmagan',
    },
  ];

  const score = criteria.reduce((sum, c) => sum + c.score, 0);
  let level = 'Boshlang‘ich';
  if (score >= 85) level = 'Investorlar bilan muloqotga tayyor';
  else if (score >= 65) level = 'Yaxshi rivojlangan';
  else if (score >= 40) level = 'Shakllanmoqda';

  recommendations.sort((a, b) => b.gain - a.gain);

  return {
    score,
    level,
    criteria,
    recommendations,
    disclaimer: READINESS_DISCLAIMER,
  };
}
