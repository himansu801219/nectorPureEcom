import Image from "next/image";

// Still photo-style render of a jar, generated from the same model as the live 3D
// jars. Shown before the 3D scene is ready and whenever 3D is unavailable.
export function SpiceJar({ slug, name, english, hidden }: { slug: string; name: string; english: string; hidden: boolean }) {
  return (
    <Image
      src={`/masala-jars/${slug}.webp`}
      alt={`${name} (${english}) in a glass jar`}
      fill
      sizes="(min-width: 768px) 150px, 24vw"
      className="object-contain drop-shadow-[0_10px_8px_rgb(35_28_20/0.28)] transition-opacity duration-500"
      style={{ opacity: hidden ? 0 : 1 }}
    />
  );
}
