import type { LiftSet } from "./types";
/** Conservative text parser: explicit weight + reps only. Never infer bodyweight or assisted load. */
export function parseStrength(description = ""): LiftSet[] {
  let exercise = "Recorded exercise";
  const sets: LiftSet[] = [];
  for (const raw of description.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    // Hevy-style: "1: 80 kg x 8", "Set 1: 80kg × 8 reps", "3 sets x 80 kg x 8".
    const match = line.match(
      /(\d+(?:[.,]\d+)?)\s*(kg|kgs|lb|lbs)\s*[x×*]\s*(\d+)\s*(?:reps)?/i,
    );
    if (match && !/assisted|bodyweight/i.test(exercise + " " + line)) {
      const weight =
        Number(match[1].replace(",", ".")) *
        (/lb/i.test(match[2]) ? 0.45359237 : 1);
      const reps = Number(match[3]);
      const repeat = line
        .slice(0, match.index)
        .match(/(\d+)\s*sets?\s*[x×*]\s*$/i);
      const count = repeat ? Number(repeat[1]) : 1;
      if (
        weight > 0 &&
        weight <= 1500 &&
        reps > 0 &&
        reps <= 1000 &&
        count > 0 &&
        count <= 100
      )
        for (let i = 0; i < count; i++)
          sets.push({ exercise, weightKg: weight, reps });
    } else if (
      !match &&
      /[a-z]/i.test(line) &&
      !/^(https?:|workout|duration|volume|total|hevy|view |🕒|⏱)/i.test(line) &&
      !/\d+\s*(reps|sets|kg|lbs?)\b/i.test(line)
    ) {
      exercise = line
        .replace(/^[^\p{L}]+/u, "")
        .replace(/\s*\(\d+\s*sets?\)\s*$/i, "")
        .slice(0, 100);
    }
  }
  return sets;
}
