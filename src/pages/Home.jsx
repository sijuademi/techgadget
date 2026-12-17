import { useEffect } from "react";
import Header from "../components/Header";
import Products from "../components/Products";
import { useGrowth } from "../context/GrowthContext";

function Home() {
  const { trackEvent, getVariant } = useGrowth();
  const heroVariant = getVariant("exp_hero_value_prop");

  useEffect(() => {
    trackEvent("landing_viewed", {
      experimentId: "exp_hero_value_prop",
      variant: heroVariant,
    });
  }, [trackEvent, heroVariant]);

  return (
    <div className="width">
      <Header />
      <div id="products">
        <Products />
      </div>
    </div>
  );
}

export default Home;
