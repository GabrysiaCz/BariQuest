// Must match client/src/config.js SCORING.
export const SCORING = {
  pointsPerCorrectAnswer: 25,
  perfectQuizBonus: 25,
};

export function missionPoints(poi, correct) {
  const total = poi.quiz.length;
  const perfect = correct === total ? SCORING.perfectQuizBonus : 0;
  return poi.points + correct * SCORING.pointsPerCorrectAnswer + perfect;
}
