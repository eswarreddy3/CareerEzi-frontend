"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import api from "@/lib/api"
import { REPORT_REASONS, failed, type ReportKind } from "@/lib/feed"

export function ReportDialog({ kind, id, name, open, onOpenChange }: {
  kind: ReportKind; id: number; name?: string; open: boolean; onOpenChange: (open: boolean) => void
}) {
  const [reason, setReason] = useState("")
  const [sending, setSending] = useState(false)

  const send = async () => {
    setSending(true)
    try {
      await api.post(`/feed/${kind === "person" ? "user" : kind}s/${id}/report`, { reason })
      toast.success("Reported. Your college admin will look at it")
      onOpenChange(false)
    } catch (e) { failed(e, "Couldn't send the report") }
    finally { setSending(false) }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Report {kind === "person" ? name : `this ${kind}`}</DialogTitle>
          <DialogDescription>Your college admin sees the reason, not your name.</DialogDescription>
        </DialogHeader>
        <RadioGroup value={reason} onValueChange={setReason} className="gap-1">
          {REPORT_REASONS.map(r => (
            <Label key={r} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 font-normal hover:bg-secondary">
              <RadioGroupItem value={r} /> {r}
            </Label>
          ))}
        </RadioGroup>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={send} disabled={!reason || sending}>
            {sending && <Loader2 className="h-4 w-4 animate-spin" />} Send report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
