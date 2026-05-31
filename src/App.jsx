import { useState, useEffect } from "react";

// ─── helpers ────────────────────────────────────────────────────────────────
const cpg = (ing) => ing.costPerUnit / ing.unitSize;

const batchCost = (rec, ingredients) => {
  const ingCost = rec.ings.reduce((s, ri) => {
    const ing = ingredients.find((i) => i.id === ri.ingId);
    return s + (ing ? cpg(ing) * ri.grams : 0);
  }, 0);
  return ingCost + rec.overhead.packaging + rec.overhead.electricity + rec.overhead.labor;
};

const orderTotal = (order, recipes) =>
  order.items.reduce((s, it) => {
    const r = recipes.find((x) => x.id === it.recipeId);
    const v = r && r.variants[it.variantIdx];
    return s + (v ? v.price * it.qty : 0);
  }, 0);

const fmt = (n) => "₱" + Number(n).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ─── default seed data ───────────────────────────────────────────────────────
const SEED_INGREDIENTS = [
  { id: 1, name: "All-purpose flour", cat: "flour", unitLabel: "1kg bag", unitSize: 1000, costPerUnit: 65, stock: 5000 },
  { id: 2, name: "Bread flour", cat: "flour", unitLabel: "1kg bag", unitSize: 1000, costPerUnit: 80, stock: 800 },
  { id: 3, name: "Unsalted butter", cat: "fat", unitLabel: "250g block", unitSize: 250, costPerUnit: 95, stock: 500 },
  { id: 4, name: "Fresh milk", cat: "dairy", unitLabel: "1L", unitSize: 1000, costPerUnit: 75, stock: 2000 },
  { id: 5, name: "White sugar", cat: "sugar", unitLabel: "1kg bag", unitSize: 1000, costPerUnit: 60, stock: 3000 },
  { id: 6, name: "Eggs", cat: "egg", unitLabel: "per piece", unitSize: 60, costPerUnit: 12, stock: 720 },
  { id: 7, name: "Vanilla extract", cat: "flavor", unitLabel: "50ml bottle", unitSize: 50, costPerUnit: 85, stock: 100 },
  { id: 8, name: "Instant yeast", cat: "leavening", unitLabel: "11g sachet", unitSize: 11, costPerUnit: 15, stock: 110 },
  { id: 9, name: "Cream cheese", cat: "dairy", unitLabel: "250g pack", unitSize: 250, costPerUnit: 145, stock: 250 },
  { id: 10, name: "Brown sugar", cat: "sugar", unitLabel: "1kg bag", unitSize: 1000, costPerUnit: 70, stock: 2000 },
  { id: 11, name: "Ground cinnamon", cat: "flavor", unitLabel: "50g jar", unitSize: 50, costPerUnit: 55, stock: 150 },
];

const SEED_RECIPES = [
  {
    id: 1, name: "Cinnamon Rolls", yield: 12,
    ings: [{ ingId: 1, grams: 500 }, { ingId: 3, grams: 80 }, { ingId: 5, grams: 100 }, { ingId: 10, grams: 80 }, { ingId: 11, grams: 10 }, { ingId: 8, grams: 11 }, { ingId: 4, grams: 200 }, { ingId: 6, grams: 60 }],
    overhead: { packaging: 30, electricity: 25, labor: 50 },
    variants: [{ name: "Per piece", qty: 1, price: 45 }, { name: "Half dozen", qty: 6, price: 240 }, { name: "1 dozen", qty: 12, price: 450 }],
    instructions: {
      overview: "Classic soft and fluffy cinnamon rolls with a rich brown sugar filling. Best served warm straight out of the oven.",
      steps: ["Mix warm milk, yeast, and 1 tsp sugar. Let sit 10 mins until foamy.", "Combine flour, remaining sugar, butter, and egg. Add yeast mixture and knead 8–10 mins until smooth.", "Let dough rise in a greased bowl for 1 hour or until doubled.", "Roll dough into a rectangle. Spread butter then sprinkle cinnamon and brown sugar.", "Roll tightly, slice into 12 pieces, place in greased pan.", "Let rise 30 mins. Bake at 180°C for 20–25 mins until golden brown."]
    }
  },
  {
    id: 2, name: "Cream Cheese Brownies", yield: 16,
    ings: [{ ingId: 1, grams: 200 }, { ingId: 3, grams: 150 }, { ingId: 5, grams: 250 }, { ingId: 9, grams: 250 }, { ingId: 6, grams: 120 }, { ingId: 7, grams: 10 }],
    overhead: { packaging: 20, electricity: 30, labor: 60 },
    variants: [{ name: "Per slice", qty: 1, price: 65 }, { name: "Half tray (8pcs)", qty: 8, price: 480 }, { name: "Full tray (16pcs)", qty: 16, price: 900 }],
    instructions: {
      overview: "Fudgy chocolate brownies swirled with a tangy cream cheese layer. Rich, dense, and perfectly balanced.",
      steps: ["Melt butter and mix with sugar until combined.", "Add eggs one at a time, then vanilla. Fold in flour and cocoa.", "In a separate bowl, beat cream cheese with sugar and one egg until smooth.", "Pour half the brownie batter into a greased pan. Spread cream cheese layer on top.", "Drop remaining brownie batter by spoonfuls. Swirl with a knife.", "Bake at 170°C for 30–35 mins. Cool completely before slicing."]
    }
  },
];

const SEED_ORDERS = [
  { id: 1, customer: "Maria Santos", date: "2026-05-28", notes: "Birthday gift", status: "paid", items: [{ recipeId: 1, variantIdx: 2, qty: 1 }] },
  { id: 2, customer: "Juan dela Cruz", date: "2026-05-29", notes: "", status: "unpaid", items: [{ recipeId: 2, variantIdx: 1, qty: 2 }, { recipeId: 1, variantIdx: 0, qty: 6 }] },
];

// ─── useLocalStorage hook ────────────────────────────────────────────────────
function useLocalStorage(key, seed) {
  const [val, setVal] = useState(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : seed;
    } catch { return seed; }
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }, [key, val]);
  return [val, setVal];
}

