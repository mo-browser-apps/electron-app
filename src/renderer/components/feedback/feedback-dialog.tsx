import * as React from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { ipc, type FeedbackCategory } from "@/lib/ipc"

// Drover takes up to 5,000 characters; src/main/feedback.ts checks it again.
const MAX_TEXT = 5000

const CATEGORIES: { value: FeedbackCategory | null; label: string }[] = [
  { value: null, label: "None" },
  { value: "bug", label: "Bug" },
  { value: "feature", label: "Feature request" },
  { value: "question", label: "Question" },
  { value: "other", label: "Other" },
]

/** Send Feedback, opened from the menu (main window) or Settings → About. */
export function FeedbackDialog(props: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog {...props}>
      {/* Small windows: the dialog scrolls instead of running past the window's edges. */}
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto">
        <FeedbackForm />
      </DialogContent>
    </Dialog>
  )
}

// Inside the popup, which unmounts on close: each opening starts with an empty form.
function FeedbackForm() {
  const [category, setCategory] = React.useState<FeedbackCategory | null>(null)
  const [text, setText] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [status, setStatus] = React.useState<"editing" | "sending" | "sent" | "failed">("editing")

  function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setStatus("sending")
    ipc.app
      .sendFeedback({ text, category: category ?? undefined, email: email.trim() || undefined })
      .then((sent) => setStatus(sent ? "sent" : "failed"))
      .catch((error: unknown) => {
        console.warn("Couldn't send feedback:", error)
        setStatus("failed")
      })
  }

  if (status === "sent")
    return (
      <>
        <DialogHeader>
          <DialogTitle>Thanks for your feedback</DialogTitle>
          <DialogDescription>Your message was sent.</DialogDescription>
        </DialogHeader>
        <DialogFooter showCloseButton />
      </>
    )

  return (
    <form onSubmit={send} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Send Feedback</DialogTitle>
      </DialogHeader>
      <FieldGroup className="gap-4">
        <Field>
          <FieldLabel htmlFor="feedback-category">Category</FieldLabel>
          <Select items={CATEGORIES} value={category} onValueChange={setCategory}>
            <SelectTrigger id="feedback-category" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((item) => (
                <SelectItem key={item.label} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor="feedback-text">Message</FieldLabel>
          <Textarea
            id="feedback-text"
            required
            autoFocus
            maxLength={MAX_TEXT}
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="max-h-40 min-h-20"
          />
          <FieldDescription className="text-right">
            {text.length.toLocaleString()} / {MAX_TEXT.toLocaleString()}
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="feedback-email">Email (optional)</FieldLabel>
          <Input
            id="feedback-email"
            type="email"
            // Drover only takes an address with a dot in its domain.
            pattern="[^@\s]+@[^@\s]+\.[^@\s]+"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <FieldDescription>Only used to reply to you.</FieldDescription>
        </Field>
      </FieldGroup>
      {status === "failed" && <FieldError>Couldn't send your feedback. Check your connection and try again.</FieldError>}
      <DialogFooter>
        <Button type="submit" disabled={status === "sending" || !text.trim()}>
          {status === "sending" && <Spinner data-icon="inline-start" />}
          {status === "failed" ? "Try Again" : "Send"}
        </Button>
      </DialogFooter>
    </form>
  )
}
