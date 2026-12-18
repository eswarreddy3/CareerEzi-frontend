"use client"

import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { ReactNode, FormEvent } from "react"

interface ModalFormProps {
  title: string
  description?: string
  isOpen: boolean
  onClose: () => void
  onSubmit: (e: FormEvent<HTMLFormElement>) => void
  isLoading?: boolean
  submitLabel?: string
  submitClassName?: string
  /** Optional second action that also submits (validated by the caller), e.g. "Only this resume". */
  secondarySubmit?: { label: string; onClick: () => void }
  /** Close only with Cancel, ✕ or Esc: a stray click outside would lose what was chosen. */
  keepOpenOnOutsideClick?: boolean
  children: ReactNode
}

export function ModalForm({
  title,
  description,
  isOpen,
  onClose,
  onSubmit,
  isLoading = false,
  submitLabel = "Submit",
  submitClassName,
  secondarySubmit,
  keepOpenOnOutsideClick = false,
  children,
}: ModalFormProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-popover border-border max-w-lg max-h-[90vh] overflow-y-auto"
        onInteractOutside={keepOpenOnOutsideClick ? (e) => e.preventDefault() : undefined}>
        <DialogHeader>
          <DialogTitle className="text-foreground font-serif">{title}</DialogTitle>
          {description && (
            <DialogDescription className="text-muted-foreground">
              {description}
            </DialogDescription>
          )}
        </DialogHeader>

        {/* min-w-0: the dialog is a grid, and a long line inside must not make the form wider than it */}
        <form onSubmit={onSubmit} className="min-w-0 space-y-4 mt-2">
          {children}

          <div className={secondarySubmit ? "flex flex-col-reverse sm:flex-row gap-3 pt-2" : "flex gap-3 pt-2"}>
            <Button
              type="button"
              variant="outline"
              className="flex-1 border-border text-foreground"
              onClick={onClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            {secondarySubmit && (
              <Button type="button" variant="outline" className="flex-1 border-primary/40 text-primary"
                onClick={secondarySubmit.onClick} disabled={isLoading}>
                {secondarySubmit.label}
              </Button>
            )}
            <Button
              type="submit"
              className={submitClassName ?? "flex-1 bg-primary hover:brightness-110 text-primary-foreground"}
              disabled={isLoading}
            >
              {isLoading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              {submitLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
