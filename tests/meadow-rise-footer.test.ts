import { describe, expect, it } from 'vitest';
import {
  mrfArrival,
  mrfBotany,
  mrfCrestAt,
  mrfIsEmail,
  mrfLayerSpec,
  mrfParseHeading,
} from '@/components/ui/meadow-rise-footer';

describe('MeadowRiseFooter pure scene & form helpers', () => {
  it('parses multi-line headings and *italic* accents cleanly', () => {
    const lines = mrfParseHeading('Fresh blooms for\n*every moment* in bloom.');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toEqual([
      { text: 'Fresh', accent: false },
      { text: 'blooms', accent: false },
      { text: 'for', accent: false },
    ]);
    expect(lines[1]).toEqual([
      { text: 'every', accent: true },
      { text: 'moment', accent: true },
      { text: 'in', accent: false },
      { text: 'bloom.', accent: false },
    ]);
  });

  it('validates email addresses deterministically', () => {
    expect(mrfIsEmail('meera@petalandstem.in')).toBe(true);
    expect(mrfIsEmail('invalid-email')).toBe(false);
    expect(mrfIsEmail('')).toBe(false);
  });

  it('generates deterministic wildflowers and ridge crests', () => {
    const stems = mrfBotany(7, 9);
    expect(stems).toHaveLength(9);
    expect(stems[0].stem).toMatch(/^M/);

    const spec = mrfLayerSpec(0, 6, 7);
    const y = mrfCrestAt(spec, 500, 1200, 500);
    expect(Number.isFinite(y)).toBe(true);
    expect(mrfArrival(400, 800, 900)).toBeGreaterThanOrEqual(0);
    expect(mrfArrival(400, 800, 900)).toBeLessThanOrEqual(1);
  });
});
