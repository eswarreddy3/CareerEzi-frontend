"use client"

// Logins the super admin creates by hand (team, vendors, and college and branch admins when they choose to):
// they choose the password and pass it on themselves, nothing is emailed.
import { z } from "zod"
import { Copy, RefreshCw } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"

const MIN_PASSWORD = 8

/** Fields of a login. While editing, the email is fixed and an empty password keeps the current one. */
export const loginFields = (editing: boolean) => ({
  name: z.string().trim().min(1, "Enter a name").max(255),
  email: editing ? z.string() : z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().refine((p) => p.length >= MIN_PASSWORD || (editing && !p), `Use at least ${MIN_PASSWORD} characters`),
})

// No look-alike characters (0/O, 1/l/I): these get read out or typed from a message.
function generatePassword(): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789"
  const limit = 256 - (256 % chars.length)   // drop the rest so every character is equally likely
  let out = ""
  while (out.length < 12) {
    const [n] = crypto.getRandomValues(new Uint8Array(1))
    if (n < limit) out += chars[n % chars.length]
  }
  return out
}

/** What a person needs to sign in; shown once after the super admin set the password. */
export interface LoginDetails { name: string; email: string; password: string }

/** Email the login, or choose the password and share it. */
export function LoginChoice({ byHand, onChange, emailHint }: { byHand: boolean; onChange: (byHand: boolean) => void; emailHint: string }) {
  const options = [
    { value: false, label: "Send by email", hint: emailHint },
    { value: true, label: "Set it myself", hint: "You share it. No email is sent" },
  ]
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-foreground">Login details</legend>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {options.map(({ value, label, hint }) => (
          <label key={label} className={cn("flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 transition-colors focus-within:ring-2 focus-within:ring-primary",
            byHand === value ? "border-primary bg-primary/5" : "border-border hover:border-primary/40")}>
            <input type="radio" name="login-choice" checked={byHand === value} onChange={() => onChange(value)} className="mt-1 accent-primary" />
            <span><span className="block text-sm font-medium text-foreground">{label}</span><span className="block text-xs text-muted-foreground">{hint}</span></span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function PasswordField({ id, value, onChange, editing, error }: {
  id: string; value: string; onChange: (v: string) => void; editing: boolean; error?: string
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{editing ? "New password" : "Password"}</Label>
      <div className="flex gap-2">
        <Input id={id} value={value} onChange={(e) => onChange(e.target.value)}
          autoComplete="off" spellCheck={false} maxLength={72}
          placeholder={editing ? "Leave empty to keep the current one" : `At least ${MIN_PASSWORD} characters`}
          className="bg-secondary/50 font-mono" />
        <Button type="button" variant="outline" onClick={() => onChange(generatePassword())} className="border-border">
          <RefreshCw className="h-4 w-4 mr-2" />Generate
        </Button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}

/** Shown right after a password was saved: the only moment it can be copied. */
export function LoginDetailsDialog({ name, email, password, onClose }: LoginDetails & { onClose: () => void }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(
        `CareerEzi login\n${window.location.origin}/login\nEmail: ${email}\nPassword: ${password}`)
      toast.success("Login details copied")
    } catch {
      toast.error("Could not copy. Select the text and copy it yourself.")
    }
  }
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-popover border-border text-foreground max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif">Login details</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Share these with {name}. The password won&apos;t be shown again, but you can set a new one any time.
        </p>
        <dl className="rounded-lg border border-border bg-secondary/40 p-3 space-y-2 text-sm">
          <div><dt className="text-xs text-muted-foreground">Email</dt><dd className="font-mono break-all">{email}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Password</dt><dd className="font-mono break-all">{password}</dd></div>
        </dl>
        <DialogFooter className="gap-2 flex-row justify-end pt-2">
          <Button type="button" variant="outline" onClick={onClose} className="border-border">Done</Button>
          <Button type="button" onClick={copy} className="bg-primary hover:bg-primary/90 text-primary-foreground">
            <Copy className="h-4 w-4 mr-2" />Copy login details
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
