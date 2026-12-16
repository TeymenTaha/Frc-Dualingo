import { describe, expect, it } from 'vitest';
import { findUnsafeSvg, mediaUrl } from './media.ts';

const svg = (inner: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">${inner}</svg>`;

describe('findUnsafeSvg', () => {
  it('accepts plain drawings, including internal references', () => {
    expect(
      findUnsafeSvg(
        svg(
          '<defs><marker id="arrow"><path d="M0 0L5 5"/></marker></defs><line marker-end="url(#arrow)"/><text>12 V</text>',
        ),
      ),
    ).toBeNull();
  });

  it.each([
    ['<script>alert(1)</script>', 'script'],
    ['<rect onclick="x()"/>', 'event handler'],
    ['<foreignObject><div/></foreignObject>', 'foreignObject'],
    ['<a href="https://example.org"><text>x</text></a>', 'outside'],
    ['<image href="photo.png"/>', 'embeds'],
    ['<rect style="fill: url(https://example.org/x.svg)"/>', 'url()'],
  ])('rejects %s', (inner, reason) => {
    expect(findUnsafeSvg(svg(inner))).toContain(reason);
  });

  it('rejects entity declarations', () => {
    expect(findUnsafeSvg('<!DOCTYPE svg [<!ENTITY x "y">]>' + svg(''))).toContain('DOCTYPE');
  });
});

describe('mediaUrl', () => {
  it('versions the URL with the content hash', () => {
    expect(mediaUrl('can-bus.svg', 'abc123')).toBe('/media/can-bus.svg?v=abc123');
  });
});
