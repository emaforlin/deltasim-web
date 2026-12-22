import { describe, expect, it } from 'vitest';
import { withTerms } from './terms';

describe('withTerms', () => {
  it('explains each term once, longest spelling first, and never inside a tooltip', () => {
    const seen = new Set<string>();
    const html = withTerms('Nuestro Dash Editor y tus skins en la placa, en tu dashboard.', seen);
    expect([...seen].sort()).toEqual(['dash', 'editor', 'placa', 'skin']);
    expect(html.match(/class="term"/g)).toHaveLength(4);
    // "Dash Editor" is one term: the "Dash" of it is not a second tooltip
    expect(html).toContain('>Dash Editor<span class="term__tip"');
    // the tooltips' own text is not scanned again
    expect(html.match(/class="term__tip"/g)).toHaveLength(4);
  });

  it('keeps a term already seen as plain text and escapes the text', () => {
    const seen = new Set<string>(['placa']);
    const html = withTerms('La placa <script> & más', seen);
    expect(html).toBe('La placa &lt;script&gt; &amp; más');
  });

  it('does not match inside a longer word', () => {
    expect(withTerms('Un dashboardista y la placamadre', new Set())).not.toContain('term');
  });
});