// ─── category pill ───────────────────────────────────────────────────────────
const CAT_COLORS = {
  flour: { bg: "#FAEEDA", color: "#854F0B" },
  dairy: { bg: "#E6F1FB", color: "#185FA5" },
  sugar: { bg: "#FBEAF0", color: "#993556" },
  fat:   { bg: "#EAF3DE", color: "#3B6D11" },
  egg:   { bg: "#FAECE7", color: "#993C1D" },
  flavor:{ bg: "#EEEDFE", color: "#534AB7" },
  leavening:{ bg: "#E1F5EE", color: "#085041" },
  other: { bg: "#F1EFE8", color: "#444441" },
};
const CatPill = ({ cat }) => {
  const s = CAT_COLORS[cat] || CAT_COLORS.other;
  return <span style={{ display:"inline-block", fontSize:11, padding:"2px 8px", borderRadius:20, fontWeight:500, background:s.bg, color:s.color }}>{cat.charAt(0).toUpperCase()+cat.slice(1)}</span>;
};

const StatusPill = ({ status }) => {
  const s = status === "paid" ? { bg:"#EAF3DE", color:"#3B6D11" } : { bg:"#FCEBEB", color:"#A32D2D" };
  return <span style={{ display:"inline-block", fontSize:11, padding:"2px 8px", borderRadius:20, fontWeight:500, background:s.bg, color:s.color }}>{status.charAt(0).toUpperCase()+status.slice(1)}</span>;
};

// ─── shared styles ───────────────────────────────────────────────────────────
const S = {
  input: { width:"100%", padding:"7px 10px", border:"0.5px solid #d1d5db", borderRadius:8, fontSize:13, fontFamily:"inherit", background:"#fff", color:"#111" },
  label: { display:"block", fontSize:11, color:"#6b7280", marginBottom:3 },
  btn: { padding:"7px 14px", borderRadius:8, border:"0.5px solid #d1d5db", background:"#fff", color:"#111", fontSize:13, cursor:"pointer", display:"inline-flex", alignItems:"center", gap:5, fontFamily:"inherit", whiteSpace:"nowrap" },
  btnPrimary: { padding:"7px 14px", borderRadius:8, border:"0.5px solid #0F6E56", background:"#1D9E75", color:"#fff", fontSize:13, cursor:"pointer", display:"inline-flex", alignItems:"center", gap:5, fontFamily:"inherit", whiteSpace:"nowrap" },
  btnSm: { padding:"4px 10px", borderRadius:6, border:"0.5px solid #d1d5db", background:"#fff", color:"#111", fontSize:12, cursor:"pointer", display:"inline-flex", alignItems:"center", gap:4, fontFamily:"inherit" },
  btnDanger: { padding:"4px 10px", borderRadius:6, border:"0.5px solid #fca5a5", background:"#fff", color:"#dc2626", fontSize:12, cursor:"pointer", display:"inline-flex", alignItems:"center", gap:4, fontFamily:"inherit" },
  iconBtn: { background:"none", border:"none", cursor:"pointer", padding:4, color:"#6b7280", fontSize:15, borderRadius:5 },
  card: { background:"#fff", border:"0.5px solid #e5e7eb", borderRadius:12, padding:"1rem 1.25rem", marginBottom:10 },
  statCard: { background:"#f9fafb", borderRadius:8, padding:"12px 14px" },
  overlay: { position:"fixed", inset:0, background:"rgba(0,0,0,0.4)", zIndex:50, display:"flex", alignItems:"flex-start", justifyContent:"center", paddingTop:40, overflowY:"auto" },
  modal: { background:"#fff", borderRadius:12, border:"0.5px solid #e5e7eb", padding:"1.25rem", width:"100%", maxWidth:520, margin:"0 16px 40px", position:"relative" },
  sectionTitle: { fontSize:11, fontWeight:500, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.5px", margin:"1rem 0 6px" },
  costSummary: { background:"#f9fafb", borderRadius:8, padding:"10px 12px", marginTop:8, fontSize:12 },
};

// ─── Modal wrapper ───────────────────────────────────────────────────────────
const Modal = ({ title, onClose, children }) => (
  <div style={S.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
    <div style={S.modal}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"1rem" }}>
        <h2 style={{ fontSize:15, fontWeight:500 }}>{title}</h2>
        <button style={S.iconBtn} onClick={onClose}>✕</button>
      </div>
      {children}
    </div>
  </div>
);

const ModalFooter = ({ onClose, onSave, saveLabel = "Save" }) => (
  <div style={{ display:"flex", gap:8, justifyContent:"flex-end", marginTop:"1rem", paddingTop:"1rem", borderTop:"0.5px solid #e5e7eb" }}>
    <button style={S.btn} onClick={onClose}>Cancel</button>
    <button style={S.btnPrimary} onClick={onSave}>{saveLabel}</button>
  </div>
);

const FormRow = ({ label, children, half }) => (
  <div style={{ marginBottom:10, ...(half ? {} : {}) }}>{label && <label style={S.label}>{label}</label>}{children}</div>
);

const Grid2 = ({ children }) => <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>{children}</div>;
const Grid3 = ({ children }) => <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8 }}>{children}</div>;

// ─── Stats bar ───────────────────────────────────────────────────────────────
const StatsBar = ({ stats }) => (
  <div style={{ display:"grid", gridTemplateColumns:`repeat(${stats.length}, 1fr)`, gap:10, marginBottom:"1.5rem" }}>
    {stats.map((s, i) => (
      <div key={i} style={S.statCard}>
        <div style={{ fontSize:11, color:"#6b7280", marginBottom:4 }}>{s.label}</div>
        <div style={{ fontSize:20, fontWeight:500, color: s.warn ? "#BA7517" : s.good ? "#1D9E75" : "#111" }}>{s.value}</div>
      </div>
    ))}
  </div>
);

