import { readJson, writeJson } from '../../lib/localDb';
import { saveModule } from './index';
import { StudyMaterial } from './generate';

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
  terms: ['sunlight', 'chlorophyll', 'chloroplasts', 'glucose', 'carbon dioxide', 'oxygen', 'water', 'leaves'],
  glossary: [
    { term: 'Chlorophyll', meaning: 'Chlorophyll is the green pigment in leaves that absorbs light energy.' },
    { term: 'Chloroplast', meaning: 'A chloroplast is the part of a plant cell where photosynthesis takes place.' },
    { term: 'Glucose', meaning: 'Glucose is a sugar that stores the captured energy as food for the plant.' },
  ],
  map: {
    center: 'Photosynthesis',
    branches: [
      { title: 'Sunlight energy', idea: 'Plants capture light energy through their leaves.', children: ['Chlorophyll', 'Leaves'] },
      { title: 'Water', idea: 'Roots absorb water, which travels up to the leaves.', children: ['Roots', 'Oxygen'] },
      { title: 'Carbon dioxide', idea: 'Carbon dioxide from the air enters the leaves and combines with hydrogen from water.', children: ['Air', 'Hydrogen'] },
      { title: 'Glucose', idea: 'Light energy powers the making of glucose, the plant’s food.', children: ['Chemical energy', 'Food'] },
    ],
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
      { id: 'q1', question: 'What do plants need to begin photosynthesis?', options: ['Sunlight', 'Fertiliser', 'Darkness', 'Flower petals'], correctAnswer: 0, explanation: 'Light is the energy source: chlorophyll in the leaves captures it to start the process.' },
      { id: 'q2', question: 'Where does most photosynthesis happen in a plant?', options: ['Roots', 'Leaves', 'Seeds', 'Flowers'], correctAnswer: 1, explanation: 'Leaves hold most of the chloroplasts, where photosynthesis takes place.' },
      { id: 'q3', question: 'Which gas is released during photosynthesis?', options: ['Carbon dioxide', 'Nitrogen', 'Oxygen', 'Hydrogen'], correctAnswer: 2, explanation: 'Splitting water releases oxygen, which leaves the plant as a byproduct.' },
      { id: 'q4', question: 'Which molecule stores the energy captured in photosynthesis?', options: ['Water', 'Carbon dioxide', 'Oxygen', 'Glucose'], correctAnswer: 3, explanation: 'Glucose stores the captured light energy as chemical energy the plant can use later.' },
      { id: 'q5', question: 'Which pigment does most of the work of capturing light?', options: ['Chlorophyll', 'Carotene', 'Anthocyanin', 'Melanin'], correctAnswer: 0, explanation: 'Chlorophyll is the green pigment that absorbs most of the light used in photosynthesis.' },
    ],
  },
};

/** Gives first-time visitors one module to explore. */
export const seedSample = async (): Promise<void> => {
  if (readJson('mm_seeded', false)) return;
  writeJson('mm_seeded', true);
  await saveModule(SAMPLE, 'A sample module to explore');
};
