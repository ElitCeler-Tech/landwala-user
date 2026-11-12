import Link from "next/link";

/** B2: Explore our Categories. Land Protection wide, Buy and Sell square. */
export default function Categories({ id }: { id?: string }) {
  return (
    <section className="sec" id={id}>
      <div className="sec-h"><h2 className="h2">Explore our Categories</h2></div>
      <div className="cats">
        <Link className="bn-cat cream" href="/land-protection">
          <div className="tx"><div className="h2">Land Protection</div><p>Protect your land with regular inspections, wherever you live.</p></div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="art" src="/v2/art-protection.png" alt="" />
          <span className="go"><span className="ms">arrow_forward</span></span>
        </Link>
        <Link className="bn-cat blue" href="/explore-plot">
          <div className="tx"><div className="h3">Buy Plots</div><p>Check all plots to buy</p></div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="art" src="/v2/art-buy.png" alt="" />
          <span className="go"><span className="ms">arrow_forward</span></span>
        </Link>
        <Link className="bn-cat mint" href="/sell-property">
          <div className="tx"><div className="h3">Sell Plots</div><p>List your plot for buyers</p></div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="art" src="/v2/art-sell.png" alt="" />
          <span className="go"><span className="ms">arrow_forward</span></span>
        </Link>
      </div>
    </section>
  );
}
