"use client";

import { Lock, Pencil, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Card, Chip, HeroCard, IconTile } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  api,
  useAction,
  useBoxes,
  useCustomPets,
  useMonthlyReport,
  useMovements,
  usePets,
  useProposals,
  useRules,
  useStatus,
  useSubscriptions,
  useTools,
} from "@/core/hooks/use-belopets";
import { formatUSDShort } from "@/core/format";
import { PET_GRADIENTS } from "@/core/pets";
import type { CustomPet, Pet, PetMode, WorkerPetType } from "@/core/types";
import { CreatePetDialog } from "@/features/pets/create-pet-dialog";
import { PetDetails } from "@/features/pets/pet-details";
import { PetHeroCard } from "@/features/pets/pet-hero-card";
import { PetPermissions } from "@/features/pets/pet-permissions";
import { MODE_LABELS, ruleSummary } from "@/features/pets/rule-summary";

function useNotify() {
  const run = useAction();
  return (fn: () => Promise<unknown>, ok?: string) =>
    run(async () => {
      try {
        await fn();
        if (ok) toast.success(ok);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Algo salió mal.");
      }
    });
}

function CustomPetCard({ pet, paused, animDelay = 0 }: { pet: CustomPet; paused: boolean; animDelay?: number }) {
  const { data: tools = [] } = useTools();
  const notify = useNotify();
  const chosen = tools.filter((t) => pet.tools.includes(t.id));
  const on = pet.enabled && !paused;

  return (
    <div className="flex flex-col gap-3">
      <HeroCard
        gradient={PET_GRADIENTS.belo}
        image={pet.icon}
        grayscale={paused}
        animDelay={animDelay}
      >
        <div className="flex items-center gap-2">
          <h2 className="text-[22px] leading-tight font-bold">{pet.name}</h2>
          <Chip tone={on ? "glass" : "glassDark"} size="sm">
            {on ? "Activo" : "Pausado"}
          </Chip>
        </div>
        <p className="mt-0.5 text-sm font-medium text-white/90 text-pretty">
          {pet.job}
        </p>
        <p className="mt-3 flex items-baseline gap-1.5">
          <span className="text-amount text-3xl leading-none">
            {chosen.length}
          </span>
          <span className="text-sm font-semibold text-white/90">
            {chosen.length === 1 ? "herramienta" : "herramientas"}
          </span>
        </p>
        <p className="mt-auto flex items-center gap-1.5 pt-3 text-xs font-semibold text-white/90">
          <ShieldCheck className="size-3.5 shrink-0" aria-hidden />
          {pet.maxPerMove > 0
            ? `Tope ${formatUSDShort(pet.maxPerMove)} por movimiento`
            : "Solo lectura · no mueve dinero"}
        </p>
      </HeroCard>
      <PetDetails
        can={chosen.map((t) => t.name)}
        cannot={[
          pet.maxPerMove > 0
            ? "Nunca mueve dinero sin tu aprobación"
            : "No mueve dinero",
          "No usa herramientas fuera de su lista",
        ]}
        limit={pet.maxPerMove}
        mode={pet.mode}
        rule={`${chosen.length === 1 ? "Usa solo 1 herramienta" : `Usa solo sus ${chosen.length} herramientas`}, modo ${MODE_LABELS[pet.mode].toLowerCase()}`}
        enabled={pet.enabled}
        onToggle={() => notify(() => api.toggleCustomPet(pet.id))}
        onModeChange={(mode: PetMode) =>
          notify(
            () => api.updateCustomPet(pet.id, { mode }),
            `${pet.name} ahora está en modo ${MODE_LABELS[mode]}.`,
          )
        }
        footerExtra={
          <>
            <CreatePetDialog
              pet={pet}
              trigger={
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-foreground"
                >
                  <Pencil aria-hidden />
                  Editar
                </Button>
              }
            />
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-danger"
              onClick={() =>
                notify(
                  () => api.deleteCustomPet(pet.id),
                  `${pet.name} ya no trabaja para ti.`,
                )
              }
            >
              <Trash2 aria-hidden />
              Quitar
            </Button>
          </>
        }
      />
    </div>
  );
}

