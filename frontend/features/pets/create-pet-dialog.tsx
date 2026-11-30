"use client";

import { Eye, ImagePlus, Plus, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { toast } from "sonner";
import {
  CheckRow,
  ChoiceChips,
  Chip,
  Field,
  Overline,
  Stepper,
} from "@/components/common";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatUSDShort } from "@/core/format";
import { api, useAction, useTools } from "@/core/hooks/use-belopets";
import type { CustomPet, PetMode } from "@/core/types";
import { MODE_LABELS } from "@/features/pets/rule-summary";
import { cn } from "@/lib/utils";

/** Uploading a custom image is hidden for now (backend caps `img` at 500 chars). Flip to re-enable. */
const ALLOW_UPLOAD = false;
const MAX_ICON_BYTES = 1024 * 1024;
const MODES = ["cauteloso", "equilibrado", "intenso"] as const;

const ANIMALS = [
  "🐶",
  "🐱",
  "🦊",
  "🐻",
  "🐼",
  "🐨",
  "🐯",
  "🦁",
  "🐷",
  "🐸",
  "🐵",
  "🐰",
  "🐹",
  "🐔",
  "🐧",
  "🦉",
  "🦄",
  "🐝",
  "🦋",
  "🐢",
  "🐙",
  "🦀",
  "🐬",
  "🐳",
  "🦈",
  "🐘",
  "🦒",
  "🦔",
  "🦦",
  "🦥",
  "🐿️",
  "🦜",
] as const;
const BOTS = [
  "🤖",
  "👾",
  "🦾",
  "🛸",
  "👽",
  "🧠",
  "⚙️",
  "🔮",
  "💡",
  "🚀",
  "🛰️",
  "🧩",
] as const;

