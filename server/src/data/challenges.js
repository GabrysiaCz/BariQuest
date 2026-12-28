// kind:
//   distinct_pois   - team members together complete `target` different POIs
//   perfect_quizzes - `target` quizzes answered 3/3 across the team
//   poi_visits      - `target` team members complete the mission at `poiId`
//   gathering       - `target` team members complete `poiId` within `windowMin` minutes
export const CHALLENGES = [
  {
    id: 'old-town-sweep',
    title: 'Old Town Sweep',
    description: 'Between you, complete all five heritage sites.',
    kind: 'distinct_pois',
    target: 5,
    bonusPoints: 150,
  },
  {
    id: 'scholars-of-bari',
    title: 'Scholars of Bari',
    description: 'Answer five quizzes 3/3 as a team.',
    kind: 'perfect_quizzes',
    target: 5,
    bonusPoints: 100,
  },
  {
    id: 'pilgrims-of-myra',
    title: 'Pilgrims of Myra',
    description: 'Three team members complete the San Nicola mission.',
    kind: 'poi_visits',
    target: 3,
    poiId: 'basilica-san-nicola',
    bonusPoints: 75,
  },
  {
    id: 'meet-at-the-column',
    title: 'Meet at the Column',
    description: 'Three team members finish Piazza Mercantile within one hour.',
    kind: 'gathering',
    target: 3,
    poiId: 'piazza-mercantile',
    windowMin: 60,
    bonusPoints: 100,
  },
];
