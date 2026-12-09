import type { Artist } from "@/types/database";

export interface MatchInput {
  selectedStyles: string[];
  placement: string;
  sizeEstimate: string;
}

export interface MatchResult {
  matchedArtist: Artist;
  matchReason: string;
  rankedArtists: Array<{ artist: Artist; score: number }>;
}

/**
 * Deterministic server-side artist matching strictly based on questionnaire answers
 * (selected styles, placement, and size estimate) — never image analysis.
 */
export function matchArtist(
  artists: Artist[],
  input: MatchInput
): MatchResult {
  const activeArtists = artists.filter((a) => a.is_active && a.daily_available);
  const pool = activeArtists.length > 0 ? activeArtists : artists;

  if (pool.length === 0) {
    throw new Error("No artists available for matching.");
  }

  const normalizedSelected = input.selectedStyles.map((s) => s.trim().toLowerCase());
  const isLargeScale =
    input.sizeEstimate === "large" ||
    input.sizeEstimate === "xlarge" ||
    /full sleeve|full back|chest|full leg/i.test(input.placement);
  const isFineAccent =
    input.sizeEstimate === "small" || /neck|hand|fine/i.test(input.placement);

  const ranked = pool
    .map((artist) => {
      let score = 0;
      const artistStyles = artist.styles.map((s) => s.trim().toLowerCase());

      // Primary style overlap
      let matchedStyleCount = 0;
      for (let i = 0; i < normalizedSelected.length; i++) {
        const style = normalizedSelected[i];
        const exactMatch = artistStyles.includes(style);
        const partialMatch =
          !exactMatch &&
          artistStyles.some(
            (as) => as.includes(style) || style.includes(as)
          );

        if (exactMatch) {
          // First selected style gets higher weight
          score += i === 0 ? 50 : 30;
          matchedStyleCount++;
        } else if (partialMatch) {
          score += i === 0 ? 32 : 18;
          matchedStyleCount++;
        }
      }

      // Scale & placement affinity
      if (isLargeScale) {
        if (artist.is_owner) score += 12;
        if (
          artistStyles.some((s) =>
            ["realism", "black & grey", "japanese", "blackwork", "color realism"].includes(s)
          )
        ) {
          score += 10;
        }
      }

      if (isFineAccent) {
        if (
          artistStyles.some((s) =>
            ["fine line", "micro-realism", "ornamental"].includes(s)
          )
        ) {
          score += 14;
        }
      }

      // Award pedigree & display order tie-breakers
      score += Math.min(artist.awards.length * 2, 8);
      if (matchedStyleCount === 0 && artist.is_owner) {
        score += 5;
      }

      return { artist, score, matchedStyleCount };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.artist.display_order - b.artist.display_order;
    });

  const best = ranked[0].artist;
  const overlappingStyles = best.styles.filter((s) =>
    normalizedSelected.includes(s.toLowerCase())
  );

  const styleSummary =
    overlappingStyles.length > 0
      ? overlappingStyles.join(" & ")
      : best.styles[0] || "Custom Tattoo Artistry";

  const scalePhrase = isLargeScale
    ? "large-scale multi-hour composition"
    : isFineAccent
      ? "precision detailed placement"
      : "custom statement session";

  const matchReason = `${best.name} is our strongest match for ${styleSummary} and a ${scalePhrase} on the ${input.placement}.`;

  return {
    matchedArtist: best,
    matchReason,
    rankedArtists: ranked.map(({ artist, score }) => ({ artist, score })),
  };
}
