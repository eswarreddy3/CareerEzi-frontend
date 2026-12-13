"use client"

import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"

const TONE = {
  danger: "bg-danger hover:bg-danger/90 text-white",
  warning: "bg-warning hover:bg-warning/90 text-white",
  success: "bg-success hover:bg-success/90 text-white",
}

export interface Confirmation {
  title: string
  text: string
  label: string
  tone: keyof typeof TONE
  run: () => void
}

/** One "are you sure?" per page: set the confirmation to open it, null to close. */
export function ConfirmDialog({ confirm, onClose }: { confirm: Confirmation | null; onClose: () => void }) {
  return (
    <AlertDialog open={!!confirm} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="bg-secondary border-border">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-foreground">{confirm?.title}</AlertDialogTitle>
          <AlertDialogDescription className="text-muted-foreground">{confirm?.text}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="bg-transparent border-border text-foreground hover:bg-secondary/80">Cancel</AlertDialogCancel>
          <AlertDialogAction className={confirm ? TONE[confirm.tone] : undefined} onClick={() => confirm?.run()}>
            {confirm?.label}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
