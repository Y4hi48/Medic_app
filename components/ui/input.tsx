import * as React from "react"
import { cn } from "@/lib/utils"
import { Dictionary } from "@/types/dictionary";

export interface InputProps extends React.ComponentProps<"input"> {
  dict?: Dictionary;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, dict, onChange, onInvalid, ...props }, ref) => {
    const handleValidation = (e: React.ChangeEvent<HTMLInputElement> | React.InvalidEvent<HTMLInputElement>) => {
      const input = e.target;
      if (dict) {
        if (input.validity.valueMissing) {
          input.setCustomValidity(dict?.form.validation.required || '');
        } else if (type === 'email') {
          if (input.validity.typeMismatch || input.validity.patternMismatch) {
            input.setCustomValidity(dict?.form.validation.invalidEmail || '');
          } else if (input.value && !input.value.includes('@')) {
            input.setCustomValidity(dict?.form.validation.emailMissingAt.replace('{value}', input.value) || '');
          } else {
            input.setCustomValidity('');
          }
        } else {
          input.setCustomValidity('');
        }
      }

      // Call original handlers if provided
      if (e.type === 'change' && onChange) {
        onChange(e as React.ChangeEvent<HTMLInputElement>);
      }
      if (e.type === 'invalid' && onInvalid) {
        onInvalid(e as React.InvalidEvent<HTMLInputElement>);
      }
    };

    return (
      <input
        type={type}
        className={cn(
          "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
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
Input.displayName = "Input"

export { Input }
