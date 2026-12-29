import { readJson, writeJson } from '../../lib/localDb';
import { saveModule } from './index';
import { speechSeconds, StudyMaterial } from './generate';

const transcript = `Welcome to this lesson on photosynthesis. We'll look at how plants turn sunlight into energy.

Photosynthesis is nature's way of capturing and storing solar energy. Plants act like living solar panels, using structures called chloroplasts to absorb light.

The process begins when chlorophyll, the green pigment in leaves, absorbs light. This energy is used to split water molecules, which releases oxygen as a byproduct.

Meanwhile, carbon dioxide from the air is combined with hydrogen from the water to make glucose, the plant's main source of energy.

This feeds the plant and also produces the oxygen we breathe, which makes photosynthesis one of the most important processes on Earth.`;

const SAMPLE: StudyMaterial = {
  title: 'Photosynthesis',
  source: { label: 'Sample module' },
  summary: {
    simpleExplanation:
      'Photosynthesis is how plants make their own food using sunlight. Just like we use a kitchen to turn ingredients into meals, plants use their leaves as solar-powered kitchens. They take in sunlight through their leaves, water from their roots, and carbon dioxide from the air. From these they make glucose for food and release oxygen, which we need to breathe.',
    keyPoints: [
      { title: 'Sunlight energy', description: 'Plants capture light energy through their leaves.' },
      { title: 'Water', description: 'Roots absorb water, which travels up to the leaves.' },
      { title: 'Carbon dioxide', description: 'Carbon dioxide from the air enters the leaves and combines with hydrogen from water.' },
      { title: 'Glucose', description: 'Light energy powers the making of glucose, the plant’s food.' },
    ],
  },
  diagrams: {
    mindMap: `graph LR
  A["Photosynthesis"] --> B["Light reactions"]
  A --> C["Calvin cycle"]
  A --> I["What affects it"]
  B --> D["Chlorophyll"]
  B --> E["Water splitting"]
  C --> G["Carbon fixation"]
  C --> H["Glucose"]
  I --> J["Light"]
  I --> K["Carbon dioxide"]
  I --> L["Temperature"]`,
    linearFlow: `graph TD
  A["Sunlight"] --> B["Chlorophyll"]
  C["Water"] --> D["Water splitting"]
  B --> D
  D --> E["Oxygen released"]
  D --> F["ATP and NADPH"]
  G["Carbon dioxide"] --> H["Calvin cycle"]
  F --> H
  H --> I["Glucose"]`,
  },
  flashcards: [
    { front: 'What is the energy source for photosynthesis?', back: 'Sunlight. Chlorophyll in the leaves captures it and the plant converts it into chemical energy.' },
    { front: 'Where in a plant cell does photosynthesis take place?', back: 'In the chloroplasts. The light reactions happen in the thylakoids, where the chlorophyll is.' },
    { front: 'What are the main products of photosynthesis?', back: 'Glucose, which feeds the plant, and oxygen, which is released into the air.' },
    { front: 'What raw materials does photosynthesis need?', back: 'Carbon dioxide from the air, water from the roots, and light.' },
    { front: 'What is the overall equation for photosynthesis?', back: '6CO₂ + 6H₂O + light energy → C₆H₁₂O₆ + 6O₂' },
  ],
  quiz: {
    questions: [
      { id: 'q1', question: 'What do plants need to begin photosynthesis?', options: ['Sunlight', 'Fertiliser', 'Darkness', 'Flower petals'], correctAnswer: 0 },
      { id: 'q2', question: 'Where does most photosynthesis happen in a plant?', options: ['Roots', 'Leaves', 'Seeds', 'Flowers'], correctAnswer: 1 },
      { id: 'q3', question: 'Which gas is released during photosynthesis?', options: ['Carbon dioxide', 'Nitrogen', 'Oxygen', 'Hydrogen'], correctAnswer: 2 },
      { id: 'q4', question: 'Which molecule stores the energy captured in photosynthesis?', options: ['Water', 'Carbon dioxide', 'Oxygen', 'Glucose'], correctAnswer: 3 },
      { id: 'q5', question: 'Which pigment does most of the work of capturing light?', options: ['Chlorophyll', 'Carotene', 'Anthocyanin', 'Melanin'], correctAnswer: 0 },
    ],
  },
  audio: { transcript, duration: speechSeconds(transcript) },
};

/** Gives first-time visitors one module to explore. */
export const seedSample = async (): Promise<void> => {
  if (readJson('mm_seeded', false)) return;
  writeJson('mm_seeded', true);
  await saveModule(SAMPLE, 'A sample module to explore');
};
