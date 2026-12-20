export function SchoolMark({
  name,
  logo,
  size = 40,
}: {
  name: string;
  logo?: string | null;
  size?: number;
}) {
  if (!logo) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={logo}
      alt={`${name} logo`}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="shrink-0 rounded-xl bg-white object-contain"
    />
  );
}
