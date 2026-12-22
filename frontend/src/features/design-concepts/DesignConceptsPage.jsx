import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { CONCEPT_METADATA, SURFACE_METADATA } from "./conceptData";
import { CivicLedgerConcept } from "./CivicLedgerConcept";
import { StudioMonolithConcept } from "./StudioMonolithConcept";
import { WarmAtelierConcept } from "./WarmAtelierConcept";

export default function DesignConceptsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const rawConcept = searchParams.get("concept") || "civic-ledger";
  const rawSurface = searchParams.get("surface") || "landing";
  const standalone = searchParams.get("standalone") === "1";

  const concept = CONCEPT_METADATA.some((c) => c.id === rawConcept)
    ? rawConcept
    : "civic-ledger";
  const surface = SURFACE_METADATA.some((s) => s.id === rawSurface)
    ? rawSurface
    : "landing";

  useEffect(() => {
    const cName =
      CONCEPT_METADATA.find((c) => c.id === concept)?.name || concept;
    const sName =
      SURFACE_METADATA.find((s) => s.id === surface)?.label || surface;
    document.title = `${cName} — ${sName} | Prashikshan Design Concepts`;
  }, [concept, surface]);

  function updateParam(key, value) {
    const next = new URLSearchParams(searchParams);
    next.set(key, value);
    setSearchParams(next);
  }

  function renderConcept() {
    if (concept === "studio-monolith") {
      return <StudioMonolithConcept surface={surface} />;
    }
    if (concept === "warm-atelier") {
      return <WarmAtelierConcept surface={surface} />;
    }
    return <CivicLedgerConcept surface={surface} />;
  }

  return (
    <div className="min-h-screen">
      {!standalone ? (
        <aside
          aria-label="Design concept switcher"
          className="border-b border-[#E2E8F0] bg-white px-4 py-3 text-[#182230]"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#475569]">
                Concept:
              </span>
              {CONCEPT_METADATA.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => updateParam("concept", item.id)}
                  aria-pressed={concept === item.id}
                  className={`min-h-8 rounded-md px-3 py-1 text-xs font-semibold ui-transition ${
                    concept === item.id
                      ? "bg-[#182230] text-white"
                      : "border border-[#E2E8F0] bg-[#F7F8FA] text-[#182230] hover:bg-[#E2E8F0]"
                  }`}
                >
                  {item.name}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#475569]">
                Surface:
              </span>
              {SURFACE_METADATA.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => updateParam("surface", item.id)}
                  aria-pressed={surface === item.id}
                  className={`min-h-8 rounded-md px-3 py-1 text-xs font-semibold ui-transition ${
                    surface === item.id
                      ? "bg-[#2457D6] text-white"
                      : "border border-[#E2E8F0] bg-white text-[#182230] hover:bg-[#F7F8FA]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </aside>
      ) : null}

      {renderConcept()}
    </div>
  );
}
