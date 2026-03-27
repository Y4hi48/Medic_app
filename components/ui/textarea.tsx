import * as React from "react"
import { cn } from "@/lib/utils"
import { Dictionary } from "@/types/dictionary"

export interface TextareaProps extends React.ComponentProps<"textarea"> {
  dict?: Dictionary;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, dict, onChange, onInvalid, ...props }, ref) => {
    const handleValidation = (e: React.ChangeEvent<HTMLTextAreaElement> | React.InvalidEvent<HTMLTextAreaElement>) => {
      const textarea = e.target;
      if (dict) {
        if (textarea.validity.valueMissing) {
          textarea.setCustomValidity(dict?.form.validation.required || '');
        } else if (textarea.validity.tooLong) {
          textarea.setCustomValidity(dict?.form.validation.tooLong.replace('{maxLength}', textarea.maxLength.toString()) || '');
        } else if (textarea.validity.tooShort) {
          textarea.setCustomValidity(dict?.form.validation.tooShort.replace('{minLength}', textarea.minLength.toString()) || '');
        } else {
          textarea.setCustomValidity('');
        }
      }

      // Call original handlers if provided
      if (e.type === 'change' && onChange) {
        onChange(e as React.ChangeEvent<HTMLTextAreaElement>);
      }
      if (e.type === 'invalid' && onInvalid) {
        onInvalid(e as React.InvalidEvent<HTMLTextAreaElement>);
      }
    };

    return (
      <textarea
        className={cn(
          "flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className
        )}
        ref={ref}
        onChange={handleValidation}
        onInvalid={handleValidation}
        {...props}
      />
    )
  }
)
Textarea.displayName = "Textarea"

export { Textarea }
