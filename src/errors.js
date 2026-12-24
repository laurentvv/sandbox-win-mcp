// Canonical error-code surface: failures stay rich internally (per-op errors, guest messages,
// fs codes) but every code that leaves the process — audit.jsonl `code` fields, MCP error
// payloads — is decided by this one table. Pattern from microsoft/litebox: per-operation error
// enums internally, `From<OpError> for Errno` mappings concentrated in a single module so
// "what does this failure look like on the wire" has one answer (src/fs/errors.rs, errno/mod.rs).
// Canonical set: E-prefixed system/errno codes (ENOENT, EACCES, EBUSY, ETIMEDOUT, …), SBX_* app
// codes (SBX_CONFLICT, SBX_ORPHAN, SBX_FRAME_TOO_LARGE), SBX_GUEST_REJECTED (agent said no),
// EPROTO (malformed JSON/frame), EUNKNOWN (fallback — non_exhaustive by design).

export function canonicalCode(e) {
  if (e?.guestRejected) return 'SBX_GUEST_REJECTED';
  const c = e?.code;
  if (typeof c === 'string' && /^[A-Z][A-Z0-9_]{1,31}$/.test(c)) return c;
  if (e instanceof SyntaxError || e?.name === 'SyntaxError') return 'EPROTO';
  return 'EUNKNOWN';
}
