export { WallPanel } from './ui/WallPanel';
export {
  WALL_SEGMENTS,
  WALL_Y,
  isNearSegment,
  isShootWindow,
  segmentSpec,
  shotForSegment,
  wallWetnessAt,
} from './model/wall';
export type { WallSegmentSpec } from './model/wall';
export {
  allSegmentsShot,
  applySeamMap,
  finalizeWallSurvey,
  isWetBiasPoint,
  readFilm,
  resolveSurveyTarget,
  stitchWall,
  wetBiasCells,
} from './lib/stitch';
export { NEXT_SURVEY_CANDIDATE, shootWallSegment } from './lib/shoot';
