"use client"

import { useRef, useState } from "react"
import { ImagePlus, Loader2, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { errorText, imageSrc } from "@/lib/exams"
import api from "@/lib/api"

/** Upload one picture (or keep / remove the current one). */
export function ImageField({ value, onChange, onBusy }: {
  value: string | null
  onChange: (url: string | null) => void
  /** Lets the form wait for the upload before it can be saved */
  onBusy: (busy: boolean) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  const upload = async (file: File | undefined) => {
    if (input.current) input.current.value = ""
    if (!file) return
    const body = new FormData()
    body.append("file", file)
    setUploading(true)
    onBusy(true)
    try {
      onChange((await api.post("/exam-bank/images", body)).data.image_url)
    } catch (err) {
      toast.error(errorText(err, "Could not upload the picture"))
    } finally {
      setUploading(false)
      onBusy(false)
    }
  }

  return (
    <div className="space-y-2">
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="hidden"
        onChange={(e) => upload(e.target.files?.[0])} />
      {value && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageSrc(value)} alt="Current picture" className="max-h-40 rounded-lg border border-border bg-white" />
      )}
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" className="border-border" disabled={uploading}
          onClick={() => input.current?.click()}>
          {uploading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <ImagePlus className="h-4 w-4 mr-2" />}
          {value ? "Change picture" : "Add picture"}
        </Button>
        {value && (
          <Button type="button" variant="ghost" size="sm" disabled={uploading} onClick={() => onChange(null)}>
            <X className="h-4 w-4 mr-1" />Remove
          </Button>
        )}
      </div>
    </div>
  )
}
