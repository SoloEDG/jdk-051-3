import { cellAt, keyOf } from '../../../shared/geometry';
import type { Expedition, Point, WallJoint, WallShot } from '../../../shared/types';
import { markTarget, paintShown } from '../../coast';
import { segmentSpec, WALL_SEGMENTS } from '../model/wall';

/**
 * 单张底片按快门时的读数：干段只有真缝；湿段因水膜宽出一格，
 * 会把段尾外侧那格滩沙误读成缝。
 */
export function readFilm(shot: WallShot): Point[] {
  const spec = segmentSpec(shot.segment);
  if (!spec) return [];
  return shot.wetness === 'wet' ? [...spec.joints, spec.inflated] : [...spec.joints];
}

/** 所有湿段底片里被水膜误读成缝的格子（真值是滩沙，即沙坎）。 */
export function wetBiasCells(doc: Expedition): Point[] {
  return doc.wallShots
    .filter(shot => shot.wetness === 'wet')
    .map(shot => segmentSpec(shot.segment)?.inflated)
    .filter((point): point is Point => Boolean(point));
}

/** 某个候选点是不是湿膜虚增出来的沙坎缝。 */
export function isWetBiasPoint(doc: Expedition, point: Point): boolean {
  return wetBiasCells(doc).some(cell => cell.x === point.x && cell.y === point.y);
}

/**
 * 三段拼接后的校正缝图：每张底片先按干湿标准归一化（湿段剔掉水膜那格），
 * 再按段号从西到东接成一张。每个缝点保留完整来源。
 */
export function stitchWall(doc: Expedition): WallJoint[] {
  const shots = [...doc.wallShots].sort((a, b) => a.segment - b.segment);
  const joints: WallJoint[] = [];
  for (const shot of shots) {
    const spec = segmentSpec(shot.segment);
    if (!spec) continue;
    for (const joint of spec.joints) {
      joints.push({
        x: joint.x,
        y: joint.y,
        segment: shot.segment,
        tick: shot.tick,
        height: shot.height,
        wetness: shot.wetness,
      });
    }
  }
  return joints;
}

export function allSegmentsShot(doc: Expedition): boolean {
  return WALL_SEGMENTS.every(segment => doc.wallShots.some(shot => shot.segment === segment.id));
}

/**
 * 把缝图落到地图：校正后的真缝格改画为砌体（淤泥/滩沙覆盖的两格就此改图），
 * 湿膜虚增的沙坎格一律不动。
 */
export function applySeamMap(doc: Expedition, joints: WallJoint[]): Expedition {
  let next = doc;
  for (const joint of joints) {
    next = paintShown(next, joint.x, joint.y, 'masonry');
  }
  return next;
}

/**
 * 从缝图推出下一处勘探点，并做沙坎拦截：
 * 落在湿膜虚增格、或真值是滩沙的候选都拒绝，改指到校正砌体上的安全点。
 */
export function resolveSurveyTarget(
  doc: Expedition,
  candidate: Point,
): { target: Point; diverted: boolean; reason: string } {
  const cell = cellAt(doc, candidate.x, candidate.y);
  const safe = cell !== undefined && !isWetBiasPoint(doc, candidate) && cell.trueKind !== 'sand';
  if (safe) return { target: candidate, diverted: false, reason: '候选点在校正缝图的真缝上，可直接点亮。' };

  const fallback = stitchWall(doc).find(joint => !isWetBiasPoint(doc, joint));
  if (!fallback) return { target: candidate, diverted: true, reason: '缝图尚未拼齐，暂不能校正。' };
  return {
    target: { x: fallback.x, y: fallback.y },
    diverted: true,
    reason: '候选点落在湿膜虚增的沙坎缝上，已改指到干缝校正后的砌体点。',
  };
}

/** 拼接 + 改图 + 点亮安全勘探点，一次完成。 */
export function finalizeWallSurvey(doc: Expedition, candidate: Point): Expedition {
  const joints = stitchWall(doc);
  const { target } = resolveSurveyTarget(doc, candidate);
  const mapped = applySeamMap(doc, joints);
  return markTarget({ ...mapped, wallStitched: true }, target.x, target.y);
}

export function jointKey(joint: WallJoint): string {
  return keyOf(joint.x, joint.y);
}
