import { SCORING } from '../config';

// Bump to force re-seeding of the IndexedDB pois store.
export const SEED_VERSION = 5;

export const POIS = [
  {
    id: 'basilica-san-nicola',
    name: 'Basilica di San Nicola',
    shortName: 'San Nicola',
    category: 'Sanctuary',
    era: '1087 – 1197',
    lat: 41.13037,
    lng: 16.86995,
    radius: 100,
    points: 150,
    story: [
      'In the spring of 1087, sixty-two sailors from Bari landed at Myra, in Lycia (today Demre, in Turkey), and carried away the relics of Saint Nicholas, the bishop famous for his secret generosity. They reached home on 9 May, and the city decided to build a sanctuary worthy of its new patron on the site of the old Byzantine governor’s court.',
      'The crypt was ready in 1089, when Pope Urban II placed the relics beneath its altar. The church above was consecrated in 1197. Its sober limestone façade, blind arcades and two unequal towers became the model of the Apulian Romanesque style, imitated by cathedrals all over the region.',
      'Today the Basilica is one of the rare places revered by both Catholic and Orthodox Christians. Every May the Festa di San Nicola fills Bari Vecchia with a historic parade, and the saint’s statue is carried out to sea in a procession of boats.',
    ],
    funFact:
      'Each year a clear liquid known as the “Manna of Saint Nicholas” is collected from the saint’s tomb — a tradition almost a thousand years old.',
    quiz: [
      {
        question: 'In which year were the relics of Saint Nicholas brought to Bari?',
        options: ['1071', '1087', '1156', '1197'],
        correctIndex: 1,
        explanation: 'Barese sailors brought the relics home on 9 May 1087.',
      },
      {
        question: 'From which city did the sailors take the relics?',
        options: ['Constantinople', 'Antioch', 'Myra', 'Alexandria'],
        correctIndex: 2,
        explanation: 'Nicholas had been bishop of Myra in Lycia, on the southern coast of today’s Turkey.',
      },
      {
        question: 'The Basilica became the model for which architectural style?',
        options: ['Lecce Baroque', 'Apulian Romanesque', 'Venetian Gothic', 'Neoclassical'],
        correctIndex: 1,
        explanation: 'Its façade, towers and blind arcades defined the Apulian Romanesque style.',
      },
    ],
    badge: {
      id: 'badge-pilgrim',
      name: 'Pilgrim of Myra',
      description: 'Followed the sailors of 1087 to the shrine of Saint Nicholas.',
      icon: 'Church',
      color: '#a8611f',
    },
  },
  {
    id: 'castello-normanno-svevo',
    name: 'Castello Normanno-Svevo',
    shortName: 'Castello',
    category: 'Fortress',
    era: '1132 – 16th century',
    lat: 41.12808,
    lng: 16.86584,
    radius: 100,
    points: 150,
    story: [
      'Guarding the western edge of Bari Vecchia, the castle was founded around 1132 by the Norman king Roger II. When the city rebelled in 1156, King William I — “the Bad” — razed Bari almost completely; only the Basilica of San Nicola was spared.',
      'Between 1233 and 1240 Emperor Frederick II of Hohenstaufen, the “Stupor Mundi”, rebuilt the fortress. The trapezoidal plan, the square towers and the elegant Swabian courtyard and portal you can still admire today are his.',
      'In the 16th century the castle became a Renaissance court under Isabella of Aragon and her daughter Bona Sforza, Duchess of Bari and Queen of Poland. They strengthened it with angular bastions and the broad moat that still surrounds it on three sides.',
    ],
    funFact:
      'Bona Sforza reigned in Kraków beside King Sigismund I the Old. She came back to Bari in 1556, and her monumental tomb stands in the Basilica of San Nicola.',
    quiz: [
      {
        question: 'Which emperor rebuilt the castle between 1233 and 1240?',
        options: ['Charlemagne', 'Frederick II of Hohenstaufen', 'Charles V', 'Otto I'],
        correctIndex: 1,
        explanation: 'Frederick II, the Swabian emperor, gave the castle its present core.',
      },
      {
        question: 'Which Duchess of Bari also became Queen of Poland?',
        options: ['Isabella of Castile', 'Caterina Sforza', 'Joanna of Naples', 'Bona Sforza'],
        correctIndex: 3,
        explanation: 'Bona Sforza married Sigismund I of Poland in 1518 and was also Duchess of Bari.',
      },
      {
        question: 'When William I razed Bari in 1156, which building was spared?',
        options: ['The castle', 'The Basilica of San Nicola', 'The cathedral', 'The city walls'],
        correctIndex: 1,
        explanation: 'Out of reverence for Saint Nicholas, the Basilica was the only major building left standing.',
      },
    ],
    badge: {
      id: 'badge-swabian',
      name: 'Swabian Guardian',
      description: 'Stood watch on the walls of Frederick II’s fortress.',
      icon: 'Castle',
      color: '#1d4e6b',
    },
  },
  {
    id: 'cattedrale-san-sabino',
    name: 'Cattedrale di San Sabino',
    shortName: 'Cattedrale',
    category: 'Cathedral',
    era: '1170 – 1292',
    lat: 41.12792,
    lng: 16.86957,
    radius: 100,
    points: 130,
    story: [
      'Bari’s cathedral rose between 1170 and 1178 on the ruins of the Byzantine cathedral destroyed by William the Bad in 1156, reusing parts of the older building. It was finally consecrated in 1292.',
      'It is dedicated to San Sabino, bishop of Canosa, whose relics were brought to Bari in the 9th century by Bishop Angelario. They rest in the crypt beside the venerated icon of the Madonna Odegitria.',
      'The façade is crowned by a great rose window framed by carvings of monsters and fantastic creatures. The diocesan museum treasures the Exultet, an 11th-century illuminated parchment scroll: its pictures are painted upside-down relative to the text, so the faithful could see them while the deacon unrolled it from the pulpit.',
    ],
    funFact:
      'At the summer solstice, the sunlight passing through the rose window falls exactly onto the rose-shaped mosaic in the floor of the nave.',
    quiz: [
      {
        question: 'To which saint is Bari Cathedral dedicated?',
        options: ['San Nicola', 'San Marco', 'San Sabino of Canosa', 'Sant’Agata'],
        correctIndex: 2,
        explanation: 'The cathedral honours San Sabino, the 6th-century bishop of Canosa.',
      },
      {
        question: 'What is the Exultet kept in the cathedral museum?',
        options: [
          'A bronze bell',
          'An illuminated parchment scroll',
          'A Norman sword',
          'A marble pulpit',
        ],
        correctIndex: 1,
        explanation: 'It is an 11th-century liturgical scroll illustrated with miniatures.',
      },
      {
        question: 'What happens in the cathedral at the summer solstice?',
        options: [
          'The bells ring 21 times at dawn',
          'The crypt is opened for one night only',
          'Light from the rose window lands on the floor mosaic rose',
          'The icon is carried to the sea',
        ],
        correctIndex: 2,
        explanation: 'The sun’s path aligns the rose window with the rose mosaic in the nave floor.',
      },
    ],
    badge: {
      id: 'badge-rose',
      name: 'Keeper of the Rose',
      description: 'Followed the solstice light through the cathedral’s rose window.',
      icon: 'Flower2',
      color: '#8a3b55',
    },
  },
  {
    id: 'teatro-petruzzelli',
    name: 'Teatro Petruzzelli',
    shortName: 'Petruzzelli',
    category: 'Opera house',
    era: '1903 – today',
    lat: 41.12298,
    lng: 16.87274,
    radius: 100,
    points: 120,
    story: [
      'The theatre was built by the brothers Onofrio and Antonio Petruzzelli, merchants and shipowners from Trieste, and opened on 14 February 1903 with Meyerbeer’s opera “Les Huguenots”. With its horseshoe auditorium, gilded boxes and painted ceiling it became the pride of Bari’s new Murat quarter.',
      'It is the fourth-largest theatre in Italy and the largest built by private citizens. For almost ninety years it hosted opera, ballet, concerts and great international stars.',
      'On the night of 27 October 1991 an arson fire destroyed the auditorium, leaving only the outer walls. After a long reconstruction faithful to the original design, the Petruzzelli reopened in October 2009 — rising from its ashes like a phoenix.',
    ],
    funFact:
      'Its stage-tower and auditorium were rebuilt using the original drawings, so the theatre you see today looks almost exactly like the one of 1903.',
    quiz: [
      {
        question: 'Who built the Teatro Petruzzelli?',
        options: [
          'The Bourbon kings of Naples',
          'The Municipality of Bari',
          'The brothers Onofrio and Antonio Petruzzelli',
          'Emperor Frederick II',
        ],
        correctIndex: 2,
        explanation: 'Two merchant brothers from Trieste financed and built it.',
      },
      {
        question: 'In which year was the theatre destroyed by fire?',
        options: ['1943', '1980', '1991', '2001'],
        correctIndex: 2,
        explanation: 'The arson fire broke out on the night of 27 October 1991.',
      },
      {
        question: 'When did the Petruzzelli reopen after its reconstruction?',
        options: ['1995', '2003', '2009', '2015'],
        correctIndex: 2,
        explanation: 'The theatre reopened in October 2009, eighteen years after the fire.',
      },
    ],
    badge: {
      id: 'badge-phoenix',
      name: 'Phoenix of the Stage',
      description: 'Witnessed the rebirth of Bari’s great opera house.',
      icon: 'Drama',
      color: '#9b3426',
    },
  },
  {
    id: 'piazza-mercantile',
    name: 'Piazza Mercantile',
    shortName: 'P. Mercantile',
    category: 'Historic square',
    era: '16th century – today',
    lat: 41.1288,
    lng: 16.87183,
    radius: 100,
    points: 100,
    story: [
      'For centuries Piazza Mercantile was the commercial and civic heart of Bari Vecchia. Here, a few steps from the old harbour, merchants, sailors and magistrates met to trade and to settle disputes.',
      'On one side stands the Palazzo del Sedile, seat of the council of the city’s nobles, recognisable by its clock tower. In a corner of the square rises the Colonna della Giustizia — the Column of Justice — with a stone lion at its base. Insolvent debtors were tied to it and exposed to public ridicule.',
      'Today the square is a lively meeting place full of cafés, and the start of the evening passeggiata that flows on into Piazza del Ferrarese and along the seafront.',
    ],
    funFact:
      'The lion at the foot of the column holds a collar inscribed “Custos Iustitiae” — Guardian of Justice.',
    quiz: [
      {
        question: 'What happened at the Colonna della Giustizia?',
        options: [
          'Noble weddings were celebrated',
          'Insolvent debtors were publicly shamed',
          'New dukes were crowned',
          'The daily fish auction was held',
        ],
        correctIndex: 1,
        explanation: 'Debtors who could not pay were tied to the column and mocked by passers-by.',
      },
      {
        question: 'Which animal is carved at the base of the column?',
        options: ['An eagle', 'A dragon', 'A lion', 'A horse'],
        correctIndex: 2,
        explanation: 'A stone lion, the “guardian of justice”, sits at its foot.',
      },
      {
        question: 'Whose council met in the Palazzo del Sedile?',
        options: ['The bishops', 'The city’s nobles', 'The Norman army', 'The fishermen’s guild'],
        correctIndex: 1,
        explanation: 'The “Sedile” was the seat of the nobles who took part in city government.',
      },
    ],
    badge: {
      id: 'badge-merchant',
      name: 'Merchant of the Adriatic',
      description: 'Traded stories in the old marketplace of Bari.',
      icon: 'Scale',
      color: '#2f6b5a',
    },
  },
];

export const MAX_POINTS = POIS.reduce(
  (sum, poi) =>
    sum + poi.points + poi.quiz.length * SCORING.pointsPerCorrectAnswer + SCORING.perfectQuizBonus,
  0,
);
