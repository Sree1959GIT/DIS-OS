const colourSymbol = new URL('./brand/symbol-colour.svg', import.meta.url).href;
const reversedSymbol = new URL('./brand/symbol-reversed.svg', import.meta.url)
  .href;

/** Decorative beside the separate text wordmark; the enclosing link owns its name. */
export function BrandSymbol({ theme }: { theme: 'light' | 'dark' }) {
  return (
    <img
      className="brand-symbol"
      src={theme === 'dark' ? reversedSymbol : colourSymbol}
      alt=""
      aria-hidden="true"
      width="36"
      height="36"
    />
  );
}
