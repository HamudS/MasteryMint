import { describe, expect, it } from 'vitest';
import { buildMaterial, buildQuiz, findTerms, MaterialError, splitSentences } from '../src/services/material/generate';
import { cleanTopic, looksLikeNotes } from '../src/services/material/source';

const text = `
A volcano is an opening in the crust of a planet that lets hot magma, ash and gases escape. Magma is a mixture of molten rock and dissolved gas that forms deep inside the mantle. Dr. Rivera studies how magma rises through the crust.

== Eruptions ==
Lava is the name for magma that has reached the surface through an eruption. An explosive eruption throws ash high into the atmosphere. In the atmosphere, volcanic ash can travel for thousands of kilometres. Mount Tambora erupted in 1815 and cooled the climate around the world. Mount Pinatubo erupted in 1991 and pushed gases into the stratosphere.

== Plate tectonics ==
Tectonic plates are large slabs of rock that move slowly over the mantle. A subduction zone is a place where one tectonic plate slides under another. Many volcanoes sit above a subduction zone because water from the sinking plate melts the mantle. The mantle also melts where tectonic plates pull apart from each other.

== Monitoring ==
Scientists place sensors near a volcano to record earthquakes and gas. A seismometer is an instrument that records the shaking of the ground during earthquakes. Rising gas and frequent earthquakes can warn scientists before an eruption. Satellites measure how the ground swells as magma collects under the crust.

== See also ==
Earthquakes are listed in another article that nobody should be asked about.
`;
const source = { title: 'Volcano', text, label: 'test' };

describe('splitSentences', () => {
  it('does not split after titles and initials', () => {
    expect(splitSentences('Dr. Rivera arrived. J. Smith left.')).toEqual(['Dr. Rivera arrived.', 'J. Smith left.']);
  });
});

describe('findTerms', () => {
  it('finds the subject words and ignores filler', () => {
    const terms = findTerms(splitSentences(text.replace(/==.*==/g, ''))).map((term) => term.key);
    expect(terms).toContain('magma');
    expect(terms).toContain('mantle');
    expect(terms).not.toContain('the');
  });
});

describe('buildMaterial', () => {
  const material = buildMaterial(source);

  it('uses the sections as key points and skips reference sections', () => {
    expect(material.summary.keyPoints.map((point) => point.title)).toEqual(['Eruptions', 'Plate tectonics', 'Monitoring']);
    expect(JSON.stringify(material)).not.toContain('nobody should be asked');
  });

  it('only shows sentences that are in the source', () => {
    const flat = text.replace(/\s+/g, ' ');
    material.summary.keyPoints.forEach((point) => expect(flat).toContain(point.description));
  });

  it('makes cards that do not give away the answer', () => {
    expect(material.flashcards.length).toBeGreaterThanOrEqual(5);
    material.flashcards
      .filter((card) => card.front.startsWith('Fill the gap'))
      .forEach((card) => expect(card.front.toLowerCase()).not.toContain(` ${card.back.toLowerCase()} `));
  });

  it('asks questions with four different options and one marked answer', () => {
    expect(material.quiz.questions.length).toBeGreaterThanOrEqual(4);
    material.quiz.questions.forEach((question) => {
      expect(new Set(question.options).size).toBe(4);
      expect(question.options[question.correctAnswer]).toBeTruthy();
    });
  });

  it('is the same every time', () => {
    expect(buildMaterial(source)).toEqual(material);
  });

  it('refuses text that is too short', () => {
    expect(() => buildMaterial({ ...source, text: 'Too short.' })).toThrow(MaterialError);
  });

  it('maps each main idea with the terms it mentions', () => {
    expect(material.map?.center).toBe('Volcano');
    expect(material.map?.branches.map((branch) => branch.title)).toEqual(['Eruptions', 'Plate tectonics', 'Monitoring']);
    const terms = material.map!.branches.flatMap((branch) => branch.children);
    expect(new Set(terms).size).toBe(terms.length);
  });

  it('collects definitions as terms to know', () => {
    const glossary = Object.fromEntries((material.glossary ?? []).map((entry) => [entry.term, entry.meaning]));
    expect(glossary.Magma).toMatch(/^Magma is a mixture of molten rock/);
    expect(glossary.Seismometer).toBeTruthy();
  });
});

describe('buildQuiz', () => {
  it('respects the number of questions asked for', () => {
    expect(buildQuiz(source, 3).length).toBe(3);
  });
});

describe('reading the request', () => {
  it.each([
    ['Can you explain how photosynthesis works?', 'photosynthesis'],
    ['What is a black hole?', 'black hole'],
    ['Teach me about the French Revolution', 'French Revolution'],
    ['Machine learning', 'Machine learning'],
  ])('%s', (query, topic) => expect(cleanTopic(query)).toBe(topic));

  it('tells notes from topics', () => {
    expect(looksLikeNotes(text)).toBe(true);
    expect(looksLikeNotes('French Revolution')).toBe(false);
  });
});