// ═══════════════════════════════════════════════════════════════════════════════
// INGREDIENTS TAB
// ═══════════════════════════════════════════════════════════════════════════════
function IngredientsTab({ ingredients, setIngredients }) {
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [modal, setModal] = useState(null); // null | { mode: 'add'|'edit', data }
  const [form, setForm] = useState({});

  const openAdd = () => { setForm({ cat:"flour", stock:0 }); setModal({ mode:"add" }); };
  const openEdit = (ing) => { setForm({ ...ing }); setModal({ mode:"edit", id: ing.id }); };
  const closeModal = () => setModal(null);

  const save = () => {
    const { name, cat, unitLabel, unitSize, costPerUnit, stock } = form;
    if (!name || !unitSize || isNaN(Number(costPerUnit))) return alert("Please fill in all required fields.");
    if (modal.mode === "edit") {
      setIngredients(ingredients.map((i) => i.id === modal.id ? { ...i, name, cat, unitLabel, unitSize: Number(unitSize), costPerUnit: Number(costPerUnit), stock: Number(stock) || 0 } : i));
    } else {
      const newId = Math.max(0, ...ingredients.map((i) => i.id)) + 1;
      setIngredients([...ingredients, { id: newId, name, cat, unitLabel, unitSize: Number(unitSize), costPerUnit: Number(costPerUnit), stock: Number(stock) || 0 }]);
    }
    closeModal();
  };

  const del = (id) => { if (window.confirm("Delete this ingredient?")) setIngredients(ingredients.filter((i) => i.id !== id)); };

  const filtered = ingredients.filter((i) => (!search || i.name.toLowerCase().includes(search.toLowerCase())) && (!catFilter || i.cat === catFilter));
  const low = ingredients.filter((i) => i.stock < i.unitSize).length;
  const stockVal = ingredients.reduce((s, i) => s + cpg(i) * i.stock, 0);

  return (
    <div>
      <StatsBar stats={[
        { label: "Total ingredients", value: ingredients.length },
        { label: "Low stock alerts", value: low, warn: low > 0 },
        { label: "Stock value", value: fmt(stockVal) },
      ]} />

      <div style={{ display:"flex", gap:8, marginBottom:"1rem", flexWrap:"wrap" }}>
        <input style={{ ...S.input, flex:1, minWidth:140 }} placeholder="Search ingredients..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select style={{ ...S.input, flex:1, minWidth:130 }} value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="">All categories</option>
          {["flour","dairy","sugar","fat","egg","flavor","leavening","other"].map((c) => <option key={c} value={c}>{c.charAt(0).toUpperCase()+c.slice(1)}</option>)}
        </select>
        <button style={S.btnPrimary} onClick={openAdd}>+ Add ingredient</button>
      </div>

      <div style={{ border:"0.5px solid #e5e7eb", borderRadius:12, overflow:"hidden" }}>
        <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13, tableLayout:"fixed" }}>
          <thead style={{ background:"#f9fafb" }}>
            <tr>{["Name","Category","Unit","Cost/unit","Cost/g","Stock","Actions"].map((h, i) => (
              <th key={h} style={{ padding:"9px 10px", textAlign:"left", fontWeight:500, fontSize:11, color:"#6b7280", borderBottom:"0.5px solid #e5e7eb", width: i===0?"22%":i===6?"12%":"13%" }}>{h}</th>
            ))}</tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign:"center", color:"#6b7280", padding:"2rem", fontSize:13 }}>No ingredients found</td></tr>
            ) : filtered.map((ing) => {
              const isLow = ing.stock < ing.unitSize;
              return (
                <tr key={ing.id} style={{ borderBottom:"0.5px solid #e5e7eb" }}>
                  <td style={{ padding:"9px 10px", fontWeight:500 }}>{ing.name}</td>
                  <td style={{ padding:"9px 10px" }}><CatPill cat={ing.cat} /></td>
                  <td style={{ padding:"9px 10px" }}>{ing.unitLabel}</td>
                  <td style={{ padding:"9px 10px" }}>{fmt(ing.costPerUnit)}</td>
                  <td style={{ padding:"9px 10px" }}>₱{cpg(ing).toFixed(4)}</td>
                  <td style={{ padding:"9px 10px", color: isLow ? "#dc2626" : "#1D9E75", fontWeight: isLow ? 500 : 400 }}>{ing.stock.toLocaleString()}g {isLow ? "⚠" : ""}</td>
                  <td style={{ padding:"9px 10px" }}>
                    <div style={{ display:"flex", gap:4 }}>
                      <button style={S.iconBtn} onClick={() => openEdit(ing)}>✏️</button>
                      <button style={S.iconBtn} onClick={() => del(ing.id)}>🗑️</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {modal && (
        <Modal title={modal.mode === "edit" ? "Edit ingredient" : "Add ingredient"} onClose={closeModal}>
          <FormRow label="Ingredient name"><input style={S.input} value={form.name||""} onChange={(e) => setForm({...form, name:e.target.value})} placeholder="e.g. Cake flour" /></FormRow>
          <Grid2>
            <FormRow label="Category">
              <select style={S.input} value={form.cat||"flour"} onChange={(e) => setForm({...form, cat:e.target.value})}>
                {["flour","dairy","sugar","fat","egg","flavor","leavening","other"].map((c) => <option key={c} value={c}>{c.charAt(0).toUpperCase()+c.slice(1)}</option>)}
              </select>
            </FormRow>
            <FormRow label="Unit label"><input style={S.input} value={form.unitLabel||""} onChange={(e) => setForm({...form, unitLabel:e.target.value})} placeholder="e.g. 1kg bag" /></FormRow>
          </Grid2>
          <Grid2>
            <FormRow label="Unit size (g or ml)"><input style={S.input} type="number" value={form.unitSize||""} onChange={(e) => setForm({...form, unitSize:e.target.value})} placeholder="1000" /></FormRow>
            <FormRow label="Cost per unit (₱)"><input style={S.input} type="number" step="0.01" value={form.costPerUnit||""} onChange={(e) => setForm({...form, costPerUnit:e.target.value})} placeholder="65" /></FormRow>
          </Grid2>
          <FormRow label="Current stock (g or ml)"><input style={S.input} type="number" value={form.stock||""} onChange={(e) => setForm({...form, stock:e.target.value})} placeholder="5000" /></FormRow>
          <ModalFooter onClose={closeModal} onSave={save} saveLabel="Save ingredient" />
        </Modal>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// RECIPES TAB — side panel layout
// ═══════════════════════════════════════════════════════════════════════════════
const emptyRecipe = () => ({
  name: "", yield: "",
  ings: [{ ingId: null, grams: "" }],
  overhead: { packaging: 0, electricity: 0, labor: 0 },
  variants: [{ name: "", qty: "", price: "" }],
  instructions: { overview: "", steps: [""] },
});

function RecipesTab({ recipes, setRecipes, ingredients }) {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [showSteps, setShowSteps] = useState(true);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyRecipe());

  const selected = recipes.find((r) => r.id === selectedId) || null;

  const openAdd = () => { setForm(emptyRecipe()); setModal({ mode:"add" }); };
  const openEdit = (rec) => {
    setForm({ ...rec, ings: rec.ings.map((r) => ({...r})), variants: rec.variants.map((v) => ({...v})), overhead: {...rec.overhead}, instructions: { overview: rec.instructions?.overview||"", steps: rec.instructions?.steps?.length ? [...rec.instructions.steps] : [""] } });
    setModal({ mode:"edit", id: rec.id });
  };
  const closeModal = () => setModal(null);
  const del = (id) => {
    if (!window.confirm("Delete this recipe?")) return;
    setRecipes(recipes.filter((r) => r.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  // ings
  const setIng = (idx, field, val) => { const a = [...form.ings]; a[idx] = {...a[idx], [field]: field==="ingId"?Number(val):val}; setForm({...form, ings:a}); };
  const addIng = () => setForm({...form, ings:[...form.ings, {ingId: ingredients[0]?.id||null, grams:""}]});
  const removeIng = (idx) => setForm({...form, ings: form.ings.filter((_,i)=>i!==idx)});

  // variants
  const setVar = (idx, field, val) => { const a = [...form.variants]; a[idx] = {...a[idx], [field]:val}; setForm({...form, variants:a}); };
  const addVar = () => setForm({...form, variants:[...form.variants, {name:"", qty:"", price:""}]});
  const removeVar = (idx) => setForm({...form, variants: form.variants.filter((_,i)=>i!==idx)});

  // steps
  const setStep = (idx, val) => { const a = [...form.instructions.steps]; a[idx]=val; setForm({...form, instructions:{...form.instructions, steps:a}}); };
  const addStep = () => setForm({...form, instructions:{...form.instructions, steps:[...form.instructions.steps,""]}});
  const removeStep = (idx) => setForm({...form, instructions:{...form.instructions, steps: form.instructions.steps.filter((_,i)=>i!==idx)}});

  // cost preview
  const previewYield = Number(form.yield) || 1;
  const previewIngCost = form.ings.reduce((s, ri) => { const ing = ingredients.find((i) => i.id === Number(ri.ingId)); return s + (ing && ri.grams ? cpg(ing) * Number(ri.grams) : 0); }, 0);
  const previewOH = Number(form.overhead.packaging||0) + Number(form.overhead.electricity||0) + Number(form.overhead.labor||0);
  const previewBC = previewIngCost + previewOH;
  const previewCPP = previewBC / previewYield;

  const save = () => {
    if (!form.name || !form.yield) return alert("Please enter a recipe name and yield.");
    const ings = form.ings.filter((r) => r.ingId && r.grams).map((r) => ({ingId: Number(r.ingId), grams: Number(r.grams)}));
    const variants = form.variants.filter((v) => v.name && v.qty).map((v) => ({name: v.name, qty: Number(v.qty), price: Number(v.price)||0}));
    const steps = form.instructions.steps.filter((s) => s.trim());
    const rec = { name: form.name, yield: Number(form.yield), ings, overhead: { packaging: Number(form.overhead.packaging)||0, electricity: Number(form.overhead.electricity)||0, labor: Number(form.overhead.labor)||0 }, variants, instructions: { overview: form.instructions.overview, steps } };
    if (modal.mode === "edit") {
      setRecipes(recipes.map((r) => r.id === modal.id ? {...rec, id: modal.id} : r));
    } else {
      const newId = Math.max(0, ...recipes.map((r) => r.id)) + 1;
      setRecipes([...recipes, {...rec, id: newId}]);
      setSelectedId(newId);
    }
    closeModal();
  };

  const filtered = recipes.filter((r) => !search || r.name.toLowerCase().includes(search.toLowerCase()));
  const avgBC = recipes.length ? recipes.reduce((s, r) => s + batchCost(r, ingredients), 0) / recipes.length : 0;
  const totalVars = recipes.reduce((s, r) => s + r.variants.length, 0);

  // panel content
  const PanelContent = () => {
    if (!selected) return (
      <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", height:"100%", color:"#6b7280", gap:8 }}>
        <span style={{ fontSize:32 }}>📖</span>
        <span style={{ fontSize:14, fontWeight:500 }}>Select a recipe</span>
        <span style={{ fontSize:12 }}>Pick one from the list to see details</span>
      </div>
    );
    const bc = batchCost(selected, ingredients);
    const cpp = bc / selected.yield;
    const ingCost = selected.ings.reduce((s, ri) => { const ing = ingredients.find((i) => i.id === ri.ingId); return s + (ing ? cpg(ing) * ri.grams : 0); }, 0);
    const oh = selected.overhead;
    const inst = selected.instructions || { overview:"", steps:[] };
    const hasInst = inst.overview || inst.steps.length > 0;

    return (
      <div>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:"1rem" }}>
          <div>
            <div style={{ fontWeight:500, fontSize:16 }}>{selected.name}</div>
            <div style={{ fontSize:12, color:"#6b7280", marginTop:2 }}>Yield: {selected.yield} pieces per batch</div>
          </div>
          <div style={{ display:"flex", gap:6, flexShrink:0 }}>
            <button style={S.btnSm} onClick={() => openEdit(selected)}>✏️ Edit</button>
            <button style={S.btnDanger} onClick={() => del(selected.id)}>🗑️</button>
          </div>
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:8, marginBottom:"1rem" }}>
          {[["Ingredient cost", fmt(ingCost)], ["Overhead", fmt(oh.packaging+oh.electricity+oh.labor)], ["Batch cost", fmt(bc)], ["Cost/piece", fmt(cpp)]].map(([l,v]) => (
            <div key={l} style={S.statCard}><div style={{ fontSize:10, color:"#6b7280", marginBottom:2 }}>{l}</div><div style={{ fontSize:13, fontWeight:500 }}>{v}</div></div>
          ))}
        </div>

        <div style={S.sectionTitle}>Ingredients used</div>
        <div style={{ display:"flex", flexWrap:"wrap", gap:4, marginBottom:4 }}>
          {selected.ings.map((ri, i) => { const ing = ingredients.find((x) => x.id === ri.ingId); return ing ? <span key={i} style={{ fontSize:11, padding:"2px 8px", borderRadius:20, background:"#f3f4f6", border:"0.5px solid #e5e7eb", color:"#6b7280" }}>{ing.name} · {ri.grams}g</span> : null; })}
        </div>

        <div style={S.sectionTitle}>Overhead breakdown</div>
        <div style={{ fontSize:12 }}>
          {[["📦 Packaging", oh.packaging], ["⚡ Electricity", oh.electricity], ["👐 Labor", oh.labor]].map(([l,v]) => (
            <div key={l} style={{ display:"flex", justifyContent:"space-between", padding:"3px 0", color:"#6b7280" }}><span>{l}</span><span>{fmt(v)}</span></div>
          ))}
          <div style={{ display:"flex", justifyContent:"space-between", padding:"3px 0", fontWeight:500, color:"#111", borderTop:"0.5px solid #e5e7eb", marginTop:4, paddingTop:4 }}><span>Total overhead</span><span>{fmt(oh.packaging+oh.electricity+oh.labor)}</span></div>
        </div>

        <div style={S.sectionTitle}>Selling variants</div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 70px 70px 55px", gap:6, marginBottom:4 }}>
          {["Variant","Cost","Sell","Markup"].map((h) => <span key={h} style={{ fontSize:10, color:"#6b7280" }}>{h}</span>)}
        </div>
        {selected.variants.map((v, i) => {
          const cost = cpp * v.qty;
          const markup = cost > 0 ? ((v.price - cost) / cost * 100).toFixed(0) : 0;
          return (
            <div key={i} style={{ display:"grid", gridTemplateColumns:"1fr 70px 70px 55px", gap:6, padding:"5px 0", borderBottom:"0.5px solid #e5e7eb", fontSize:12 }}>
              <span style={{ fontWeight:500 }}>{v.name} <span style={{ color:"#6b7280", fontWeight:400 }}>(×{v.qty})</span></span>
              <span style={{ color:"#6b7280" }}>{fmt(cost)}</span>
              <span>{fmt(v.price)}</span>
              <span style={{ color:"#1D9E75" }}>+{markup}%</span>
            </div>
          );
        })}

        <div style={S.sectionTitle}>Baking instructions</div>
        {hasInst ? (
          <div>
            <button onClick={() => setShowSteps(!showSteps)} style={{ background:"none", border:"none", cursor:"pointer", fontSize:12, color:"#6b7280", padding:"4px 0", display:"flex", alignItems:"center", gap:4, fontFamily:"inherit", marginBottom:6 }}>
              {showSteps ? "▲ Hide" : "▼ Show"} instructions ({inst.steps.length} steps)
            </button>
            {showSteps && (
              <div>
                {inst.overview && <p style={{ fontSize:13, color:"#6b7280", lineHeight:1.6, marginBottom:10, padding:"8px 10px", background:"#f9fafb", borderRadius:8, borderLeft:"3px solid #1D9E75" }}>{inst.overview}</p>}
                {inst.steps.map((step, i) => (
                  <div key={i} style={{ display:"flex", gap:8, marginBottom:8, fontSize:13, lineHeight:1.5 }}>
                    <span style={{ minWidth:20, height:20, borderRadius:"50%", background:"#E1F5EE", color:"#085041", fontSize:10, fontWeight:500, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, marginTop:2 }}>{i+1}</span>
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <button onClick={() => openEdit(selected)} style={{ background:"none", border:"none", cursor:"pointer", fontSize:12, color:"#BA7517", padding:"4px 0", fontFamily:"inherit" }}>⚠ No instructions yet — click Edit to add</button>
        )}
      </div>
    );
  };

  return (
    <div>
      <StatsBar stats={[
        { label: "Total recipes", value: recipes.length },
        { label: "Avg batch cost", value: fmt(avgBC) },
        { label: "Total variants", value: totalVars },
      ]} />

      {/* Side panel layout */}
      <div style={{ display:"grid", gridTemplateColumns:"240px 1fr", border:"0.5px solid #e5e7eb", borderRadius:12, overflow:"hidden", minHeight:520 }}>
        {/* Sidebar */}
        <div style={{ borderRight:"0.5px solid #e5e7eb", display:"flex", flexDirection:"column", background:"#f9fafb" }}>
          <div style={{ padding:"10px 12px", borderBottom:"0.5px solid #e5e7eb", display:"flex", flexDirection:"column", gap:8 }}>
            <input style={{ ...S.input, fontSize:12, padding:"6px 8px" }} placeholder="Search recipes..." value={search} onChange={(e) => setSearch(e.target.value)} />
            <button style={{ ...S.btnPrimary, justifyContent:"center", fontSize:12, padding:"6px 10px" }} onClick={openAdd}>+ New recipe</button>
          </div>
          <div style={{ flex:1, overflowY:"auto" }}>
            {filtered.length === 0 && <div style={{ padding:"1rem", textAlign:"center", color:"#6b7280", fontSize:12 }}>No recipes found</div>}
            {filtered.map((r) => {
              const bc = batchCost(r, ingredients);
              const cpp = (bc / r.yield).toFixed(2);
              const isActive = r.id === selectedId;
              return (
                <div key={r.id} onClick={() => { setSelectedId(r.id); setShowSteps(true); }} style={{ padding:"10px 12px", borderBottom:"0.5px solid #e5e7eb", cursor:"pointer", borderLeft: isActive ? "2px solid #1D9E75" : "2px solid transparent", background: isActive ? "#fff" : "transparent" }}>
                  <div style={{ fontWeight:500, fontSize:13 }}>{r.name}</div>
                  <div style={{ fontSize:11, color:"#6b7280", marginTop:2 }}>{r.yield} pcs · {r.variants.length} variants</div>
                  <div style={{ fontSize:11, color:"#1D9E75", fontWeight:500 }}>₱{cpp}/pc batch cost</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Panel */}
        <div style={{ padding:"1.25rem", overflowY:"auto", background:"#fff" }}>
          <PanelContent />
        </div>
      </div>

      {modal && (
        <Modal title={modal.mode==="edit" ? "Edit recipe" : "Add recipe"} onClose={closeModal}>
          <Grid2>
            <FormRow label="Recipe name"><input style={S.input} value={form.name} onChange={(e) => setForm({...form,name:e.target.value})} placeholder="e.g. Cinnamon Rolls" /></FormRow>
            <FormRow label="Yield (pieces per batch)"><input style={S.input} type="number" value={form.yield} onChange={(e) => setForm({...form,yield:e.target.value})} placeholder="12" /></FormRow>
          </Grid2>

          <div style={S.sectionTitle}>Ingredients</div>
          {form.ings.map((ri, idx) => {
            const ing = ingredients.find((i) => i.id === Number(ri.ingId));
            const ingCostPreview = ing && ri.grams ? (cpg(ing) * Number(ri.grams)).toFixed(2) : null;
            return (
              <div key={idx} style={{ display:"grid", gridTemplateColumns:"1fr 90px 60px 24px", gap:6, alignItems:"center", marginBottom:6 }}>
                <select style={S.input} value={ri.ingId||""} onChange={(e) => setIng(idx,"ingId",e.target.value)}>
                  {ingredients.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
                <input style={S.input} type="number" value={ri.grams} onChange={(e) => setIng(idx,"grams",e.target.value)} placeholder="grams" />
                <span style={{ fontSize:11, color:"#6b7280" }}>{ingCostPreview ? `₱${ingCostPreview}` : ""}</span>
                <button style={S.iconBtn} onClick={() => removeIng(idx)}>✕</button>
              </div>
            );
          })}
          <button style={{...S.btnSm, marginBottom:8}} onClick={addIng}>+ Add ingredient</button>

          <div style={S.sectionTitle}>Overhead per batch</div>
          <Grid3>
            <FormRow label="Packaging (₱)"><input style={S.input} type="number" step="0.01" value={form.overhead.packaging} onChange={(e) => setForm({...form, overhead:{...form.overhead,packaging:e.target.value}})} /></FormRow>
            <FormRow label="Electricity (₱)"><input style={S.input} type="number" step="0.01" value={form.overhead.electricity} onChange={(e) => setForm({...form, overhead:{...form.overhead,electricity:e.target.value}})} /></FormRow>
            <FormRow label="Labor (₱)"><input style={S.input} type="number" step="0.01" value={form.overhead.labor} onChange={(e) => setForm({...form, overhead:{...form.overhead,labor:e.target.value}})} /></FormRow>
          </Grid3>

          <div style={S.costSummary}>
            {[["Ingredient cost", fmt(previewIngCost)], ["Overhead", fmt(previewOH)], ["Batch cost", fmt(previewBC)], ["Cost per piece", fmt(previewCPP)]].map(([l,v]) => (
              <div key={l} style={{ display:"flex", justifyContent:"space-between", padding:"2px 0", fontSize:12, color: l.includes("Batch")||l.includes("piece") ? "#111" : "#6b7280", fontWeight: l.includes("Batch")||l.includes("piece") ? 500 : 400 }}><span>{l}</span><span>{v}</span></div>
            ))}
          </div>

          <div style={S.sectionTitle}>Selling variants</div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 70px 80px 55px 24px", gap:6, marginBottom:4 }}>
            {["Variant","Qty","Sell price","Markup",""].map((h) => <span key={h} style={{ fontSize:11, color:"#6b7280" }}>{h}</span>)}
          </div>
          {form.variants.map((v, idx) => {
            const cost = previewCPP * Number(v.qty||0);
            const markup = cost > 0 ? ((Number(v.price||0)-cost)/cost*100).toFixed(0) : null;
            return (
              <div key={idx} style={{ display:"grid", gridTemplateColumns:"1fr 70px 80px 55px 24px", gap:6, alignItems:"center", marginBottom:6 }}>
                <input style={S.input} value={v.name} onChange={(e) => setVar(idx,"name",e.target.value)} placeholder="e.g. Per piece" />
                <input style={S.input} type="number" value={v.qty} onChange={(e) => setVar(idx,"qty",e.target.value)} placeholder="qty" />
                <input style={S.input} type="number" value={v.price} onChange={(e) => setVar(idx,"price",e.target.value)} placeholder="₱ sell" />
                <span style={{ fontSize:11, color:"#1D9E75" }}>{markup !== null && v.price ? `+${markup}%` : ""}</span>
                <button style={S.iconBtn} onClick={() => removeVar(idx)}>✕</button>
              </div>
            );
          })}
          <button style={{...S.btnSm, marginBottom:8}} onClick={addVar}>+ Add variant</button>

          <div style={S.sectionTitle}>🍞 Baking instructions</div>
          <FormRow label="Overview / intro">
            <textarea style={{...S.input, resize:"vertical", minHeight:70, lineHeight:1.5}} value={form.instructions.overview} onChange={(e) => setForm({...form, instructions:{...form.instructions,overview:e.target.value}})} placeholder="Briefly describe the recipe, key tips, or anything the baker should know before starting..." />
          </FormRow>
          <div style={{ fontSize:11, color:"#6b7280", marginBottom:6 }}>Steps</div>
          {form.instructions.steps.map((step, idx) => (
            <div key={idx} style={{ display:"flex", gap:8, alignItems:"flex-start", marginBottom:8 }}>
              <span style={{ minWidth:22, height:22, borderRadius:"50%", background:"#E1F5EE", color:"#085041", fontSize:11, fontWeight:500, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, marginTop:6 }}>{idx+1}</span>
              <textarea style={{...S.input, flex:1, resize:"vertical", minHeight:48, lineHeight:1.5}} value={step} onChange={(e) => setStep(idx,e.target.value)} placeholder="Describe this step..." />
              <button style={{...S.iconBtn, marginTop:6}} onClick={() => removeStep(idx)}>✕</button>
            </div>
          ))}
          <button style={{...S.btnSm, marginBottom:8}} onClick={addStep}>+ Add step</button>

          <ModalFooter onClose={closeModal} onSave={save} saveLabel="Save recipe" />
        </Modal>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ORDERS TAB
// ═══════════════════════════════════════════════════════════════════════════════
const emptyOrder = () => ({ customer:"", date: new Date().toISOString().split("T")[0], notes:"", status:"unpaid", items:[{recipeId:null, variantIdx:0, qty:1}] });

function OrdersTab({ orders, setOrders, recipes }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyOrder());

  const openAdd = () => { setForm({...emptyOrder(), items:[{recipeId: recipes[0]?.id||null, variantIdx:0, qty:1}]}); setModal({mode:"add"}); };
  const openEdit = (ord) => { setForm({...ord, items: ord.items.map((i)=>({...i}))}); setModal({mode:"edit",id:ord.id}); };
  const closeModal = () => setModal(null);
  const togglePaid = (id) => setOrders(orders.map((o) => o.id===id ? {...o, status: o.status==="paid"?"unpaid":"paid"} : o));
  const del = (id) => { if (window.confirm("Delete this order?")) setOrders(orders.filter((o) => o.id !== id)); };

  const setItem = (idx, field, val) => { const a = [...form.items]; a[idx]={...a[idx],[field]: field==="recipeId"||field==="variantIdx"||field==="qty" ? Number(val) : val}; if(field==="recipeId") a[idx].variantIdx=0; setForm({...form,items:a}); };
  const addItem = () => setForm({...form, items:[...form.items,{recipeId:recipes[0]?.id||null,variantIdx:0,qty:1}]});
  const removeItem = (idx) => setForm({...form, items:form.items.filter((_,i)=>i!==idx)});

  const save = () => {
    if (!form.customer) return alert("Please enter a customer name.");
    if (!form.items.length) return alert("Please add at least one item.");
    const ord = { customer:form.customer, date:form.date, notes:form.notes, status:form.status, items:form.items.filter((it)=>it.recipeId) };
    if (modal.mode==="edit") {
      setOrders(orders.map((o) => o.id===modal.id ? {...ord,id:modal.id} : o));
    } else {
      const newId = Math.max(0, ...orders.map((o) => o.id)) + 1;
      setOrders([...orders, {...ord,id:newId}]);
    }
    closeModal();
  };

  const formTotal = form.items.reduce((s,it)=>{ const r=recipes.find((x)=>x.id===it.recipeId); const v=r&&r.variants[it.variantIdx]; return s+(v?v.price*(it.qty||1):0); },0);

  const filtered = orders.filter((o) => (!search||o.customer.toLowerCase().includes(search.toLowerCase()))&&(!statusFilter||o.status===statusFilter));
  const totalRev = orders.reduce((s,o)=>s+orderTotal(o,recipes),0);
  const totalUnpaid = orders.filter((o)=>o.status==="unpaid").reduce((s,o)=>s+orderTotal(o,recipes),0);

  return (
    <div>
      <StatsBar stats={[
        { label:"Total orders", value:orders.length },
        { label:"Total revenue", value:fmt(totalRev), good:true },
        { label:"Unpaid", value:fmt(totalUnpaid), warn: totalUnpaid > 0 },
      ]} />

      <div style={{ display:"flex", gap:8, marginBottom:"1rem", flexWrap:"wrap" }}>
        <input style={{...S.input, flex:1, minWidth:140}} placeholder="Search by customer..." value={search} onChange={(e)=>setSearch(e.target.value)} />
        <select style={{...S.input, flex:1, minWidth:130}} value={statusFilter} onChange={(e)=>setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          <option value="paid">Paid</option>
          <option value="unpaid">Unpaid</option>
        </select>
        <button style={S.btnPrimary} onClick={openAdd}>+ Add order</button>
      </div>

      <div style={{ border:"0.5px solid #e5e7eb", borderRadius:12, overflow:"hidden" }}>
        <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13, tableLayout:"fixed" }}>
          <thead style={{ background:"#f9fafb" }}>
            <tr>{["Customer","Date","Items","Total","Status","Actions"].map((h, i) => (
              <th key={h} style={{ padding:"9px 10px", textAlign:"left", fontWeight:500, fontSize:11, color:"#6b7280", borderBottom:"0.5px solid #e5e7eb", width: i===0?"16%":i===1?"12%":i===2?"30%":i===3?"13%":i===4?"12%":"17%" }}>{h}</th>
            ))}</tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign:"center", color:"#6b7280", padding:"2rem", fontSize:13 }}>No orders yet</td></tr>
            ) : filtered.map((ord) => {
              const total = orderTotal(ord, recipes);
              const itemStr = ord.items.map((it)=>{ const r=recipes.find((x)=>x.id===it.recipeId); const v=r&&r.variants[it.variantIdx]; return r&&v?`${it.qty}× ${r.name} (${v.name})`:"?"; }).join(", ");
              return (
                <tr key={ord.id} style={{ borderBottom:"0.5px solid #e5e7eb" }}>
                  <td style={{ padding:"9px 10px", fontWeight:500 }}>{ord.customer}</td>
                  <td style={{ padding:"9px 10px" }}>{ord.date}</td>
                  <td style={{ padding:"9px 10px", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{itemStr}</td>
                  <td style={{ padding:"9px 10px" }}>{fmt(total)}</td>
                  <td style={{ padding:"9px 10px" }}><StatusPill status={ord.status} /></td>
                  <td style={{ padding:"9px 10px" }}>
                    <div style={{ display:"flex", gap:4 }}>
                      <button style={S.iconBtn} title="Toggle paid" onClick={()=>togglePaid(ord.id)}>✅</button>
                      <button style={S.iconBtn} onClick={()=>openEdit(ord)}>✏️</button>
                      <button style={S.iconBtn} onClick={()=>del(ord.id)}>🗑️</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {modal && (
        <Modal title={modal.mode==="edit"?"Edit order":"Add order"} onClose={closeModal}>
          <Grid2>
            <FormRow label="Customer name"><input style={S.input} value={form.customer} onChange={(e)=>setForm({...form,customer:e.target.value})} placeholder="e.g. Maria Santos" /></FormRow>
            <FormRow label="Date"><input style={S.input} type="date" value={form.date} onChange={(e)=>setForm({...form,date:e.target.value})} /></FormRow>
          </Grid2>
          <div style={S.sectionTitle}>Order items</div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 60px 24px", gap:6, marginBottom:4 }}>
            {["Recipe","Variant","Qty",""].map((h)=><span key={h} style={{ fontSize:11, color:"#6b7280" }}>{h}</span>)}
          </div>
          {form.items.map((it, idx) => {
            const r = recipes.find((x)=>x.id===it.recipeId);
            return (
              <div key={idx} style={{ display:"grid", gridTemplateColumns:"1fr 1fr 60px 24px", gap:6, alignItems:"center", marginBottom:6 }}>
                <select style={S.input} value={it.recipeId||""} onChange={(e)=>setItem(idx,"recipeId",e.target.value)}>
                  {recipes.map((rx)=><option key={rx.id} value={rx.id}>{rx.name}</option>)}
                </select>
                <select style={S.input} value={it.variantIdx} onChange={(e)=>setItem(idx,"variantIdx",e.target.value)}>
                  {r ? r.variants.map((v,vi)=><option key={vi} value={vi}>{v.name} — {fmt(v.price)}</option>) : <option>—</option>}
                </select>
                <input style={S.input} type="number" min="1" value={it.qty} onChange={(e)=>setItem(idx,"qty",e.target.value)} />
                <button style={S.iconBtn} onClick={()=>removeItem(idx)}>✕</button>
              </div>
            );
          })}
          <button style={{...S.btnSm, marginBottom:8}} onClick={addItem}>+ Add item</button>
          <div style={S.costSummary}>
            <div style={{ display:"flex", justifyContent:"space-between", fontWeight:500, fontSize:12 }}><span>Order total</span><span>{fmt(formTotal)}</span></div>
          </div>
          <Grid2>
            <FormRow label="Status">
              <select style={S.input} value={form.status} onChange={(e)=>setForm({...form,status:e.target.value})}>
                <option value="unpaid">Unpaid</option>
                <option value="paid">Paid</option>
              </select>
            </FormRow>
            <FormRow label="Notes (optional)"><input style={S.input} value={form.notes} onChange={(e)=>setForm({...form,notes:e.target.value})} placeholder="e.g. Birthday, pickup 3pm" /></FormRow>
          </Grid2>
          <ModalFooter onClose={closeModal} onSave={save} saveLabel="Save order" />
        </Modal>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// APP ROOT
// ═══════════════════════════════════════════════════════════════════════════════
export default function App() {
  const [ingredients, setIngredients] = useLocalStorage("bb_ingredients", SEED_INGREDIENTS);
  const [recipes, setRecipes] = useLocalStorage("bb_recipes", SEED_RECIPES);
  const [orders, setOrders] = useLocalStorage("bb_orders", SEED_ORDERS);
  const [tab, setTab] = useState("ingredients");

  const tabs = [
    { key:"ingredients", label:"🧂 Ingredients" },
    { key:"recipes", label:"📖 Recipes" },
    { key:"orders", label:"📋 Orders" },
  ];

  return (
    <div style={{ maxWidth:900, margin:"0 auto", padding:"1.5rem 1rem", fontFamily:"system-ui, sans-serif", color:"#111", minHeight:"100vh", background:"#fafafa" }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"1.5rem", flexWrap:"wrap", gap:10 }}>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <span style={{ fontSize:22 }}>🍞</span>
          <span style={{ fontSize:18, fontWeight:500 }}>BakeBase</span>
          <span style={{ fontSize:11, background:"#E1F5EE", color:"#085041", padding:"3px 10px", borderRadius:20, fontWeight:500 }}>micro bakery</span>
        </div>
        <div style={{ display:"flex", gap:4, background:"#f3f4f6", padding:4, borderRadius:8 }}>
          {tabs.map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)} style={{ padding:"6px 14px", borderRadius:6, border: tab===t.key ? "0.5px solid #e5e7eb" : "none", background: tab===t.key ? "#fff" : "none", fontWeight: tab===t.key ? 500 : 400, fontSize:13, cursor:"pointer", color: tab===t.key ? "#111" : "#6b7280", fontFamily:"inherit" }}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "ingredients" && <IngredientsTab ingredients={ingredients} setIngredients={setIngredients} />}
      {tab === "recipes" && <RecipesTab recipes={recipes} setRecipes={setRecipes} ingredients={ingredients} />}
      {tab === "orders" && <OrdersTab orders={orders} setOrders={setOrders} recipes={recipes} />}
    </div>
  );
}