/** Lo que tus pets ya hicieron este mes: que se vea que trabajan, no solo que existen. */
function MonthStrip() {
  const { data: report } = useMonthlyReport()
  const { data: subs = [] } = useSubscriptions()
  if (!report) return null
  const { totals } = report
  return (
    <Card padding="lg" aria-label="Lo que tus pets hicieron este mes">
      <p className="font-semibold">Este mes tus pets</p>
      <ul className="mt-3 flex flex-col gap-2.5 text-sm">
        <li className="flex items-center gap-2.5">
          <IconTile icon="taxie" size="sm" />
          <span className="min-w-0">
            <span className="font-semibold">Taxie</span>
            <span className="text-muted-foreground"> separó {formatUSDShort(totals.taxesSaved)} para impuestos</span>
          </span>
        </li>
        <li className="flex items-center gap-2.5">
          <IconTile icon="piggie" size="sm" />
          <span className="min-w-0">
            <span className="font-semibold">Piggie</span>
            <span className="text-muted-foreground">
              {' '}puso {formatUSDShort(totals.yieldMoved)} a rendir y ganó {formatUSDShort(totals.yieldEarnedEstimate)} estimado
            </span>
          </span>
        </li>
        <li className="flex items-center gap-2.5">
          <IconTile icon="spike" size="sm" />
          <span className="min-w-0">
            <span className="font-semibold">Spike</span>
            <span className="text-muted-foreground">
              {' '}vigila {subs.length} {subs.length === 1 ? 'suscripción' : 'suscripciones'} y frenó {formatUSDShort(totals.subscriptionsSaved)}
            </span>
          </span>
        </li>
      </ul>
    </Card>
  )
}

export function PetsGrid() {
  const { data: pets = [] } = usePets();
  const { data: customPets = [] } = useCustomPets();
  const { data: rules } = useRules();
  const { data: proposals = [] } = useProposals();
  const { data: boxes = [] } = useBoxes();
  const { data: subs = [] } = useSubscriptions();
  const { data: movements = [] } = useMovements();
  const { data: status } = useStatus();
  const notify = useNotify();
  const paused = Boolean(status?.paused);

  const boxAmount = (id: string) => boxes.find((b) => b.id === id)?.amount ?? 0;
  const keyData: Record<
    WorkerPetType,
    { value: number; label: string; format?: "int" }
  > = {
    piggie: { value: boxAmount("rendimiento"), label: "rindiendo" },
    taxie: { value: boxAmount("impuestos"), label: "separados" },
    spike: {
      value: subs.length,
      label: "suscripciones vigiladas",
      format: "int",
    },
    pulpi: {
      value: movements.length,
      label: "movimientos organizados",
      format: "int",
    },
  };

  const workers = pets.filter(
    (p): p is Pet & { type: WorkerPetType } => p.type !== "auditor",
  );
  const auditor = pets.find((p) => p.type === "auditor");

  return (
    <div className="flex flex-col gap-8">
      <MonthStrip />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {workers.map((pet, i) => (
          <div key={pet.type} className="flex flex-col gap-3">
            <PetHeroCard
              type={pet.type}
              name={pet.name}
              job={pet.job}
              keyValue={keyData[pet.type].value}
              keyLabel={keyData[pet.type].label}
              keyFormat={keyData[pet.type].format === "int" ? "int" : "usd"}
              active={pet.enabled}
              paused={paused}
              limit={pet.maxPerMove}
              animDelay={i * 0.45}
              pendingCount={
                proposals.filter(
                  (p) => p.petType === pet.type && p.status === "pending",
                ).length
              }
              level={pet.level}
              streakWeeks={pet.streakWeeks}
            />
            <PetDetails
              can={pet.can}
              cannot={pet.cannot}
              limit={pet.maxPerMove}
              mode={pet.mode}
              rule={ruleSummary(pet.type, rules)}
              enabled={pet.enabled}
              configureHref={pet.type === 'pulpi' ? undefined : `/configuracion#${pet.type}`}
              permissions={pet.locked ? undefined : <PetPermissions pet={pet} />}
              onToggle={() =>
                notify(async () => {
                  const p = await api.togglePet(pet.type);
                  toast(
                    p.enabled
                      ? `${p.name} está encendido.`
                      : `${p.name} está apagado. No propondrá nada.`,
                  );
                })
              }
              onModeChange={(mode: PetMode) =>
                notify(
                  () => api.updatePet(pet.type, { mode }),
                  `${pet.name} ahora está en modo ${MODE_LABELS[mode]}.`,
                )
              }
            />
          </div>
        ))}
        {customPets.map((pet, i) => (
          <CustomPetCard key={pet.id} pet={pet} paused={paused} animDelay={(workers.length + i) * 0.45} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {auditor ? (
          <Card padding="lg" className="flex items-start gap-4">
            <IconTile icon="auditor" size="lg" />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold">Auditor</h2>
                <Chip tone="auditor" size="sm" icon={<Lock aria-hidden />}>
                  Siempre activo
                </Chip>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {auditor.description}
              </p>
            </div>
          </Card>
        ) : null}
        <CreatePetDialog
          trigger={
            <button
              type="button"
              className="flex items-center gap-4 rounded-2xl border border-dashed border-border p-5 text-left text-muted-foreground outline-none transition-colors hover:border-primary/60 hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/60"
            >
              <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-tile text-primary">
                <Plus className="size-6" aria-hidden />
              </span>
              <span>
                <span className="block font-semibold text-foreground">
                  Crea tu propio Belopet
                </span>
                <span className="block text-sm">
                  Elige su ícono, ponle nombre y elige qué herramientas puede
                  usar.
                </span>
              </span>
            </button>
          }
        />
      </div>
    </div>
  );
}
