"use client";
import { useState } from "react";

const input = "w-full rounded-md border border-line bg-bg px-3 py-2 text-sm text-text focus:border-fire focus:outline-none";
const label = "mb-1 block text-xs font-medium uppercase tracking-wide text-muted";

export function InstructionFields({ maxDiscount, price }: { maxDiscount: number; price: number }) {
  const [type, setType] = useState("discount_exception");
  const [amount, setAmount] = useState(maxDiscount);
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div className="sm:col-span-2 lg:col-span-4">
        <label className={label} htmlFor="type">Action</label>
        <select id="type" name="type" value={type} onChange={(e) => setType(e.target.value)} className={input}>
          <option value="discount_exception">Issue an approval code for one customer</option>
          <option value="set_official_price">Change the official price</option>
          <option value="set_max_discount">Change the maximum discount</option>
        </select>
      </div>
      {type === "discount_exception" && (
        <>
          <div><label className={label} htmlFor="customer_ref">Customer / group</label><input id="customer_ref" name="customer_ref" required maxLength={80} className={input} /></div>
          <div>
            <label className={label} htmlFor="discount_amount">Discount per pack (₹)</label>
            <input id="discount_amount" name="discount_amount" type="number" min={1} max={price} required value={amount} onChange={(e) => setAmount(Number(e.target.value))} className={input} />
            <p className={`mt-1 text-[11px] ${amount > maxDiscount ? "text-fire-2" : "text-muted"}`}>→ ₹{Math.max(0, price - (amount || 0))}/pack{amount > maxDiscount ? " · needs BAZINGA" : ""}</p>
          </div>
          <div><label className={label} htmlFor="max_uses">Uses</label><input id="max_uses" name="max_uses" type="number" min={1} max={10} defaultValue={1} className={input} /></div>
          <div><label className={label} htmlFor="expires_in_days">Valid for (days)</label><input id="expires_in_days" name="expires_in_days" type="number" min={1} max={30} defaultValue={7} className={input} /></div>
        </>
      )}
      {type === "set_official_price" && (
        <div><label className={label} htmlFor="price">New official price (₹)</label><input id="price" name="price" type="number" min={1} max={100000} required defaultValue={price} className={input} /><p className="mt-1 text-[11px] text-fire-2">Needs BAZINGA</p></div>
      )}
      {type === "set_max_discount" && (
        <div><label className={label} htmlFor="amount">New maximum discount (₹)</label><input id="amount" name="amount" type="number" min={0} max={price - 1} required defaultValue={maxDiscount} className={input} /><p className="mt-1 text-[11px] text-fire-2">Needs BAZINGA</p></div>
      )}
    </div>
  );
}
