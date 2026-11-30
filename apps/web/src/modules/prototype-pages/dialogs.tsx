// PROTOTYPE: the dialogs every variant shares (the question is the page, not the dialog).
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@wishlist/ui/alert-dialog";
import { Button } from "@wishlist/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@wishlist/ui/dialog";
import { Input } from "@wishlist/ui/input";
import { Textarea } from "@wishlist/ui/textarea";
import { useState } from "react";

import { reasonLabel } from "./store.tsx";
import type { ArchiveReason, MyWish } from "./store.tsx";

type Open = { open: boolean; onOpenChange: (open: boolean) => void };

export const ArchiveDialog = ({ title, onArchive, ...open }: Open & { title: string; onArchive: (r: ArchiveReason) => void }) => {
  const [reason, setReason] = useState<ArchiveReason | null>(null);
  return (
    <Dialog {...open}>
      <DialogContent>
        <DialogHeader><DialogTitle>Archive "{title}"?</DialogTitle></DialogHeader>
        <p className="text-muted-foreground text-sm">It leaves your Wishlist for your history. You can restore it later.</p>
        <div className="flex flex-col gap-2">
          {(Object.keys(reasonLabel) as ArchiveReason[]).map((r) => (
            <Button key={r} onClick={() => setReason(r)} variant={reason === r ? "default" : "outline"}>{reasonLabel[r]}</Button>
          ))}
        </div>
        <DialogFooter>
          <Button disabled={!reason} onClick={() => { if (reason) onArchive(reason); open.onOpenChange(false); }}>Archive</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export const ConfirmDialog = ({ title, description, action, onConfirm, ...open }: Open & { title: string; description: string; action: string; onConfirm: () => void }) => (
  <AlertDialog {...open}>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancel</AlertDialogCancel>
        <AlertDialogAction onClick={() => { onConfirm(); open.onOpenChange(false); }} variant="destructive">{action}</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);

export const WishFormDialog = ({ wish, onSave, ...open }: Open & { wish?: MyWish; onSave: (w: Omit<MyWish, "id">) => void }) => {
  const [title, setTitle] = useState(wish?.title ?? "");
  const [price, setPrice] = useState(wish?.price ?? "");
  const [url, setUrl] = useState(wish?.url ?? "");
  const [note, setNote] = useState(wish?.note ?? "");
  return (
    <Dialog {...open}>
      <DialogContent>
        <DialogHeader><DialogTitle>{wish ? "Edit Wish" : "Add a Wish"}</DialogTitle></DialogHeader>
        <div className="flex flex-col gap-3">
          <Input aria-label="Title" onChange={(e) => setTitle(e.target.value)} placeholder="Title" value={title} />
          <Input aria-label="Link" onChange={(e) => setUrl(e.target.value)} placeholder="Link (optional)" value={url} />
          <Input aria-label="Price" onChange={(e) => setPrice(e.target.value)} placeholder="Price in € (optional)" value={price} />
          <Textarea aria-label="Note" onChange={(e) => setNote(e.target.value)} placeholder="Note for your Friends (optional)" value={note} />
        </div>
        <DialogFooter>
          <Button disabled={!title.trim()} onClick={() => { onSave({ note, price, title, url }); open.onOpenChange(false); }}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export const ReserveDialog = ({ title, initial, editing, onSave, ...open }: Open & { title: string; initial?: string; editing?: boolean; onSave: (comment: string) => void }) => {
  const [comment, setComment] = useState(initial ?? "");
  return (
    <Dialog {...open}>
      <DialogContent>
        <DialogHeader><DialogTitle>{editing ? "Your comment" : `Reserve "${title}"?`}</DialogTitle></DialogHeader>
        <p className="text-muted-foreground text-sm">Your Friends see who reserved it and your comment. The Owner never does.</p>
        <Textarea aria-label="Comment" onChange={(e) => setComment(e.target.value)} placeholder="Comment (optional): splitting it with Hugo..." value={comment} />
        <DialogFooter>
          <Button onClick={() => { onSave(comment); open.onOpenChange(false); }}>{editing ? "Save" : "Reserve"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

/** One dialog open at a time, keyed by what it acts on. */
export const useDialog = <T,>() => {
  const [target, setTarget] = useState<T | null>(null);
  return {
    open: (t: T) => setTarget(t),
    props: { onOpenChange: (o: boolean) => { if (!o) setTarget(null); }, open: target !== null },
    target,
  };
};
