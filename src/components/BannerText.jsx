import Button from "./Button";
import { useGrowth } from "../context/GrowthContext";

function BannerText() {
  const { getVariant, trackEvent } = useGrowth();
  const variant = getVariant("exp_hero_value_prop");

  function handleShopNow() {
    trackEvent("hero_cta_clicked", {
      experimentId: "exp_hero_value_prop",
      variant,
    });
    const el = document.getElementById("products");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  }

  if (variant === "variant_b") {
    return (
      <div className="max-w-3xl self-center text-pretty py-6 text-center md:basis-1/2 md:py-0 md:text-start">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-1 text-xs font-semibold text-blue-900 shadow-sm backdrop-blur-sm md:text-sm">
          <span aria-hidden="true">★★★★★</span>
          <span>4.9/5 rated by 2,400+ tech buyers</span>
        </div>

        <h1 className="mb-3 text-pretty px-2 font-heading text-2xl font-bold text-slate-900 md:mb-5 md:px-0 md:text-4xl md:leading-tight lg:text-5xl">
          Upgrade Your Setup Without Overpaying
        </h1>

        <p className="mb-5 px-6 text-slate-800 md:mb-6 md:px-0 md:text-lg md:leading-relaxed xl:pe-8">
          Studio-grade headphones, smartwatches, and monitors — tested for
          everyday performance and backed by our 2-year warranty.
        </p>

        <div className="mb-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center md:justify-start">
          <Button
            onClick={handleShopNow}
            className="rounded-full bg-blue-700 px-8 py-3 font-bold text-white shadow-md transition duration-300 hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            Shop Bestsellers →
          </Button>
          <span className="text-xs font-medium text-slate-700 sm:text-sm">
            Free express shipping on orders $300+
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs font-medium text-slate-700 md:justify-start">
          <span>✓ Ships within 24h</span>
          <span>✓ 30-day hassle-free returns</span>
          <span>✓ 2-year warranty</span>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl self-center text-pretty py-6 text-center md:basis-1/2 md:py-0 md:text-start">
      <h1 className="mb-3 text-pretty px-2 font-heading text-2xl font-bold md:mb-6 md:px-0 md:text-4xl md:leading-relaxed lg:text-5xl">
        Discover the Future of Tech
      </h1>
      <p className="mb-4 px-6 opacity-90 md:mb-8 md:px-0 md:text-xl md:leading-relaxed xl:pe-8">
        Unbeatable prices on the latest gadgets delivered straight to your door.
      </p>
      <Button
        onClick={handleShopNow}
        className="mb-6 rounded-full bg-white px-8 py-3 font-bold text-blue-700 transition duration-300 hover:bg-transparent hover:ring hover:ring-white hover:ring-offset-1 focus:bg-transparent md:mb-0"
      >
        Shop Now
      </Button>
    </div>
  );
}

export default BannerText;
