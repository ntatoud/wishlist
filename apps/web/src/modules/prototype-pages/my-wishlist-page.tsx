// PROTOTYPE: My Wishlist, three variants. A: list + bottom sheet, B: cards + tabs, C: quick add + inline actions.
import { Badge } from "@wishlist/ui/badge";
import { Button } from "@wishlist/ui/button";
import { Input } from "@wishlist/ui/input";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@wishlist/ui/menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@wishlist/ui/sheet";
import { ArchiveIcon, ExternalLinkIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, RotateCcwIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

import { ArchiveDialog, ConfirmDialog, WishFormDialog, useDialog } from "./dialogs.tsx";
import { reasonLabel, useStore } from "./store.tsx";
import type { MyWish } from "./store.tsx";
import { Switcher, useVariant } from "./switcher.tsx";

const useActions = () => {
  const store = useStore();
  const edit = useDialog<MyWish | "new">();
  const archive = useDialog<MyWish>();
  const remove = useDialog<MyWish>();
  const dialogs = (
    <>
      {edit.target && (
        <WishFormDialog
          {...edit.props}
          key={edit.target === "new" ? "new" : edit.target.id}
          onSave={(w) => (edit.target === "new" ? store.addWish(w) : edit.target && store.editWish(edit.target.id, w))}
          wish={edit.target === "new" ? undefined : edit.target}
        />
      )}
      {archive.target && <ArchiveDialog {...archive.props} onArchive={(r) => archive.target && store.archive(archive.target.id, r)} title={archive.target.title} />}
      {remove.target && (
        <ConfirmDialog
          {...remove.props}
          action="Delete"
          description="It disappears for good. To keep it in your history, archive it instead."
          onConfirm={() => remove.target && store.deleteWish(remove.target.id)}
          title={`Delete "${remove.target.title}"?`}
        />
      )}
    </>
  );
  return { add: () => edit.open("new"), archive: archive.open, dialogs, edit: edit.open, remove: remove.open, store };
};

const Header = ({ onAdd }: { onAdd?: () => void }) => (
  <div className="mb-5 flex items-end justify-between gap-3">
    <div>
      <p className="text-muted-foreground text-sm">My Wishlist</p>
      <h1 className="font-heading font-semibold text-2xl tracking-tight">Birthday 2027</h1>
    </div>
    {onAdd && <Button onClick={onAdd}><PlusIcon /> Add</Button>}
  </div>
);

const Meta = ({ wish }: { wish: MyWish }) => (
  <>
    {wish.note && <p className="text-muted-foreground text-sm">{wish.note}</p>}
    {wish.url && <p className="flex items-center gap-1 text-muted-foreground text-xs"><ExternalLinkIcon className="size-3" />{new URL(wish.url).host}</p>}
  </>
);

const VariantA = () => {
  const a = useActions();
  const [selected, setSelected] = useState<MyWish | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const active = a.store.mine.filter((w) => !w.archived);
  const archived = a.store.mine.filter((w) => w.archived);
  const act = (fn: (w: MyWish) => void) => () => { if (selected) fn(selected); setSelected(null); };

  return (
    <>
      <Header onAdd={a.add} />
      <ul className="flex flex-col divide-y rounded-xl border">
        {active.map((wish) => (
          <li key={wish.id}>
            <button className="flex w-full items-start gap-3 p-4 text-left" onClick={() => setSelected(wish)} type="button">
              <div className="flex-1"><p className="font-medium">{wish.title}</p><Meta wish={wish} /></div>
              {wish.price && <span className="text-sm tabular-nums">{wish.price}</span>}
            </button>
          </li>
        ))}
      </ul>
      <button className="mt-6 text-muted-foreground text-sm underline" onClick={() => setHistoryOpen(!historyOpen)} type="button">
        {historyOpen ? "Hide" : "Show"} history ({archived.length})
      </button>
      {historyOpen && (
        <ul className="mt-2 flex flex-col divide-y rounded-xl border bg-muted/40">
          {archived.map((wish) => (
            <li className="flex items-center gap-3 p-3 text-muted-foreground" key={wish.id}>
              <span className="flex-1 line-through">{wish.title}</span>
              {wish.archived && <Badge variant="secondary">{reasonLabel[wish.archived]}</Badge>}
              <Button onClick={() => a.store.restore(wish.id)} size="sm" variant="ghost"><RotateCcwIcon /> Restore</Button>
            </li>
          ))}
        </ul>
      )}
      <Sheet onOpenChange={(o) => { if (!o) setSelected(null); }} open={selected !== null} side="bottom">
        <SheetContent>
          <SheetHeader><SheetTitle>{selected?.title}</SheetTitle></SheetHeader>
          <div className="flex flex-col gap-2 px-4 pb-6">
            {selected && <Meta wish={selected} />}
            <Button className="justify-start" onClick={act(a.edit)} variant="ghost"><PencilIcon /> Edit</Button>
            <Button className="justify-start" onClick={act(a.archive)} variant="ghost"><ArchiveIcon /> Archive</Button>
            <Button className="justify-start text-destructive" onClick={act(a.remove)} variant="ghost"><Trash2Icon /> Delete</Button>
          </div>
        </SheetContent>
      </Sheet>
      {a.dialogs}
    </>
  );
};

const VariantB = () => {
  const a = useActions();
  const [tab, setTab] = useState<"wishes" | "history">("wishes");
  const shown = a.store.mine.filter((w) => (tab === "wishes" ? !w.archived : w.archived));

  return (
    <>
      <Header />
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-full bg-muted p-1 text-sm">
        {(["wishes", "history"] as const).map((t) => (
          <button className={["rounded-full py-1.5", tab === t ? "bg-background shadow-sm" : "text-muted-foreground"].join(" ")} key={t} onClick={() => setTab(t)} type="button">
            {t === "wishes" ? "Wishes" : "History"}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {shown.map((wish) => (
          <div className={["relative flex aspect-square flex-col justify-between rounded-2xl border p-3", wish.archived ? "bg-muted/40 text-muted-foreground" : ""].join(" ")} key={wish.id}>
            <div className="absolute top-2 right-2">
              <Menu>
                <MenuTrigger render={<button aria-label="Wish actions" className="rounded-full p-1" type="button" />}><MoreHorizontalIcon className="size-4" /></MenuTrigger>
                <MenuContent>
                  {wish.archived ? (
                    <MenuItem onClick={() => a.store.restore(wish.id)}>Restore</MenuItem>
                  ) : (
                    <>
                      <MenuItem onClick={() => a.edit(wish)}>Edit</MenuItem>
                      <MenuItem onClick={() => a.archive(wish)}>Archive</MenuItem>
                    </>
                  )}
                  <MenuItem onClick={() => a.remove(wish)}>Delete</MenuItem>
                </MenuContent>
              </Menu>
            </div>
            <p className="pr-6 font-medium leading-snug">{wish.title}</p>
            <div className="flex items-end justify-between gap-2">
              {wish.archived ? <Badge variant="secondary">{reasonLabel[wish.archived]}</Badge> : <span className="font-heading font-semibold text-lg tabular-nums">{wish.price ?? ""}</span>}
              {wish.url && <ExternalLinkIcon className="size-4 text-muted-foreground" />}
            </div>
          </div>
        ))}
      </div>
      <button aria-label="Add a Wish" className="fixed right-5 bottom-20 z-20 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg md:bottom-8" onClick={a.add} type="button">
        <PlusIcon />
      </button>
      {a.dialogs}
    </>
  );
};

const VariantC = () => {
  const a = useActions();
  const [draft, setDraft] = useState("");
  const [history, setHistory] = useState(false);
  const shown = a.store.mine.filter((w) => (history ? w.archived : !w.archived));

  return (
    <>
      <Header />
      {!history && (
        <form className="mb-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) a.store.addWish({ title: draft.trim() }); setDraft(""); }}>
          <Input aria-label="New Wish" onChange={(e) => setDraft(e.target.value)} placeholder="I'd like..." value={draft} />
          <Button aria-label="Add" type="submit"><PlusIcon /></Button>
        </form>
      )}
      <ul className="flex flex-col">
        {shown.map((wish) => (
          <li className="flex items-center gap-2 border-b py-2.5" key={wish.id}>
            <button className="flex-1 text-left" onClick={() => !wish.archived && a.edit(wish)} type="button">
              <span className={wish.archived ? "text-muted-foreground" : ""}>{wish.title}</span>
              {wish.price && <span className="ml-2 text-muted-foreground text-xs tabular-nums">{wish.price}</span>}
              {wish.archived && <span className="ml-2 text-muted-foreground text-xs">· {reasonLabel[wish.archived]}</span>}
            </button>
            {wish.archived ? (
              <Button aria-label="Restore" onClick={() => a.store.restore(wish.id)} size="icon-sm" variant="ghost"><RotateCcwIcon /></Button>
            ) : (
              <Button aria-label="Archive" onClick={() => a.archive(wish)} size="icon-sm" variant="ghost"><ArchiveIcon /></Button>
            )}
            <Button aria-label="Delete" onClick={() => a.remove(wish)} size="icon-sm" variant="ghost"><Trash2Icon /></Button>
          </li>
        ))}
      </ul>
      <button className="mt-4 text-muted-foreground text-sm underline" onClick={() => setHistory(!history)} type="button">
        {history ? "Back to my Wishes" : `History (${a.store.mine.filter((w) => w.archived).length})`}
      </button>
      {a.dialogs}
    </>
  );
};

const byKey = { A: VariantA, B: VariantB, C: VariantC };

export const MyWishlistPage = () => {
  const Variant = byKey[useVariant()];
  return (
    <>
      <Variant />
      <Switcher names={{ A: "List + sheet", B: "Cards + tabs", C: "Quick add" }} />
    </>
  );
};