/** Turns an emoji into an SVG data URL so cards render it like any other icon image. */
export const emojiIcon = (emoji: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text x="50" y="56" font-size="80" text-anchor="middle" dominant-baseline="middle">${emoji}</text></svg>`,
  )}`;

type IconSource = "emoji" | "upload";

const EMPTY = {
  name: "",
  job: "",
  iconSource: "emoji" as IconSource,
  emoji: "🤖",
  upload: "",
  tools: [] as string[],
  maxPerMove: 100,
  mode: "cauteloso" as PetMode,
};

/** Rebuilds the form from a saved pet: emoji icons are decoded back from their SVG. */
function formFromPet(pet: CustomPet): typeof EMPTY {
  const svgPrefix = "data:image/svg+xml,";
  const emoji = pet.icon.startsWith(svgPrefix)
    ? decodeURIComponent(pet.icon.slice(svgPrefix.length)).match(
        /<text[^>]*>(.+)<\/text>/,
      )?.[1]
    : undefined;
  return {
    name: pet.name,
    job: pet.job === "Mi Belopet" ? "" : pet.job,
    iconSource: emoji ? "emoji" : "upload",
    emoji: emoji ?? "🤖",
    upload: emoji ? "" : pet.icon,
    tools: pet.tools,
    maxPerMove: pet.maxPerMove || 100,
    mode: pet.mode,
  };
}

/**
 * "Crear mi Belopet": icon (emoji or uploaded image) + name + tools from the catalog.
 * Pass `pet` to edit an existing custom Belopet with the same form.
 */
export function CreatePetDialog({
  trigger,
  pet: editing,
}: {
  trigger?: React.ReactElement;
  pet?: CustomPet;
}) {
  const { data: tools = [], error: toolsError } = useTools();
  const run = useAction();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof typeof EMPTY>(
    key: K,
    value: (typeof EMPTY)[K],
  ) => setForm((f) => ({ ...f, [key]: value }));
  const toggleTool = (id: string) =>
    set(
      "tools",
      form.tools.includes(id)
        ? form.tools.filter((t) => t !== id)
        : [...form.tools, id],
    );

  const onFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/"))
      return toast.error("Elige una imagen (PNG, JPG o SVG).");
    if (file.size > MAX_ICON_BYTES)
      return toast.error("La imagen pesa más de 1 MB.");
    const reader = new FileReader();
    reader.onload = () =>
      setForm((f) => ({
        ...f,
        upload: String(reader.result),
        iconSource: "upload",
      }));
    reader.readAsDataURL(file);
  };

  const icon =
    form.iconSource === "upload" && form.upload
      ? form.upload
      : emojiIcon(form.emoji);
  /** Sin sesión el backend no devuelve las herramientas: hay que entrar primero. */
  const needsSession =
    toolsError instanceof Error &&
    /Entra con tu cuenta/i.test(toolsError.message);
  const movesMoney = tools.some(
    (t) => t.movesMoney && form.tools.includes(t.id),
  );
  const canSave =
    form.name.trim().length > 0 && form.tools.length > 0 && !saving;

  const save = () =>
    run(async () => {
      setSaving(true);
      try {
        const { name, job, tools: chosen, maxPerMove, mode } = form;
        const data = {
          name,
          job,
          tools: chosen,
          maxPerMove: movesMoney ? maxPerMove : 0,
          mode,
          icon,
        };
        if (editing) {
          const pet = await api.updateCustomPet(editing.id, data);
          toast.success(`Guardamos los cambios de ${pet.name}.`);
        } else {
          const pet = await api.createCustomPet(data);
          toast.success(
            `${pet.name} ya trabaja para ti. Nunca moverá dinero sin tu sí.`,
          );
        }
        setForm(EMPTY);
        setOpen(false);
      } catch (e) {
        toast.error(
          e instanceof Error ? e.message : "No se pudo guardar tu Belopet.",
        );
      } finally {
        setSaving(false);
      }
    });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setForm(editing ? formFromPet(editing) : EMPTY);
        setOpen(next);
      }}
    >
      <DialogTrigger
        render={
          trigger ?? (
            <Button size="lg">
              <Plus aria-hidden />
              Crear mi Belopet
            </Button>
          )
        }
      />
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl border border-border bg-card p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-section">
            {editing ? `Editar a ${editing.name}` : "Crea tu Belopet"}
          </DialogTitle>
          <DialogDescription>
            Elige su ícono, su nombre y qué herramientas puede usar. Igual que
            los demás, nunca mueve dinero sin tu aprobación.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-5">
          {/* icon + name */}
          <div className="flex items-start gap-4">
            <span
              aria-hidden
              className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl p-2"
              style={{
                backgroundImage: "linear-gradient(315deg, #7C3AED, #5D18D1)",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={icon} alt="" className="size-full object-contain" />
            </span>
            <div className="flex flex-1 flex-col gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Nombre</span>
                <input
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  maxLength={24}
                  placeholder="Ej. Paloma"
                  className="h-11 rounded-xl border border-border bg-tile px-3 text-sm outline-none placeholder:text-tertiary focus-visible:ring-3 focus-visible:ring-ring/60"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">
                  Qué hace{" "}
                  <span className="text-muted-foreground">(opcional)</span>
                </span>
                <input
                  value={form.job}
                  onChange={(e) => set("job", e.target.value)}
                  maxLength={40}
                  placeholder="Ej. Paga mis servicios a tiempo"
                  className="h-11 rounded-xl border border-border bg-tile px-3 text-sm outline-none placeholder:text-tertiary focus-visible:ring-3 focus-visible:ring-ring/60"
                />
              </label>
            </div>
          </div>

          {/* icon picker: emoji (animals / bots) or uploaded image */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <Overline>Ícono</Overline>
              {ALLOW_UPLOAD ? (
                <ChoiceChips
                  label="Tipo de ícono"
                  options={["emoji", "upload"] as const}
                  value={form.iconSource}
                  format={(o) => (o === "emoji" ? "Emoji" : "Subir imagen")}
                  onChange={(o) => set("iconSource", o)}
                />
              ) : null}
            </div>
            {!ALLOW_UPLOAD || form.iconSource === "emoji" ? (
              <div className="flex flex-col gap-3 rounded-2xl bg-tile p-3">
                {[
                  { title: "Animales", list: ANIMALS },
                  { title: "Bots", list: BOTS },
                ].map((group) => (
                  <div key={group.title} className="flex flex-col gap-1.5">
                    <span className="text-xs text-muted-foreground">
                      {group.title}
                    </span>
                    <div
                      role="radiogroup"
                      aria-label={group.title}
                      className="grid grid-cols-8 gap-1"
                    >
                      {group.list.map((e) => (
                        <button
                          key={e}
                          type="button"
                          role="radio"
                          aria-checked={form.emoji === e}
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              emoji: e,
                              iconSource: "emoji",
                            }))
                          }
                          className={cn(
                            "flex aspect-square items-center justify-center rounded-xl text-2xl outline-none transition-colors hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/60",
                            form.emoji === e && "bg-card ring-2 ring-primary",
                          )}
                        >
                          {e}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-3 rounded-2xl border border-dashed border-border bg-tile p-4 text-left text-sm text-muted-foreground outline-none hover:bg-tile/70 focus-visible:ring-3 focus-visible:ring-ring/60"
              >
                {form.upload ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={form.upload}
                    alt=""
                    className="size-12 rounded-xl object-contain"
                  />
                ) : (
                  <ImagePlus className="size-6 shrink-0" aria-hidden />
                )}
                <span>
                  <span className="block font-medium text-foreground">
                    {form.upload ? "Cambiar imagen" : "Subir PNG, JPG o SVG"}
                  </span>
                  Máximo 1 MB. Mejor con fondo transparente.
                </span>
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => {
                onFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>

          {/* tools */}
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between">
              <Overline>Herramientas</Overline>
              <span className="text-xs text-muted-foreground">
                {form.tools.length} elegidas
              </span>
            </div>
            {toolsError ? (
              needsSession ? (
                <div className="flex flex-col items-start gap-2 rounded-xl bg-tile p-3">
                  <p className="text-xs text-muted-foreground">
                    Para crear tu Belopet, entra con tu cuenta. Sin sesión no
                    podemos cargar las herramientas.
                  </p>
                  <Link
                    href="/entrar"
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    Entrar a mi cuenta
                  </Link>
                </div>
              ) : (
                <p className="rounded-xl bg-tile p-3 text-xs text-muted-foreground">
                  No pudimos cargar las herramientas. Cierra el diálogo y vuelve
                  a intentar.
                </p>
              )
            ) : tools.length === 0 ? (
              <p className="rounded-xl bg-tile p-3 text-xs text-muted-foreground">
                Cargando herramientas…
              </p>
            ) : (
              tools.map((t) => (
                <CheckRow
                  key={t.id}
                  checked={form.tools.includes(t.id)}
                  onChange={() => toggleTool(t.id)}
                >
                  <span className="flex flex-1 flex-col gap-0.5">
                    <span className="flex flex-wrap items-center gap-2">
                      {t.name}
                      {t.movesMoney ? (
                        <Chip tone="estimate" size="sm">
                          Mueve dinero · pide tu sí
                        </Chip>
                      ) : null}
                    </span>
                    <span className="text-xs font-normal text-muted-foreground">
                      {t.description}
                    </span>
                  </span>
                </CheckRow>
              ))
            )}
          </div>

          {/* limit + mode */}
          {movesMoney ? (
            <Field label="Tope por movimiento">
              <Stepper
                label="Tope por movimiento"
                value={form.maxPerMove}
                step={50}
                min={50}
                max={1000}
                format={formatUSDShort}
                onChange={(v) => set("maxPerMove", v)}
              />
            </Field>
          ) : (
            <p className="flex items-start gap-2 rounded-xl bg-tile p-3 text-xs text-muted-foreground">
              <Eye className="mt-0.5 size-4 shrink-0" aria-hidden />
              Solo lectura: con estas herramientas no mueve dinero, así que no
              necesita tope. Si eliges una que mueva dinero, te pediremos uno.
            </p>
          )}
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium">Modo</p>
            <ChoiceChips
              label="Modo"
              options={MODES}
              value={form.mode}
              format={(m) => MODE_LABELS[m]}
              onChange={(m) => set("mode", m)}
            />
          </div>

          {movesMoney ? (
            <p className="flex items-start gap-2 rounded-xl bg-auditor/10 p-3 text-xs text-auditor-text">
              <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
              Algunas herramientas mueven dinero: el Auditor revisará cada
              propuesta contra tu tope y tú decides con Aprobar.
            </p>
          ) : null}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" size="lg" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button size="lg" disabled={!canSave} onClick={save}>
            {saving
              ? "Guardando…"
              : editing
                ? "Guardar cambios"
                : "Crear Belopet"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
