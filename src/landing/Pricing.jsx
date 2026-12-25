import React, { useState } from "react";
import Icon from "../ui/Icon";
import Ticker from "../ui/Ticker";
import { DEFAULT_PLAN, FEE_PCT, JOIN, PLANS } from "../plans";

const cedis = n => n.toLocaleString("en-GH");

// Plans, with a slider that shows the whole monthly cost including the fee.
export default function Pricing() {
    const [sales, setSales] = useState(5000);
    const [plan, setPlan] = useState(DEFAULT_PLAN);
    const p = PLANS.find(x => x.id === plan);
    const cut = Math.round(sales * FEE_PCT / 100);
    return (
        <>
            <ul className="st-plans">
                {PLANS.map(x => (
                    <li key={x.id} className={"st-plan is-" + x.id + (plan === x.id ? " is-picked" : "")} onPointerEnter={() => setPlan(x.id)} onFocus={() => setPlan(x.id)}>
                        <div className="st-plan-top"><h3>{x.name}</h3>{x.popular && <span className="st-plan-tag">Recommended</span>}</div>
                        <p className="st-plan-for">{x.for}</p>
                        <div className="st-amount num">GHS {x.price}<small>a month</small></div>
                        <ul className="st-price-list">{x.items.map(t => <li key={t}><Icon name="check" size={18} strokeWidth={2.2} />{t}</li>)}</ul>
                        <a href={JOIN.href + "?plan=" + x.id} className={"dx-btn is-block" + (x.popular ? " is-primary" : "")}>Start with {x.name}</a>
                    </li>
                ))}
            </ul>
            <div className="st-calc">
                <label htmlFor="calc">
                    <span>If your assistant sells</span>
                    <strong className="num">GHS {cedis(sales)}</strong>
                    <span>in a month</span>
                </label>
                <input id="calc" type="range" min="0" max="30000" step="500" value={sales} style={{ "--v": sales / 30000 }}
                    onChange={e => setSales(Number(e.target.value))} aria-valuetext={`GHS ${cedis(sales)} a month`} />
                <p>
                    You pay <b className="num">GHS <Ticker value={p.price + cut} decimals={0} ms={350} /></b>
                    <span>GHS {p.price} for {p.name}, plus {FEE_PCT}% of paid orders, which is GHS {cedis(cut)}.</span>
                </p>
            </div>
        </>
    );
}
