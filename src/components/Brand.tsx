/** Logotipo de Hong Kong en versión clara para fondos oscuros. */
export function Brand({ className = '' }: { className?: string }) {
  return <img src={`${import.meta.env.BASE_URL}hk/logo-hong-kong-claro.png`} alt="Hong Kong · Restaurant · Cevichería" className={`w-auto select-none ${className}`} draggable={false} />
}
