# Trip Splitter

Two-page app (Expenses, Add expense) for splitting a group trip's costs. React, Redux Toolkit, React Router, strict TypeScript, Vite. No form, validation or component libraries.

## 1. Run it

```
npm install
npm run dev        # start the app
npm run typecheck  # tsc, strict, zero errors
npm run lint       # eslint + typescript-eslint
npm test           # vitest + React Testing Library
npm run build
```

Everything in the brief is implemented. Notes: delete confirmation uses the browser's `window.confirm`; same-date expenses keep their stored order.

**Money rule (extra paisa):** amounts are integer paise throughout. For equal splits everyone gets `floor(amount / n)` and the leftover paise go one each to the *first people in the split's member order* (the form always stores members in trip order). ₹100 / 3 = ₹33.34 + ₹33.33 + ₹33.33. Percent splits use the largest-remainder method: floor each share, then give leftover paise to the biggest fractional remainders (ties: earlier member). Exact splits are used as entered. So shares always sum to the expense and balances always sum to ₹0.

## 2. Three decisions

1. **Logic lives outside React.** `src/lib` holds plain functions: `parseDecimal`/`formatINR` (money), `computeShares` (splitting), `computeBalances`, `validateExpense` and `parseTripState`. Percentages are parsed to integer basis points, so no float maths touches money. Components render and handle events only.
2. **Redux holds domain data; the form holds draft data.** Redux has `members` and `expenses` (the only things shared between pages). Form text, errors, the category filter and the "added" message stay in component state or router state, since nothing else needs them. Balances and totals are derived with `useMemo`, never stored, so they can't drift out of sync.
3. **Persistence is wired where the store is created** (`main.tsx` subscribes; `store/persistence.ts` reads and writes). Reducers stay pure and components never touch `localStorage`. Anything loaded (saved data or the sample JSON) goes through `parseTripState`, a hand-written type checker that also verifies split totals, so corrupt data falls back to the sample instead of breaking balances, and no `as` casts are needed.

The form keeps every field as a raw string and converts only on Save, so users can type freely and each error message can say exactly what is wrong.

## 3. With another day

- Replace `window.confirm` with an accessible inline or modal confirmation.
- Live "left to assign" / running-total hints while typing exact amounts and percentages.
- Move focus to the first invalid field on a failed Save.
- A "settle up" view suggesting who pays whom; edit expense.
- Component test for the mobile card layout, plus a Playwright smoke test.


