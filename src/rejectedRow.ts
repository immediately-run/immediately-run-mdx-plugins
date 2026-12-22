// The metadata row of an entry whose frontmatter block was rejected (R3-1352).
//
// WHY A ROW AT ALL. A rejected block yields no keys, so a `render: safe` in it is invisible.
// A reader that then sees "no frontmatter" renders the entry as compiled code: one stray
// `key: a: b` line turned the declaration off. The row says the block could not be read, and
// Grove's render-mode rule takes that as safe.
//
// WHY HERE. Two writers index a corpus — the host's metadata scan, for a forked wiki, and
// Grove's own `corpusScan`, for a dispatched one — and one reader decides on the result. The
// key and the row's shape have one definition, beside the parser that does the rejecting.
import type { FrontmatterError } from './frontmatter';

/** The row key that marks an entry whose frontmatter block the parser rejected. */
export const FRONTMATTER_REJECTED_KEY = 'frontmatterRejected';

/** Why the block was rejected. A `type`, not an `interface`, so that a row stays assignable
 *  to {@link ParsedFrontmatter}, which an interface (no implicit index signature) is not. */
export type FrontmatterRejection = {
  kind: FrontmatterError['kind'];
  message: string;
  /** 1-based line in the whole document, or null when the parser could not name one. */
  line: number | null;
};

/** An index row carrying the marker and nothing else. */
export type RejectedRow = { [FRONTMATTER_REJECTED_KEY]: FrontmatterRejection };

/**
 * The index row for a block that was rejected: the marker, holding the error's kind, message
 * and line. Takes `parseFrontmatter`'s `error` or anything with those fields, such as the
 * transpiler's `FrontmatterParseError`.
 *
 * `line` is null rather than absent when unknown, so the row survives JSON unchanged.
 */
export function rejectedRow(error: Pick<FrontmatterError, 'kind' | 'message' | 'line'>): RejectedRow {
  return {
    [FRONTMATTER_REJECTED_KEY]: { kind: error.kind, message: error.message, line: error.line ?? null },
  };
}
