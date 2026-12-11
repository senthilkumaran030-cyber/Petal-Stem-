"use client"

import MeadowRiseFooter from "@/components/ui/meadow-rise-footer"

export default function Demo() {
  return (
    <div className="w-full">
      <MeadowRiseFooter
        name="Petal & Stem"
        brandHref="/"
        heading={"Flowers that make\n*every moment* bloom."}
        subheading="Handcrafted seasonal bouquets, single stems, and weekly flower subscriptions starting from ₹349."
        cta={{ label: "Shop Flowers", href: "/shop" }}
      />
    </div>
  )
}
